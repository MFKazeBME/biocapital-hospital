// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import { PLAYER_COLORS } from './board.js';
import { haltClock } from './clock.js';
import { $, esc } from './dom.js';
import { match, openMatch, pushLog } from './match.js';
import {
  acquire,
  attend,
  beginTurn,
  crossService,
  maintain,
  passTurn,
  repair,
  rollDice,
  support,
} from './turns.js';
import { buildLegend, closeModal } from './view.js';

const MOVES = {
  roll: rollDice,
  attend,
  maintain,
  repair,
  acquire,
  cross: crossService,
  support,
  pass: passTurn,
};

const freshSeats = () =>
  PLAYER_COLORS.map((color, i) => ({ color, name: `Jugador ${i + 1}`, isCpu: i > 0 }));

let seats = freshSeats();
let seatCount = 3;

function renderSeats() {
  $('playerRows').innerHTML = seats
    .slice(0, seatCount)
    .map(
      (seat, i) => `
      <div class="player-row">
        <div class="pr-dot" style="background:${seat.color}"></div>
        <input class="pr-input" type="text" value="${esc(seat.name)}" maxlength="14" data-seat="${i}" aria-label="Nombre del jugador ${i + 1}">
        <div class="pr-cpu">
          <span>CPU</span>
          <div class="pr-toggle${seat.isCpu ? ' on' : ''}" data-seat="${i}"></div>
        </div>
      </div>`,
    )
    .join('');
}

function showScreen(name) {
  $('setup').style.display = name === 'setup' ? 'flex' : 'none';
  $('game').style.display = name === 'game' ? 'flex' : 'none';
  $('endScreen').style.display = 'none';
}

function startMatch() {
  haltClock();
  openMatch(
    seats
      .slice(0, seatCount)
      .map((seat, i) => ({ name: seat.name.trim() || `Jugador ${i + 1}`, isCpu: seat.isCpu })),
  );
  showScreen('game');
  buildLegend();
  pushLog('inicio', 'Partida iniciada', 'Cada jugador administra un área. Comienzan las 9 jornadas.', 'gold');
  match.players.forEach((player) => {
    pushLog(
      'asignación',
      player.name,
      `Área asignada: <strong>${player.area}</strong> · 2 equipos óptimos · $500 BMU`,
    );
  });
  beginTurn();
}

function returnToSetup() {
  haltClock();
  closeModal();
  showScreen('setup');
}

$('countBtns').addEventListener('click', (event) => {
  const button = event.target.closest('.count-btn');
  if (!button) return;
  document
    .querySelectorAll('.count-btn')
    .forEach((other) => other.classList.toggle('active', other === button));
  seatCount = Number(button.dataset.n);
  seats = freshSeats();
  renderSeats();
});

$('playerRows').addEventListener('input', (event) => {
  seats[event.target.dataset.seat].name = event.target.value;
});

$('playerRows').addEventListener('click', (event) => {
  const toggle = event.target.closest('.pr-toggle');
  if (!toggle) return;
  const seat = seats[toggle.dataset.seat];
  seat.isCpu = !seat.isCpu;
  toggle.classList.toggle('on', seat.isCpu);
});

$('actionBtns').addEventListener('click', (event) => {
  const button = event.target.closest('[data-move]');
  if (button) MOVES[button.dataset.move]();
});

$('endCard').addEventListener('click', (event) => {
  if (event.target.closest('#btnAgain')) returnToSetup();
});

$('btnStart').addEventListener('click', startMatch);
$('btnRestart').addEventListener('click', returnToSetup);

renderSeats();
