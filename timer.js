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
  var PRESETS = { classic: { focus: 25, short: 5, long: 15, every: 4 }, deep: { focus: 50, short: 10, long: 30, every: 3 }, study: { focus: 45, short: 15, long: 30, every: 2 }, rhythm: { focus: 52, short: 17, long: 30, every: 3 }, quick: { focus: 15, short: 3, long: 10, every: 4 } };
  /** add or take away time from the current timer */
  function addTime(s, ms, now) { if (s.running) { var e = Math.max(now + 1000, s.endsAt + ms); return Object.assign({}, s, { endsAt: e }); } return Object.assign({}, s, { left: Math.max(1000, s.left + ms) }); }
  /** share of the current timer done, 0..1 */
  function progress(s, now) { var L = length(s, s.phase); return L ? Math.min(1, Math.max(0, 1 - remaining(s, now) / L)) : 0; }
  /** days in a row (ending today, or yesterday if today has none yet) with at least goal sessions */
  function streak(stats, today, goal) { goal = goal || 1; var d = new Date(today + 'T00:00:00Z'), n = 0, key = function () { return d.toISOString().slice(0, 10); }; if (((stats[key()] || {}).sessions || 0) < goal) d.setUTCDate(d.getUTCDate() - 1); while (((stats[key()] || {}).sessions || 0) >= goal) { n++; d.setUTCDate(d.getUTCDate() - 1); } return n; }
  /** session log entry list -> totals per task and hour of day */
  function summary(log) { var byTask = {}, byHour = new Array(24).fill(0), total = 0; (log || []).forEach(function (e) { var t = e.task || 'No task'; byTask[t] = (byTask[t] || 0) + e.minutes; var h = new Date(e.at).getHours(); byHour[h] += e.minutes; total += e.minutes; }); var best = byHour.indexOf(Math.max.apply(null, byHour)); return { byTask: Object.keys(byTask).map(function (k) { return { task: k, minutes: byTask[k] }; }).sort(function (a, b) { return b.minutes - a.minutes; }), byHour: byHour, bestHour: total ? best : null, total: total }; }
  function csv(log) { var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return ['date,time,minutes,task,note'].concat((log || []).map(function (e) { var d = new Date(e.at), p = function (x) { return ('0' + x).slice(-2); }; return [d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), p(d.getHours()) + ':' + p(d.getMinutes()), e.minutes, q(e.task), q(e.note)].join(','); })).join('\n'); }
  /** how many sessions a task still needs and an end-time estimate */
  function plan(tasks, cfg, now) { var left = 0; (tasks || []).forEach(function (t) { if (!t.done) left += Math.max(0, (t.est || 0) - (t.pomos || 0)); }); var min = 0, done = 0; for (var i = 0; i < left; i++) { min += cfg.focus; done++; if (i < left - 1) min += done % cfg.every === 0 ? cfg.long : cfg.short; } return { sessions: left, minutes: min, endsAt: now + min * 60000 }; }
  return { PRESETS: PRESETS, addTime: addTime, progress: progress, streak: streak, summary: summary, csv: csv, plan: plan, DEFAULTS: DEFAULTS, create: create, remaining: remaining, start: start, pause: pause, advance: advance, tick: tick, reset: reset, fmt: fmt, nextPhase: nextPhase, logSession: logSession, lastDays: lastDays };
});
