// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREA_TILES, BOARD } from '../src/board.js';
import { DECK_CRISIS, DECK_EVENTO, DECK_NORMA, DECK_OPORT } from '../src/decks.js';
import { degrade, returnLoans, wearOvernight } from '../src/equipment.js';
import { attendPatients, createMatch } from '../src/match.js';
import { refreshIdb, scoreIdb } from '../src/scoring.js';

const seats = [
  { name: 'Ana', isCpu: false },
  { name: 'Luis', isCpu: true },
  { name: 'Eva', isCpu: true },
];

const unit = (state) => ({ name: 'Monitor fetal', state });

test('a new match gives every player a different area and an IDB of 67', () => {
  const match = createMatch(seats);
  assert.equal(new Set(match.players.map((player) => player.area)).size, seats.length);
  assert.deepEqual(
    match.players.map((player) => player.idb),
    [67, 67, 67],
  );
  assert.equal(match.globalIDB, 67);
});

test('the IDB weighs budget, equipment, patients and incidents', () => {
  const player = {
    budget: 1000,
    equipment: [unit('optimo'), unit('falla')],
    patients: 9,
    incidents: 1,
    idbMod: 0,
  };
  assert.equal(scoreIdb(player), Math.round(0.3 * 100 + 0.25 * 50 + 0.25 * 100 + 0.2 * 72));
});

test('the IDB stays between 0 and 120', () => {
  const base = { budget: 0, equipment: [], patients: 0, incidents: 9 };
  assert.equal(scoreIdb({ ...base, idbMod: -500 }), 0);
  assert.equal(scoreIdb({ ...base, idbMod: 500 }), 120);
});

test('attending patients counts once per turn', () => {
  const match = createMatch(seats);
  const [player] = match.players;
  assert.equal(attendPatients(player), true);
  assert.equal(attendPatients(player), false);
  assert.equal(player.patients, 1);
  player.attended = false;
  assert.equal(attendPatients(player), true);
  assert.equal(player.patients, 2);
});

test('wear takes healthy units first and then breaks worn ones', () => {
  const player = { equipment: [unit('degradado'), unit('optimo')] };
  degrade(player);
  assert.deepEqual(
    player.equipment.map((item) => item.state),
    ['degradado', 'degradado'],
  );
  degrade(player);
  assert.deepEqual(
    player.equipment.map((item) => item.state),
    ['falla', 'degradado'],
  );
});

test('a shield absorbs one night of wear', () => {
  const player = { shield: true, equipment: [unit('optimo'), unit('degradado')] };
  wearOvernight(player);
  assert.equal(player.shield, false);
  assert.deepEqual(
    player.equipment.map((item) => item.state),
    ['optimo', 'degradado'],
  );
});

test('every card leaves a valid player behind', () => {
  for (const card of [...DECK_EVENTO, ...DECK_NORMA, ...DECK_OPORT]) {
    for (const budget of [0, 500]) {
      const match = createMatch(seats);
      const [player] = match.players;
      player.budget = budget;
      const outcome = card.effect(player);
      refreshIdb(match);
      assert.ok(outcome.fx && outcome.tone, card.code);
      assert.ok(player.budget >= 0, card.code);
      assert.ok(player.idb >= 0 && player.idb <= 120, card.code);
    }
  }
});

const everyMix = ['optimo', 'degradado', 'falla'].flatMap((first) =>
  ['optimo', 'degradado', 'falla'].map((second) => [first, second]),
);

const plain = (line) => line.replace(/<[^>]+>/g, '');

const find = (code) =>
  [...DECK_EVENTO, ...DECK_NORMA, ...DECK_OPORT, ...DECK_CRISIS].find((card) => card.code === code);

function draw(code, states, budget = 500) {
  const [player] = createMatch(seats).players;
  player.budget = budget;
  player.equipment = states.map(unit);
  const outcome = find(code).effect(player);
  return { player, outcome, states: player.equipment.map((item) => item.state) };
}

test('every amount a card applies is written on the card', () => {
  for (const card of [...DECK_EVENTO, ...DECK_NORMA, ...DECK_OPORT]) {
    const promised = plain(card.text);
    for (const states of everyMix) {
      for (const budget of [0, 500]) {
        for (const patients of [0, 5]) {
          const [player] = createMatch(seats).players;
          Object.assign(player, { budget, patients, equipment: states.map(unit) });
          const before = { ...player };
          const { fx } = card.effect(player);
          const moved = player.budget - before.budget;
          const scored = player.idbMod - before.idbMod;
          if (moved) assert.ok(promised.includes(`$${Math.abs(moved)}`), `${card.code} ${fx}`);
          if (scored) {
            assert.ok(
              promised.includes(`${scored > 0 ? '+' : '−'}${Math.abs(scored)} IDB`),
              `${card.code} ${fx}`,
            );
          }
          assert.equal(/turno/i.test(`${promised} ${fx}`), false, card.code);
        }
      }
    }
  }
});

test('a chain failure hits two different units and says so when only one was working', () => {
  assert.deepEqual(draw('EVT-10', ['optimo', 'optimo']).states, ['degradado', 'degradado']);
  assert.deepEqual(draw('EVT-10', ['degradado', 'optimo']).states, ['falla', 'degradado']);
  const alone = draw('EVT-10', ['falla', 'optimo']);
  assert.deepEqual(alone.states, ['falla', 'degradado']);
  assert.match(alone.outcome.fx, /^1 equipo/);
  assert.match(draw('EVT-10', ['falla', 'falla']).outcome.fx, /^Sin equipos/);
});

test('a power cut only touches an optimal unit', () => {
  for (const states of everyMix) {
    const cut = draw('EVT-04', states);
    const changed = cut.states.filter((state, i) => state !== states[i]);
    assert.deepEqual(changed, states.includes('optimo') ? ['degradado'] : [], states.join());
  }
});

test('a recall takes one working unit out of service', () => {
  for (const states of everyMix) {
    const failed = (list) => list.filter((state) => state === 'falla').length;
    const working = failed(states) < states.length;
    assert.equal(failed(draw('EVT-01', states).states), failed(states) + (working ? 1 : 0), states.join());
  }
});

test('a borrowed unit does not wear for three shifts and then goes back', () => {
  const { player } = draw('OPO-04', ['optimo', 'optimo']);
  const borrowed = player.equipment[2];
  assert.equal(player.equipment.length, 3);
  for (const returned of [0, 0, 1]) {
    for (let night = 0; night < 40; night++) wearOvernight(player);
    assert.equal(borrowed.state, 'optimo');
    assert.equal(returnLoans(player), returned);
  }
  assert.equal(player.equipment.includes(borrowed), false);
  assert.equal(player.equipment.length, 2);
});

test('the three crises ask for the same thing and name their price', () => {
  const terms = DECK_CRISIS.map(({ code, cost, text }) => {
    const line = plain(text);
    assert.ok(line.includes(`$${cost} BMU`), code);
    return line.slice(line.indexOf('Cada jugador')).replace(`$${cost}`, '$');
  });
  assert.equal(new Set(terms).size, 1);
});

test('the board and the decks keep their published size', () => {
  assert.equal(BOARD.length, 20);
  assert.equal(AREA_TILES.length, 10);
  const codes = [...DECK_EVENTO, ...DECK_NORMA, ...DECK_OPORT, ...DECK_CRISIS].map((card) => card.code);
  assert.equal(new Set(codes).size, 31);
});
