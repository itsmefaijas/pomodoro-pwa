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
test('add time, progress, presets', () => {
  let s = P.start(P.create(), 0); s = P.addTime(s, 60000, 0); assert.equal(P.remaining(s, 0), 26 * 60000);
  assert.equal(P.remaining(P.addTime(s, -30 * 60000, 0), 0), 1000);
  const p = P.pause(P.start(P.create(), 0), 0); assert.equal(P.addTime(p, 120000, 0).left, 27 * 60000);
  assert.equal(P.progress(P.start(P.create(), 0), 12.5 * 60000), 0.5); assert.equal(P.PRESETS.deep.focus, 50);
});
test('streak, summary, csv, plan', () => {
  const st = {}; ['2026-12-24', '2026-12-25', '2026-12-26'].forEach(d => { P.logSession(st, d, 25); P.logSession(st, d, 25); });
  assert.equal(P.streak(st, '2026-12-27', 1), 3); assert.equal(P.streak(st, '2026-12-26', 2), 3); assert.equal(P.streak(st, '2026-12-26', 3), 0);
  const log = [{ at: new Date(2026, 11, 26, 9, 5).getTime(), minutes: 25, task: 'Report' }, { at: new Date(2026, 11, 26, 9, 40).getTime(), minutes: 25, task: 'Report', note: 'drafted, part 2' }, { at: new Date(2026, 11, 26, 15, 0).getTime(), minutes: 50, task: 'Email' }];
  const sm = P.summary(log); assert.equal(sm.total, 100); assert.equal(sm.bestHour, 9); assert.deepEqual(sm.byTask.map(x => x.task), ['Report', 'Email']);
  const c = P.csv(log).split('\n'); assert.equal(c.length, 4); assert.equal(c[2], '2026-12-26,09:40,25,Report,"drafted, part 2"');
  const pl = P.plan([{ est: 3, pomos: 1 }, { est: 2, pomos: 0 }, { est: 5, done: true }], P.DEFAULTS, 0); assert.equal(pl.sessions, 4); assert.equal(pl.minutes, 4 * 25 + 3 * 5);
});
