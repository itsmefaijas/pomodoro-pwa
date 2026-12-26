const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../timer.js');
test('start pause resume keeps time', () => {
  let s = P.create(); s = P.start(s, 0); assert.equal(P.remaining(s, 60000), 24 * 60000);
  s = P.pause(s, 60000); assert.equal(P.remaining(s, 999999), 24 * 60000);
  s = P.start(s, 100000); assert.equal(P.remaining(s, 160000), 23 * 60000);
});
test('cycle focus short ... long', () => {
  let s = P.create({ focus: 1, short: 1, long: 2, every: 2 }), seq = [], now = 0;
  for (let i = 0; i < 6; i++) { s = P.start(s, now); now += 3 * 60000; const r = P.tick(s, now); seq.push(r.finished); s = r.state; }
  assert.deepEqual(seq, ['focus', 'short', 'focus', 'long', 'focus', 'short']); assert.equal(s.done, 3); assert.equal(s.phase, 'focus');
  assert.equal(P.tick(P.start(s, 0), 10).finished, null);
});
test('skip does not count, fmt, stats', () => {
  let s = P.advance(P.create(), false); assert.equal(s.phase, 'short'); assert.equal(s.done, 0);
  assert.equal(P.fmt(25 * 60000), '25:00'); assert.equal(P.fmt(59001), '01:00'); assert.equal(P.fmt(3600000 + 61000), '1:01:01');
  const st = {}; P.logSession(st, '2026-12-25', 25); P.logSession(st, '2026-12-25', 25);
  const d = P.lastDays(st, '2026-12-26', 3); assert.deepEqual(d.map(x => x.sessions), [0, 2, 0]); assert.equal(d[1].minutes, 50);
});
