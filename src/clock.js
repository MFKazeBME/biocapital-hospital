// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
const fuses = new Set();
const pulses = new Set();

export function later(task, delay) {
  const fuse = setTimeout(() => {
    fuses.delete(fuse);
    task();
  }, delay);
  fuses.add(fuse);
  return fuse;
}

export function defuse(fuse) {
  clearTimeout(fuse);
  fuses.delete(fuse);
}

export function every(task, period) {
  const pulse = setInterval(task, period);
  pulses.add(pulse);
  return pulse;
}

export function still(pulse) {
  clearInterval(pulse);
  pulses.delete(pulse);
}

export function haltClock() {
  for (const fuse of fuses) clearTimeout(fuse);
  for (const pulse of pulses) clearInterval(pulse);
  fuses.clear();
  pulses.clear();
}
