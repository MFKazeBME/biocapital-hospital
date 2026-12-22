// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { countOptimal } from './equipment.js';

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function scoreIdb(player) {
  const budget = clamp(player.budget / 10, 0, 100);
  const units = player.equipment.length;
  const equipment = units ? (countOptimal(player) / units) * 100 : 0;
  const patients = clamp(40 + player.patients * 7, 0, 100);
  const incidents = clamp(85 - player.incidents * 13, 0, 100);
  const base = 0.3 * budget + 0.25 * equipment + 0.25 * patients + 0.2 * incidents;
  return clamp(Math.round(base + player.idbMod), 0, 120);
}

export function refreshIdb(match) {
  match.players.forEach((player) => {
    const latest = scoreIdb(player);
    player.idbDelta = latest - player.idb;
    player.idb = latest;
  });
  const total = match.players.reduce((sum, player) => sum + player.idb, 0);
  match.globalIDB = Math.round(total / match.players.length);
}
