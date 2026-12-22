// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defuse, every, haltClock, later, still } from '../src/clock.js';

test('halting the clock drops every pending task', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let fired = 0;
  later(() => (fired += 1), 100);
  every(() => (fired += 1), 50);
  haltClock();
  t.mock.timers.tick(1000);
  assert.equal(fired, 0);
});

test('single tasks can be cancelled without touching the rest', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const seen = [];
  const fuse = later(() => seen.push('cancelled'), 100);
  later(() => seen.push('kept'), 100);
  const pulse = every(() => seen.push('beat'), 40);
  defuse(fuse);
  t.mock.timers.tick(80);
  still(pulse);
  t.mock.timers.tick(200);
  assert.deepEqual(seen, ['beat', 'beat', 'kept']);
});
