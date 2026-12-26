/* Pomodoro timer state machine based on wall-clock timestamps (keeps time when the tab sleeps). Browser: window.Pomo. Node: require('./timer.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pomo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DEFAULTS = { focus: 25, short: 5, long: 15, every: 4 };
  function create(cfg) { cfg = Object.assign({}, DEFAULTS, cfg || {}); return { cfg: cfg, phase: 'focus', done: 0, endsAt: null, left: cfg.focus * 60000, running: false }; }
  function length(s, phase) { return s.cfg[phase] * 60000; }
  function remaining(s, now) { return s.running ? Math.max(0, s.endsAt - now) : s.left; }
  function start(s, now) { if (s.running) return s; return Object.assign({}, s, { running: true, endsAt: now + s.left }); }
  function pause(s, now) { if (!s.running) return s; return Object.assign({}, s, { running: false, left: remaining(s, now), endsAt: null }); }
  function nextPhase(s) { if (s.phase !== 'focus') return 'focus'; return (s.done + 1) % s.cfg.every === 0 ? 'long' : 'short'; }
  /** move to the next phase; completed=true counts a finished focus session */
  function advance(s, completed) {
    var done = s.done + (s.phase === 'focus' && completed ? 1 : 0), p = s.phase !== 'focus' ? 'focus' : (done % s.cfg.every === 0 && completed ? 'long' : 'short');
    if (s.phase === 'focus' && !completed) p = 'short';
    return Object.assign({}, s, { phase: p, done: done, running: false, endsAt: null, left: length(s, p) });
  }
  /** call on every tick; returns {state, finished: phase|null} */
  function tick(s, now) { if (s.running && now >= s.endsAt) { var f = s.phase; return { state: advance(s, true), finished: f }; } return { state: s, finished: null }; }
  function reset(s) { return Object.assign({}, s, { running: false, endsAt: null, left: length(s, s.phase) }); }
  function fmt(ms) { var x = Math.ceil(ms / 1000); return (x >= 3600 ? Math.floor(x / 3600) + ':' : '') + ('0' + Math.floor(x % 3600 / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2); }
  /** add minutes of focus to daily stats {'YYYY-MM-DD': {sessions, minutes}} */
  function logSession(stats, day, minutes) { var d = stats[day] || { sessions: 0, minutes: 0 }; stats[day] = { sessions: d.sessions + 1, minutes: d.minutes + minutes }; return stats; }
  function lastDays(stats, today, n) { var out = [], d = new Date(today + 'T00:00:00Z'); for (var i = n - 1; i >= 0; i--) { var x = new Date(d.getTime() - i * 864e5).toISOString().slice(0, 10); out.push({ day: x, sessions: (stats[x] || {}).sessions || 0, minutes: (stats[x] || {}).minutes || 0 }); } return out; }
  return { DEFAULTS: DEFAULTS, create: create, remaining: remaining, start: start, pause: pause, advance: advance, tick: tick, reset: reset, fmt: fmt, nextPhase: nextPhase, logSession: logSession, lastDays: lastDays };
});
