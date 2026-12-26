(function () {
  'use strict';
  var P = window.Pomo, $ = function (id) { return document.getElementById(id); }, K = { cfg: 'pomo-cfg', tasks: 'pomo-tasks', stats: 'pomo-stats', state: 'pomo-state' };
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var cfg = load(K.cfg, P.DEFAULTS), tasks = load(K.tasks, []), stats = load(K.stats, {}), s = load(K.state, null) || P.create(cfg), cur = load('pomo-cur', null);
  s.cfg = cfg;
  var NAMES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function chime() {
    if (!$('sound').checked) return; try { var C = window.AudioContext || window.webkitAudioContext, a = new C(); [0, 0.25, 0.5].forEach(function (t, i) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(0.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, a.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.6); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.7); }); } catch (e) {}
  }
  function notify(text) { try { if (window.Notification && Notification.permission === 'granted') new Notification('Pomodoro', { body: text, icon: 'icon.svg' }); } catch (e) {} }
  function render() {
    var ms = P.remaining(s, Date.now()), t = P.fmt(ms); $('clock').textContent = t;
    document.title = (s.running ? t + ' · ' : '') + NAMES[s.phase] + ' · Pomodoro'; document.body.className = s.phase;
    $('go').textContent = s.running ? 'Pause' : ms < P.remaining(P.reset(s), 0) ? 'Resume' : 'Start';
    Array.prototype.forEach.call(document.querySelectorAll('.phases button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === s.phase)); });
    $('sub').textContent = s.phase === 'focus' ? 'Focus for ' + cfg.focus + ' minutes, then rest' : 'Take a break: stand up, stretch, drink water';
    var ct = tasks.filter(function (x) { return x.id === cur; })[0]; $('now').textContent = (ct ? 'Working on: ' + ct.text + ' · ' : '') + 'Sessions today: ' + ((stats[today()] || {}).sessions || 0);
  }
  function persist() { save(K.state, Object.assign({}, s, { cfg: undefined })); }
  function renderTasks() {
    var ul = $('tasks'); ul.textContent = '';
    tasks.forEach(function (t) {
      var li = document.createElement('li'); li.className = (t.id === cur ? 'cur ' : '') + (t.done ? 'done' : '');
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = t.done; cb.setAttribute('aria-label', 'Mark done'); cb.onchange = function () { t.done = cb.checked; if (t.done && cur === t.id) cur = null; save(K.tasks, tasks); save('pomo-cur', cur); renderTasks(); render(); };
      var sp = document.createElement('span'); sp.textContent = t.text + (t.pomos ? ' · 🍅 ' + t.pomos : '');
      var pick = document.createElement('button'); pick.type = 'button'; pick.textContent = t.id === cur ? 'Current' : 'Work on'; pick.disabled = t.done; pick.onclick = function () { cur = t.id; save('pomo-cur', cur); renderTasks(); render(); };
      var del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.setAttribute('aria-label', 'Delete task'); del.onclick = function () { tasks = tasks.filter(function (x) { return x !== t; }); if (cur === t.id) cur = null; save(K.tasks, tasks); renderTasks(); render(); };
      li.appendChild(cb); li.appendChild(sp); li.appendChild(pick); li.appendChild(del); ul.appendChild(li);
    });
  }
  function renderChart() {
    var days = P.lastDays(stats, today(), 7), max = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([1])), box = $('chart'); box.textContent = '';
    days.forEach(function (d) { var c = document.createElement('div'), i = document.createElement('i'); i.style.height = Math.round(d.minutes / max * 80) + '%'; i.title = d.minutes + ' min'; c.appendChild(i); c.appendChild(document.createTextNode(d.day.slice(5))); box.appendChild(c); });
    var tot = days.reduce(function (a, d) { return a + d.minutes; }, 0); $('total').textContent = 'This week: ' + Math.floor(tot / 60) + ' h ' + tot % 60 + ' min of focus in ' + days.reduce(function (a, d) { return a + d.sessions; }, 0) + ' sessions.';
  }
  function onFinish(phase) {
    chime();
    if (phase === 'focus') { P.logSession(stats, today(), cfg.focus); save(K.stats, stats); var t = tasks.filter(function (x) { return x.id === cur; })[0]; if (t) { t.pomos = (t.pomos || 0) + 1; save(K.tasks, tasks); renderTasks(); } renderChart(); }
    var text = phase === 'focus' ? 'Focus session done. Time for a ' + (s.phase === 'long' ? 'long' : 'short') + ' break.' : 'Break over. Ready to focus?';
    $('msg').textContent = text; notify(text);
    if ($('auto').checked) s = P.start(s, Date.now());
  }
  function loop() { var r = P.tick(s, Date.now()); if (r.finished) { s = r.state; onFinish(r.finished); persist(); } render(); }
  $('go').onclick = function () { s = s.running ? P.pause(s, Date.now()) : P.start(s, Date.now()); $('msg').textContent = ''; persist(); render(); };
  $('skip').onclick = function () { s = P.advance(s, false); persist(); render(); };
  $('reset').onclick = function () { s = P.reset(s); persist(); render(); };
  Array.prototype.forEach.call(document.querySelectorAll('.phases button'), function (b) { b.onclick = function () { s = P.reset(Object.assign({}, s, { phase: b.dataset.p })); persist(); render(); }; });
  $('addf').onsubmit = function (e) { e.preventDefault(); var v = $('newTask').value.trim(); if (!v) return; var t = { id: Date.now() + '-' + tasks.length, text: v, done: false, pomos: 0 }; tasks.push(t); if (!cur) cur = t.id; save(K.tasks, tasks); save('pomo-cur', cur); $('newTask').value = ''; renderTasks(); render(); };
  var fields = { cFocus: 'focus', cShort: 'short', cLong: 'long', cEvery: 'every' };
  Object.keys(fields).forEach(function (id) { $(id).value = cfg[fields[id]]; $(id).onchange = function () { var v = Math.max(1, Math.min(120, Math.round(+$(id).value) || P.DEFAULTS[fields[id]])); $(id).value = v; cfg = Object.assign({}, cfg); cfg[fields[id]] = v; save(K.cfg, cfg); s.cfg = cfg; if (!s.running) s = P.reset(s); persist(); render(); }; });
  $('notify').onclick = function () { if (!window.Notification) { $('msg').textContent = 'This browser does not support notifications.'; return; } Notification.requestPermission().then(function (p) { $('msg').textContent = p === 'granted' ? 'Notifications are on.' : 'Notifications are off. You can change this in your browser settings.'; }); };
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
  setInterval(loop, 250); document.addEventListener('visibilitychange', loop);
  renderTasks(); renderChart(); render();
})();
