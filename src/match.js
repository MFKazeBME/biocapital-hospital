// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { AREA_TILES, PLAYER_COLORS } from './board.js';
import { shuffle } from './chance.js';
import { DECK_EVENTO, DECK_NORMA, DECK_OPORT } from './decks.js';
import { forgeUnit } from './equipment.js';
import { refreshIdb, scoreIdb } from './scoring.js';

const LOG_LIMIT = 40;

export let match = null;

export function createMatch(seats) {
  const areas = shuffle(AREA_TILES.map((tile) => tile.label));
  const players = seats.map((seat, i) => ({
    id: i,
    name: seat.name,
    isCpu: seat.isCpu,
    color: PLAYER_COLORS[i],
    area: areas[i],
    budget: 500,
    equipment: [forgeUnit(), forgeUnit()],
    patients: 0,
    incidents: 0,
    attended: false,
    idbMod: 0,
    idb: 0,
    idbDelta: 0,
    pos: 0,
    shield: false,
    normaPass: 0,
    crisisStreak: 0,
    zeroFailStreak: 0,
    achievements: [],
  }));
  players.forEach((player) => {
    player.idb = scoreIdb(player);
  });
  const fresh = {
    players,
    turnIdx: 0,
    jornada: 1,
    maxJornadas: 9,
    turnPhase: 'roll',
    decks: { evento: shuffle(DECK_EVENTO), norma: shuffle(DECK_NORMA), oport: shuffle(DECK_OPORT) },
    discards: { evento: [], norma: [], oport: [] },
    log: [],
    globalIDB: 0,
    busy: false,
    crisisDone: {},
  };
  refreshIdb(fresh);
  return fresh;
}

export function openMatch(seats) {
  match = createMatch(seats);
  return match;
}

export const activePlayer = () => match.players[match.turnIdx];

export function attendPatients(player) {
  if (player.attended) return false;
  player.attended = true;
  player.patients += 1;
  return true;
}

export function pushLog(tag, who, msg, tone = '') {
  match.log.unshift({ tag, who, msg, tone });
  if (match.log.length > LOG_LIMIT) match.log.pop();
}
