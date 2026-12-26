// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { pickIndex } from './chance.js';

const UNIT_NAMES = [
  'Monitor de signos vitales',
  'Bomba de infusión',
  'Ventilador mecánico',
  'Desfibrilador',
  'Electrocardiógrafo',
  'Ultrasonido portátil',
  'Rayos X móvil',
  'Incubadora neonatal',
  'Lámpara quirúrgica',
  'Aspirador de secreciones',
  'Bomba de jeringa',
  'Monitor fetal',
];

const BELOW = { optimo: 'degradado', degradado: 'falla' };

export const forgeUnit = (state = 'optimo') => ({ name: UNIT_NAMES[pickIndex(UNIT_NAMES.length)], state });

export const countOptimal = (player) => player.equipment.filter((unit) => unit.state === 'optimo').length;

export const pickOptimal = (player) => player.equipment.find((unit) => unit.state === 'optimo');

export const pickWorking = (player) => player.equipment.find((unit) => unit.state !== 'falla');

export const pickOwn = (player) =>
  player.equipment.find((unit) => !unit.loan && unit.state !== 'falla') || player.equipment[0];

export const hasFailure = (player) => player.equipment.some((unit) => unit.state === 'falla');

export function addEquip(player, state, extra = {}) {
  player.equipment.push({ ...forgeUnit(state), ...extra });
}

export function degrade(player, count = 1) {
  const order = ['optimo', 'degradado'].flatMap((state) =>
    player.equipment.filter((unit) => unit.state === state),
  );
  const hit = order.slice(0, count);
  hit.forEach((unit) => {
    unit.state = BELOW[unit.state];
  });
  return hit.length;
}

export function wearOvernight(player) {
  if (player.shield) {
    player.shield = false;
    return;
  }
  player.equipment.forEach((unit) => {
    if (unit.loan) return;
    if (unit.state === 'optimo' && Math.random() < 0.22) unit.state = 'degradado';
    else if (unit.state === 'degradado' && Math.random() < 0.3) unit.state = 'falla';
  });
}

export function returnLoans(player) {
  const kept = player.equipment.filter((unit) => {
    if (!unit.loan) return true;
    unit.loan -= 1;
    return unit.loan > 0;
  });
  const returned = player.equipment.length - kept.length;
  player.equipment = kept;
  return returned;
}
