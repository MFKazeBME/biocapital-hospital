// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREA_TILES, BOARD } from '../src/board.js';
import { DECK_CRISIS, DECK_EVENTO, DECK_NORMA, DECK_OPORT } from '../src/decks.js';
import { degradeOne, wearOvernight } from '../src/equipment.js';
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
  degradeOne(player);
  assert.deepEqual(
    player.equipment.map((item) => item.state),
    ['degradado', 'degradado'],
  );
  degradeOne(player);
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

test('the board and the decks keep their published size', () => {
  assert.equal(BOARD.length, 20);
  assert.equal(AREA_TILES.length, 10);
  const codes = [...DECK_EVENTO, ...DECK_NORMA, ...DECK_OPORT, ...DECK_CRISIS].map((card) => card.code);
  assert.equal(new Set(codes).size, 31);
});
