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

export const forgeUnit = (state = 'optimo') => ({ name: UNIT_NAMES[pickIndex(UNIT_NAMES.length)], state });

export const countOptimal = (player) => player.equipment.filter((unit) => unit.state === 'optimo').length;

export const pickOptimal = (player) => player.equipment.find((unit) => unit.state === 'optimo');

export const pickAny = (player) =>
  player.equipment.find((unit) => unit.state !== 'falla') || player.equipment[0];

export const hasFailure = (player) => player.equipment.some((unit) => unit.state === 'falla');

export function addEquip(player, state) {
  player.equipment.push(forgeUnit(state));
}

export function degradeOne(player) {
  const healthy = pickOptimal(player);
  if (healthy) {
    healthy.state = 'degradado';
    return;
  }
  const worn = player.equipment.find((unit) => unit.state === 'degradado');
  if (worn) worn.state = 'falla';
}

export function wearOvernight(player) {
  if (player.shield) {
    player.shield = false;
    return;
  }
  player.equipment.forEach((unit) => {
    if (unit.state === 'optimo' && Math.random() < 0.22) unit.state = 'degradado';
    else if (unit.state === 'degradado' && Math.random() < 0.3) unit.state = 'falla';
  });
}
