// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { BOARD } from './board.js';
import { addEquip, countOptimal } from './equipment.js';
import { attendPatients, match } from './match.js';

function manageOwnArea(player) {
  const broken = player.equipment.find((unit) => unit.state === 'falla');
  const worn = player.equipment.find((unit) => unit.state === 'degradado');
  if (broken && player.budget >= 100) {
    player.budget -= 100;
    broken.state = 'optimo';
    return 'aplicó correctivo (Falla → Óptimo) · −$100';
  }
  if (worn && player.budget >= 60) {
    player.budget -= 60;
    worn.state = 'optimo';
    return 'realizó MP: equipo restaurado · −$60';
  }
  if (player.budget >= 260 && player.equipment.length < 5) {
    player.budget -= 120;
    addEquip(player, 'optimo');
    return 'adquirió un equipo nuevo · −$120';
  }
  if (countOptimal(player) > 0) {
    attendPatients(player);
    return 'atendió pacientes · +1 paciente';
  }
  return 'pasó turno sin acción';
}

export function decideAreaMove(player) {
  const tile = BOARD[player.pos];
  const owner = match.players.find((other) => other.area === tile.label);
  if (owner === player) return manageOwnArea(player);
  if (owner) {
    if (player.budget < 200) return 'no operó en área ajena';
    player.budget -= 40;
    owner.budget += 25;
    player.patients += 1;
    return `usó servicio cruzado en ${tile.label} · +1 paciente · −$40`;
  }
  if (player.budget < 160) return 'no operó en área neutral';
  player.budget -= 30;
  player.patients += 1;
  return 'dio atención de apoyo · +1 paciente · −$30';
}
