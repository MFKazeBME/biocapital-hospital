// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { BOARD } from './board.js';
import { rollDie, shuffle } from './chance.js';
import { every, later, still } from './clock.js';
import { decideAreaMove } from './cpu.js';
import { DECK_CRISIS } from './decks.js';
import { $, esc } from './dom.js';
import { addEquip, hasFailure, pickOwn, returnLoans, wearOvernight } from './equipment.js';
import { GLYPH } from './glyphs.js';
import { activePlayer, attendPatients, match, pushLog } from './match.js';
import { refreshIdb } from './scoring.js';
import {
  closeModal,
  continueAfter,
  renderActions,
  renderAll,
  renderBoard,
  renderLog,
  setPhase,
  showCard,
  showCrisis,
  showEnding,
} from './view.js';

const COLLAPSE_LINE = 30;
const EARLY_WIN = 100;
const TONES = { gold: '#d4a84b', cyan: '#4dd0c9', coral: '#e8705c', green: '#5cc98a' };
const DECK_SKIN = {
  evento: { color: '#34495e', name: 'EVENTO', iconColor: '#34495e' },
  norma: { color: '#7f8c8d', name: 'NORMATIVA', iconColor: '#aab4b5' },
  oport: { color: '#f1c40f', name: 'OPORTUNIDAD', iconColor: '#f1c40f' },
};

export function beginTurn() {
  const player = activePlayer();
  player.attended = false;
  match.turnPhase = 'roll';
  setPhase('Tirar dado');
  $('dice').textContent = '·';
  renderAll();
  renderActions();
  if (player.isCpu) later(rollDice, 900);
}

export function rollDice() {
  if (match.busy) return;
  match.busy = true;
  const player = activePlayer();
  const dice = $('dice');
  let spins = 0;
  match.turnPhase = 'move';
  dice.classList.add('rolling');
  setPhase('Avanzando');
  renderActions();
  const spin = every(() => {
    dice.textContent = rollDie();
    spins += 1;
    if (spins < 8) return;
    still(spin);
    dice.classList.remove('rolling');
    const steps = rollDie();
    dice.textContent = steps;
    pushLog('dado', player.name, `tiró el dado: <strong>${steps}</strong>`);
    renderLog();
    movePawn(player, steps);
  }, 70);
}

function movePawn(player, steps) {
  let moved = 0;
  const stride = every(() => {
    player.pos = (player.pos + 1) % BOARD.length;
    moved += 1;
    renderBoard();
    if (moved < steps) return;
    still(stride);
    later(() => resolveTile(player), 380);
  }, 230);
}

export function resolveTile(player) {
  const tile = BOARD[player.pos];
  match.turnPhase = 'resolve';
  setPhase('Resolver casilla');
  if (tile.type === 'tesor') {
    resolveTreasury(player);
  } else if (tile.type !== 'area') {
    drawCard(tile.type, player);
  } else {
    refreshIdb(match);
    renderAll();
    if (player.isCpu) {
      resolveCpuArea(player);
    } else {
      match.busy = false;
      renderActions();
    }
  }
}

function resolveTreasury(player) {
  const income = Math.round(player.idb * 4);
  const basis = player.idb;
  player.budget += income;
  pushLog('tesorería', player.name, `cobró ingreso por desempeño: <strong>+$${income} BMU</strong>`, 'cyan');
  refreshIdb(match);
  renderAll();
  showCard(
    {
      color: '#1abc9c',
      type: 'TESORERÍA',
      code: 'TES',
      title: 'Ingreso por desempeño',
      icon: GLYPH.vault,
      iconColor: '#1abc9c',
      text: `El hospital libera presupuesto proporcional a tu IDB actual (<strong>${basis}</strong>).`,
      effect: `+$${income} BMU`,
      effectColor: '#1abc9c',
    },
    () => leaveCard(player),
    player.isCpu,
  );
}

function drawCard(deckName, player) {
  if (!match.decks[deckName].length) {
    match.decks[deckName] = shuffle(match.discards[deckName]);
    match.discards[deckName] = [];
  }
  const card = match.decks[deckName].shift();
  match.discards[deckName].push(card);
  const skin = DECK_SKIN[deckName];
  const outcome = card.effect(player);
  refreshIdb(match);
  pushLog(
    skin.name.toLowerCase(),
    player.name,
    `robó <strong>${card.title}</strong> · ${outcome.fx}`,
    outcome.tone,
  );
  renderAll();
  showCard(
    {
      color: skin.color,
      type: skin.name,
      code: card.code,
      title: card.title,
      icon: card.icon,
      iconColor: skin.iconColor,
      text: card.text,
      effect: outcome.fx,
      effectColor: TONES[outcome.tone] || TONES.gold,
    },
    () => leaveCard(player),
    player.isCpu,
  );
}

function leaveCard(player) {
  closeModal();
  settleTurn(player);
}

function resolveCpuArea(player) {
  later(() => {
    pushLog('CPU', player.name, decideAreaMove(player));
    refreshIdb(match);
    renderAll();
    later(() => settleTurn(player), 700);
  }, 800);
}

function closeMove(note, tone) {
  pushLog(note.tag, activePlayer().name, note.msg, tone);
  refreshIdb(match);
  renderAll();
  renderActions();
}

export function attend() {
  if (!attendPatients(activePlayer())) return;
  closeMove({ tag: 'atención', msg: 'atendió pacientes en su área · <strong>+1 paciente</strong>' }, 'green');
}

export function maintain() {
  const player = activePlayer();
  const worn = player.equipment.find((unit) => unit.state === 'degradado');
  player.budget -= 60;
  if (worn) {
    worn.state = 'optimo';
    closeMove(
      { tag: 'mantenimiento', msg: 'realizó MP: equipo <strong>restaurado a Óptimo</strong> · −$60' },
      'cyan',
    );
  } else {
    player.shield = true;
    closeMove(
      {
        tag: 'mantenimiento',
        msg: 'realizó MP preventivo: <strong>protección de jornada</strong> activada · −$60',
      },
      'cyan',
    );
  }
}

export function repair() {
  const player = activePlayer();
  const broken = player.equipment.find((unit) => unit.state === 'falla');
  if (!broken) return;
  player.budget -= 100;
  broken.state = 'optimo';
  closeMove(
    {
      tag: 'correctivo',
      msg: 'aplicó mantenimiento correctivo: equipo <strong>Falla → Óptimo</strong> · −$100',
    },
    'cyan',
  );
}

export function acquire() {
  const player = activePlayer();
  player.budget -= 120;
  addEquip(player, 'optimo');
  closeMove(
    { tag: 'adquisición', msg: 'adquirió un <strong>equipo nuevo (Óptimo)</strong> · −$120' },
    'green',
  );
}

export function crossService() {
  const player = activePlayer();
  const tile = BOARD[player.pos];
  const owner = match.players.find((other) => other.area === tile.label);
  player.budget -= 40;
  if (owner) owner.budget += 25;
  player.patients += 1;
  closeMove(
    { tag: 'servicio', msg: `usó servicio cruzado en ${tile.label} · <strong>+1 paciente</strong> · −$40` },
    'gold',
  );
}

export function support() {
  const player = activePlayer();
  player.budget -= 30;
  player.patients += 1;
  closeMove(
    { tag: 'atención', msg: 'dio atención de apoyo en área neutral · <strong>+1 paciente</strong> · −$30' },
    'gold',
  );
}

export function passTurn() {
  settleTurn(activePlayer());
}

function settleTurn(player) {
  match.turnPhase = 'update';
  setPhase('Actualizar IDB');
  refreshIdb(match);
  renderAll();
  renderActions();
  if (player.idb >= EARLY_WIN) {
    later(() => endGame('early', player), 600);
  } else if (match.globalIDB < COLLAPSE_LINE) {
    later(() => endGame('collapse'), 600);
  } else {
    later(nextTurn, 500);
  }
}

function nextTurn() {
  match.busy = false;
  match.turnIdx += 1;
  if (match.turnIdx < match.players.length) {
    beginTurn();
    return;
  }
  match.turnIdx = 0;
  closeJornada();
}

function closeJornada() {
  match.players.forEach((player) => {
    wearOvernight(player);
    if (returnLoans(player)) {
      pushLog('comodato', player.name, 'devolvió el equipo en préstamo a su proveedor', 'gold');
    }
    if (hasFailure(player)) {
      player.zeroFailStreak = 0;
      return;
    }
    player.zeroFailStreak += 1;
    if (player.zeroFailStreak === 3 && !player.achievements.includes('Cero Fallas')) {
      player.achievements.push('Cero Fallas');
      player.idbMod += 10;
      pushLog(
        'logro',
        player.name,
        'desbloqueó <strong>Cero Fallas</strong> (3 jornadas sin equipo en Falla) · +10 IDB',
        'green',
      );
    }
  });
  refreshIdb(match);
  match.jornada += 1;
  if (match.jornada > match.maxJornadas) {
    renderAll();
    later(() => endGame('normal'), 500);
    return;
  }
  pushLog('jornada', `Jornada ${match.jornada}`, 'inicia. Los equipos sufrieron desgaste natural.', 'gold');
  renderAll();
  if (match.globalIDB < COLLAPSE_LINE) {
    later(() => endGame('collapse'), 500);
    return;
  }
  const crisis = DECK_CRISIS.find((card) => card.jornada === match.jornada && !match.crisisDone[card.code]);
  later(crisis ? () => runCrisis(crisis) : beginTurn, 600);
}

function runCrisis(crisis) {
  const decisions = {};
  let resolved = false;
  match.crisisDone[crisis.code] = true;

  const resolve = () => {
    if (resolved) return;
    resolved = true;
    closeModal();
    settleCrisis(crisis, decisions);
  };

  const ask = () => {
    match.players.forEach((player) => {
      if (!player.isCpu || decisions[player.id]) return;
      decisions[player.id] = player.budget >= crisis.cost || Math.random() < 0.5 ? 'pay' : 'skip';
    });
    const pending = match.players.find((player) => !player.isCpu && !decisions[player.id]);
    if (pending) {
      const answer = (stance) => () => {
        decisions[pending.id] = stance;
        ask();
      };
      showCrisis(crisis, decisions, [
        {
          label: `${esc(pending.name)}: Aportar ${pending.budget >= crisis.cost ? `($${crisis.cost})` : 'un equipo'}`,
          pick: answer('pay'),
        },
        {
          label: `${esc(pending.name)}: No aportar (−${crisis.penalty} IDB)`,
          pick: answer('skip'),
          ghost: true,
        },
      ]);
      return;
    }
    showCrisis(crisis, decisions, [{ label: 'Resolver crisis', pick: resolve }]);
    continueAfter(match.players.some((player) => !player.isCpu) ? 3200 : 1600, resolve);
  };

  pushLog('crisis', crisis.title, 'se ha desencadenado. Los jugadores deben responder.', 'coral');
  renderLog();
  ask();
}

function settleCrisis(crisis, decisions) {
  let backers = 0;
  match.players.forEach((player) => {
    if (decisions[player.id] !== 'pay') {
      player.idbMod -= crisis.penalty;
      player.crisisStreak = 0;
      return;
    }
    backers += 1;
    if (player.budget >= crisis.cost) player.budget -= crisis.cost;
    else pickOwn(player).state = 'falla';
    player.crisisStreak += 1;
    if (player.crisisStreak >= 2 && !player.achievements.includes('Estratega')) {
      player.achievements.push('Estratega');
      player.idbMod += 12;
      pushLog(
        'logro',
        player.name,
        'desbloqueó <strong>Estratega</strong> (2 crisis superadas seguidas) · +12 IDB',
        'green',
      );
    }
  });
  refreshIdb(match);
  pushLog(
    'crisis',
    crisis.title,
    `resuelta · ${backers}/${match.players.length} jugadores aportaron`,
    backers === match.players.length ? 'green' : 'coral',
  );
  renderAll();
  later(match.globalIDB < COLLAPSE_LINE ? () => endGame('collapse') : beginTurn, 600);
}

function endGame(reason, champion) {
  const ranked = match.players.slice().sort((a, b) => b.idb - a.idb);
  const endings = {
    early: () => ({
      eyebrow: 'Victoria temprana',
      title: `${esc(champion.name)} <em>gana</em>`,
      reason: 'Alcanzó IDB ≥ 100 antes de la jornada 9. Excelencia operativa: el mejor cierre posible.',
    }),
    collapse: () => ({
      eyebrow: 'Colapso del sistema',
      title: 'El hospital <em>colapsó</em>',
      reason:
        'El IDB global cayó bajo el umbral crítico θ = 30. Nadie gana: la cooperación en crisis es estructural, no opcional.',
    }),
    normal: () => ({
      eyebrow: 'Cierre de la jornada 9',
      title: `${esc(ranked[0].name)} <em>gana</em>`,
      reason: 'Se completaron las 9 jornadas. Gana el mejor Índice de Desempeño Biomédico.',
    }),
  };
  closeModal();
  showEnding({ ...endings[reason](), ranked, hasWinner: reason !== 'collapse' });
}
