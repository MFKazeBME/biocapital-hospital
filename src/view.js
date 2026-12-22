// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { BOARD } from './board.js';
import { defuse, later } from './clock.js';
import { $, esc } from './dom.js';
import { countOptimal, hasFailure } from './equipment.js';
import { GLYPH } from './glyphs.js';
import { activePlayer, match } from './match.js';
import { clamp } from './scoring.js';

const R_OUT = 100;
const R_IN = 54;
const ARROW_R = 43;
const SECTOR = 360 / BOARD.length;
const LEGEND = [
  ['#e74c3c', 'Áreas clínicas'],
  ['#34495e', 'Evento'],
  ['#f1c40f', 'Oportunidad'],
  ['#7f8c8d', 'Normativa'],
  ['#1abc9c', 'Tesorería'],
];

let autoContinue = null;

export function renderAll() {
  renderTopbar();
  renderPlayers();
  renderBoard();
  renderLog();
}

function renderTopbar() {
  $('tbJornada').textContent = `${Math.min(match.jornada, match.maxJornadas)} / ${match.maxJornadas}`;
  const gauge = $('tbGlobal');
  gauge.textContent = match.globalIDB;
  gauge.style.color =
    match.globalIDB < 30 ? 'var(--coral)' : match.globalIDB >= 70 ? 'var(--cyan)' : 'var(--gold)';
}

function idbColor(value) {
  if (value >= 100) return 'var(--cyan)';
  if (value >= 60) return 'var(--gold)';
  if (value >= 30) return 'var(--ink-pure)';
  return 'var(--coral)';
}

function deltaBadge(delta) {
  if (delta > 0) return { text: `+${delta}`, color: 'var(--green)' };
  if (delta < 0) return { text: `${delta}`, color: 'var(--coral)' };
  return { text: '±0', color: 'var(--ink-dim)' };
}

function renderPlayers() {
  $('playersList').innerHTML = match.players
    .map((player, i) => {
      const failed = player.equipment.filter((unit) => unit.state === 'falla').length;
      const delta = deltaBadge(player.idbDelta);
      const tint = idbColor(player.idb);
      return `
      <div class="player-card${i === match.turnIdx ? ' active' : ''}">
        <div class="pc-head">
          <div class="pc-token" style="border:2px solid ${player.color};color:${player.color}">J${i + 1}</div>
          <div class="pc-info">
            <div class="pc-name">${esc(player.name)}</div>
            <div class="pc-area">${player.area}</div>
          </div>
          ${player.isCpu ? '<div class="pc-cpu-badge">CPU</div>' : ''}
        </div>
        <div class="pc-idb">
          <span class="pc-idb-val" style="color:${tint}">${player.idb}</span>
          <span class="pc-idb-lbl">IDB</span>
          <span class="pc-idb-delta" style="color:${delta.color}">${delta.text}</span>
        </div>
        <div class="pc-bar">
          <div class="pc-bar-fill" style="width:${clamp(player.idb, 0, 100)}%;background:${tint}"></div>
        </div>
        <div class="pc-meta">
          <span>$<strong>${player.budget}</strong></span>
          <span>EQ <strong>${countOptimal(player)}</strong>/${player.equipment.length}${failed ? ` ⚠${failed}` : ''}</span>
          <span>PAC <strong>${player.patients}</strong></span>
          <span>INC <strong>${player.incidents}</strong></span>
        </div>
      </div>`;
    })
    .join('');
}

function polar(radius, degrees) {
  const angle = (degrees * Math.PI) / 180;
  return { x: radius * Math.cos(angle), y: -radius * Math.sin(angle) };
}

function clockwise(degrees) {
  const angle = (degrees * Math.PI) / 180;
  return { x: ARROW_R * Math.sin(angle), y: -ARROW_R * Math.cos(angle) };
}

const pair = (point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`;

function sectorMarkup(tile, i) {
  const start = 90 - i * SECTOR;
  const end = start - SECTOR;
  const middle = (start + end) / 2;
  const [outA, outB, inA, inB] = [
    polar(R_OUT, start),
    polar(R_OUT, end),
    polar(R_IN, start),
    polar(R_IN, end),
  ];
  const number = polar(R_OUT - 7, middle);
  const label = polar((R_OUT + R_IN) / 2 + 6, middle);
  const dark = tile.type === 'oport';
  return `
    <path d="M ${inA.x} ${inA.y} L ${outA.x} ${outA.y} A ${R_OUT} ${R_OUT} 0 0 0 ${outB.x} ${outB.y} L ${inB.x} ${inB.y} A ${R_IN} ${R_IN} 0 0 1 ${inA.x} ${inA.y} Z" fill="${tile.color}" stroke="#0a1420" stroke-width="0.6"/>
    <text x="${number.x}" y="${number.y + 2}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="4.6" font-weight="700" fill="${dark ? '#1a2535' : '#ffffff'}">${String(tile.n).padStart(2, '0')}</text>
    <text x="${label.x}" y="${label.y + 2}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="3.7" font-weight="700" letter-spacing="0.5" fill="${dark ? 'rgba(26,37,53,0.85)' : 'rgba(255,255,255,0.92)'}">${tile.short}</text>`;
}

function coreMarkup() {
  return `
    <circle cx="0" cy="0" r="${R_IN}" fill="#0a1420"/>
    <circle cx="0" cy="0" r="${R_IN - 2}" fill="none" stroke="#d4a84b" stroke-width="0.5"/>
    <circle cx="0" cy="-20" r="11" fill="none" stroke="#d4a84b" stroke-width="0.6"/>
    <text x="0" y="-16.5" text-anchor="middle" font-family="Fraunces,serif" font-weight="700" font-size="10" fill="#d4a84b">BC</text>
    <text x="0" y="2" text-anchor="middle" font-family="Fraunces,serif" font-weight="700" font-size="9" fill="#f4ecd8">BioCapital</text>
    <text x="0" y="12" text-anchor="middle" font-family="Fraunces,serif" font-style="italic" font-size="6.5" fill="#4dd0c9">Hospital</text>
    <text x="0" y="24" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="3.4" letter-spacing="2" fill="#526076">JORNADA ${Math.min(match.jornada, match.maxJornadas)}/${match.maxJornadas}</text>`;
}

function arrowMarkup() {
  const [from, to] = [38, 116];
  const [tail, head] = [clockwise(from), clockwise(to)];
  const slope = (to * Math.PI) / 180;
  const along = { x: Math.cos(slope), y: Math.sin(slope) };
  const across = { x: -along.y, y: along.x };
  const tip = { x: head.x + along.x * 7, y: head.y + along.y * 7 };
  const left = { x: head.x + across.x * 3.7, y: head.y + across.y * 3.7 };
  const right = { x: head.x - across.x * 3.7, y: head.y - across.y * 3.7 };
  return `
    <path d="M ${tail.x.toFixed(2)} ${tail.y.toFixed(2)} A ${ARROW_R} ${ARROW_R} 0 0 1 ${head.x.toFixed(2)} ${head.y.toFixed(2)}" fill="none" stroke="#e8705c" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="2.6 2.1"/>
    <polygon points="${pair(tip)} ${pair(left)} ${pair(right)}" fill="#e8705c"/>`;
}

function pawnMarkup(player, i) {
  const neighbors = match.players.filter((other) => other.pos === player.pos);
  const slot = neighbors.indexOf(player) - (neighbors.length - 1) / 2;
  const middle = 90 - (player.pos + 0.5) * SECTOR;
  const spot = polar((R_OUT + R_IN) / 2 - 6 + slot * 8, middle);
  const active = i === match.turnIdx;
  const halo = active
    ? `<circle cx="${spot.x}" cy="${spot.y}" r="7.6" fill="none" stroke="${player.color}" stroke-width="0.6" opacity="0.5"/>`
    : '';
  return `
    <circle cx="${spot.x}" cy="${spot.y}" r="${active ? 5.4 : 4.6}" fill="#0a1420" stroke="${player.color}" stroke-width="${active ? 2 : 1.4}"/>
    <text x="${spot.x}" y="${spot.y + 2}" text-anchor="middle" font-family="Fraunces,serif" font-weight="700" font-size="4.4" fill="${player.color}">J${i + 1}</text>${halo}`;
}

export function renderBoard() {
  $('boardSvg').innerHTML = [
    `<circle cx="0" cy="0" r="${R_OUT + 2}" fill="none" stroke="#b8902f" stroke-width="0.6"/>`,
    ...BOARD.map(sectorMarkup),
    coreMarkup(),
    arrowMarkup(),
    ...match.players.map(pawnMarkup),
  ].join('');
}

export function buildLegend() {
  $('boardLegend').innerHTML = LEGEND.map(
    ([color, label]) =>
      `<div class="bl-item"><span class="bl-swatch" style="background:${color}"></span>${label}</div>`,
  ).join('');
}

export function renderLog() {
  $('logList').innerHTML = match.log
    .map(
      (entry) => `
      <div class="log-entry ${entry.tone}">
        <span class="le-tag">${entry.tag}</span>
        <strong>${esc(entry.who)}</strong> ${entry.msg}
      </div>`,
    )
    .join('');
}

export function setPhase(label) {
  $('tbPhase').textContent = `Fase: ${label}`;
}

function moveButton({ move, icon, label, hint, cost = '', primary = false, enabled = true }) {
  return `
    <button class="act-btn${primary && enabled ? ' primary' : ''}" data-move="${move}"${enabled ? '' : ' disabled'}>
      <span class="ab-icon">${icon}</span>
      <span class="ab-body">${label}<span class="ab-sub">${hint}</span></span>
      ${enabled && cost ? `<span class="ab-cost">${cost}</span>` : ''}
    </button>`;
}

function paidMove(player, price, spec) {
  const enabled = player.budget >= price;
  return moveButton({
    ...spec,
    enabled,
    cost: `$${price}`,
    hint: enabled ? spec.hint : `Fondos insuficientes ($${price})`,
  });
}

function attendMove(player) {
  const equipped = countOptimal(player) > 0;
  const hint = player.attended
    ? 'Ya atendiste en este turno'
    : equipped
      ? '+1 paciente · gratis'
      : 'Requiere equipo óptimo';
  return moveButton({
    move: 'attend',
    icon: GLYPH.heart,
    label: 'Atender pacientes',
    hint,
    primary: true,
    enabled: equipped && !player.attended,
  });
}

function resolveMoves(player) {
  const tile = BOARD[player.pos];
  if (tile.type !== 'area') return '';
  const owner = match.players.find((other) => other.area === tile.label);
  const moves = [];
  if (owner === player) {
    moves.push(attendMove(player));
    moves.push(
      paidMove(player, 60, {
        move: 'maintain',
        icon: GLYPH.wrench,
        label: 'Mantenimiento preventivo',
        hint: 'Restaura o blinda un equipo',
      }),
    );
    if (hasFailure(player)) {
      moves.push(
        paidMove(player, 100, {
          move: 'repair',
          icon: GLYPH.gear,
          label: 'Correctivo de equipo',
          hint: 'Equipo en Falla → Óptimo',
        }),
      );
    }
    moves.push(
      paidMove(player, 120, {
        move: 'acquire',
        icon: GLYPH.plus,
        label: 'Adquirir equipo nuevo',
        hint: '+1 equipo óptimo',
      }),
    );
  } else if (owner) {
    moves.push(
      paidMove(player, 40, {
        move: 'cross',
        icon: GLYPH.handshake,
        label: 'Servicio cruzado',
        hint: `+1 paciente · pagas a ${esc(owner.name)}`,
      }),
    );
  } else {
    moves.push(
      paidMove(player, 30, {
        move: 'support',
        icon: GLYPH.heart,
        label: 'Atención de apoyo',
        hint: '+1 paciente en área neutral',
      }),
    );
  }
  moves.push(
    moveButton({ move: 'pass', icon: GLYPH.forward, label: 'Pasar turno', hint: 'Termina tu turno' }),
  );
  return moves.join('');
}

export function renderActions() {
  const player = activePlayer();
  $('diTurn').textContent = player.isCpu ? 'Turno de (CPU)' : 'Turno de';
  $('diName').textContent = player.name;
  $('diName').style.color = player.color;
  const wrap = $('actionBtns');
  if (player.isCpu) {
    wrap.innerHTML = '<div class="act-wait mono">CPU JUGANDO…</div>';
  } else if (match.turnPhase === 'roll') {
    wrap.innerHTML = moveButton({
      move: 'roll',
      icon: GLYPH.dice,
      label: 'Tirar el dado',
      hint: 'Avanza por el tablero',
      primary: true,
    });
  } else if (match.turnPhase === 'resolve') {
    wrap.innerHTML = resolveMoves(player);
  } else {
    wrap.innerHTML = '<div class="act-wait">Procesando…</div>';
  }
}

export function openModal(markup, choices) {
  defuse(autoContinue);
  $('modal').innerHTML = `${markup.banner}
    <div class="modal-body">
      ${markup.body}
      <div class="modal-actions">
        ${choices.map((choice) => `<button class="modal-btn${choice.ghost ? ' ghost' : ''}">${choice.label}</button>`).join('')}
      </div>
    </div>`;
  $('modal')
    .querySelectorAll('.modal-btn')
    .forEach((button, i) => button.addEventListener('click', choices[i].pick, { once: true }));
  $('modalVeil').classList.add('show');
}

export function closeModal() {
  defuse(autoContinue);
  $('modalVeil').classList.remove('show');
}

export function continueAfter(delay, task) {
  autoContinue = later(task, delay);
}

export function showCard(
  { color, type, code, title, icon, iconColor, text, effect, effectColor },
  onContinue,
  isCpu,
) {
  const ink = color === '#f1c40f' ? '#1a2535' : '#ffffff';
  openModal(
    {
      banner: `
    <div class="modal-banner" style="background:${color}">
      <span class="mb-type" style="color:${ink}">${type}</span>
      <span class="mb-code" style="color:${ink}">${code}</span>
    </div>`,
      body: `
      <div class="modal-card-art" style="background:#0a1420"><div style="color:${iconColor}">${icon}</div></div>
      <div class="modal-title">${title}</div>
      <div class="modal-text">${text}</div>
      <div class="modal-effect" style="color:${effectColor}">${effect}</div>`,
    },
    [{ label: 'Continuar', pick: onContinue }],
  );
  if (isCpu) continueAfter(1500, onContinue);
}

export function showCrisis(crisis, decisions, choices) {
  const stances = {
    pay: { text: 'APORTA', color: '#5cc98a' },
    skip: { text: 'NO APORTA', color: '#e8705c' },
  };
  const rows = match.players
    .map((player) => {
      const stance = stances[decisions[player.id]] || { text: 'PENDIENTE', color: '#526076' };
      return `
        <div class="crisis-pl">
          <span class="cp-dot" style="background:${player.color}"></span>
          <span class="cp-name">${esc(player.name)}${player.isCpu ? ' · CPU' : ''}</span>
          <span class="cp-status" style="color:${stance.color}">${stance.text}</span>
        </div>`;
    })
    .join('');
  openModal(
    {
      banner: `
    <div class="modal-banner" style="background:#c54a36">
      <span class="mb-type" style="color:#fff">CRISIS GLOBAL</span>
      <span class="mb-code" style="color:#fff">${crisis.code} · J${crisis.jornada}</span>
    </div>`,
      body: `
      <div class="modal-card-art" style="background:#1a0e0c"><div style="color:#e8705c">${crisis.icon}</div></div>
      <div class="modal-title">${crisis.title}</div>
      <div class="modal-text">${crisis.text}</div>
      <div class="modal-effect" style="color:#e8705c">Sanción por no aportar: −${crisis.penalty} IDB</div>
      <div class="crisis-players">${rows}</div>`,
    },
    choices,
  );
}

export function showEnding({ eyebrow, title, reason, ranked, hasWinner }) {
  const rows = ranked
    .map((player, i) => {
      const crowned = i === 0 && hasWinner;
      return `
      <div class="end-rank-row${crowned ? ' first' : ''}">
        <span class="erk-pos" style="color:${crowned ? 'var(--gold)' : 'var(--ink-mute)'}">${String(i + 1).padStart(2, '0')}</span>
        <span class="erk-dot" style="background:${player.color}"></span>
        <div style="flex:1">
          <div class="erk-name">${esc(player.name)}${player.isCpu ? ' · CPU' : ''}</div>
          <div class="erk-ach">${player.achievements.length ? player.achievements.join(' · ') : 'Sin logros'}</div>
        </div>
        <span class="erk-idb">IDB ${player.idb}</span>
      </div>`;
    })
    .join('');
  $('endCard').innerHTML = `
    <div class="end-eyebrow">${eyebrow}</div>
    <div class="end-title">${title}</div>
    <div class="end-reason">${reason}</div>
    <div class="end-ranking">${rows}</div>
    <div class="end-foot">IDB GLOBAL FINAL: ${match.globalIDB} · JORNADA ${Math.min(match.jornada, match.maxJornadas)}/${match.maxJornadas}</div>
    <button class="end-btn" id="btnAgain">Nueva partida</button>`;
  $('endScreen').style.display = 'flex';
}
