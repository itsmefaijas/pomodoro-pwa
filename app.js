(function () {
  'use strict';
  var P = window.Pomo, $ = function (id) { return document.getElementById(id); }, K = { cfg: 'pomo-cfg', tasks: 'pomo-tasks', stats: 'pomo-stats', state: 'pomo-state' };
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var cfg = load(K.cfg, P.DEFAULTS), tasks = load(K.tasks, []), stats = load(K.stats, {}), s = load(K.state, null) || P.create(cfg), cur = load('pomo-cur', null), log = load('pomo-log', []), goal = load('pomo-goal', 8), noise = null, lastTick = -1;
  s.cfg = cfg;
  var NAMES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function chime() {
    if (!$('sound').checked) return; try { var C = window.AudioContext || window.webkitAudioContext, a = new C(); [0, 0.25, 0.5].forEach(function (t, i) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(0.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, a.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.6); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.7); }); } catch (e) {}
  }
  function notify(text) { try { if (window.Notification && Notification.permission === 'granted') new Notification('Pomodoro', { body: text, icon: 'icon.svg' }); } catch (e) {} }
  function render() {
    var ms = P.remaining(s, Date.now()), t = P.fmt(ms); $('clock').textContent = t;
    document.title = (s.running ? t + ' · ' : '') + NAMES[s.phase] + ' · Pomodoro'; document.body.className = s.phase + (document.body.classList.contains('zen') ? ' zen' : '');
    $('go').textContent = s.running ? 'Pause' : ms < P.remaining(P.reset(s), 0) ? 'Resume' : 'Start';
    Array.prototype.forEach.call(document.querySelectorAll('.phases button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === s.phase)); });
    $('sub').textContent = s.phase === 'focus' ? 'Focus for ' + cfg.focus + ' minutes, then rest' : 'Take a break: stand up, stretch, drink water';
    var off = 339.3 * (1 - P.progress(s, Date.now())); $('ring').style.strokeDashoffset = off.toFixed(1);
    var nT = (stats[today()] || {}).sessions || 0; $('goalFill').style.width = Math.min(100, nT / goal * 100) + '%'; var stk = P.streak(stats, today(), goal); $('goalTxt').textContent = nT + ' of ' + goal + ' sessions today' + (nT >= goal ? ', goal reached 🎉' : '') + ' · goal streak: ' + stk + (stk === 1 ? ' day' : ' days');
    if ($('tick').checked && s.running && s.phase === 'focus' && ms <= 60000) { var sec = Math.ceil(ms / 1000); if (sec !== lastTick) { lastTick = sec; beep(sec <= 5 ? 1000 : 600, 0.03); } }
    var ct = tasks.filter(function (x) { return x.id === cur; })[0]; $('now').textContent = (ct ? 'Working on: ' + ct.text + ' · ' : '') + 'Sessions today: ' + ((stats[today()] || {}).sessions || 0);
  }
  function persist() { save(K.state, Object.assign({}, s, { cfg: undefined })); }
  function renderTasks() {
    var ul = $('tasks'); ul.textContent = '';
    tasks.forEach(function (t) {
      var li = document.createElement('li'); li.className = (t.id === cur ? 'cur ' : '') + (t.done ? 'done' : '');
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = t.done; cb.setAttribute('aria-label', 'Mark done'); cb.onchange = function () { t.done = cb.checked; if (t.done && cur === t.id) cur = null; save(K.tasks, tasks); save('pomo-cur', cur); renderTasks(); render(); };
      var sp = document.createElement('span'); sp.textContent = t.text + (t.pomos || t.est ? ' · 🍅 ' + (t.pomos || 0) + (t.est ? ' of ' + t.est : '') : '') + (t.est && t.pomos > t.est ? ' (over your estimate)' : '');
      var pick = document.createElement('button'); pick.type = 'button'; pick.textContent = t.id === cur ? 'Current' : 'Work on'; pick.disabled = t.done; pick.onclick = function () { cur = t.id; save('pomo-cur', cur); renderTasks(); render(); };
      var del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.setAttribute('aria-label', 'Delete task'); del.onclick = function () { tasks = tasks.filter(function (x) { return x !== t; }); if (cur === t.id) cur = null; save(K.tasks, tasks); renderTasks(); render(); };
      li.appendChild(cb); li.appendChild(sp); li.appendChild(pick); li.appendChild(del); ul.appendChild(li);
    });
    var pl = P.plan(tasks, cfg, Date.now()), e = new Date(pl.endsAt); $('plan').textContent = pl.sessions ? 'Left from your estimates: ' + pl.sessions + ' sessions, about ' + Math.floor(pl.minutes / 60) + ' h ' + pl.minutes % 60 + ' min with breaks. If you start now you finish around ' + ('0' + e.getHours()).slice(-2) + ':' + ('0' + e.getMinutes()).slice(-2) + '.' : '';
  }
  function renderChart() {
    var days = P.lastDays(stats, today(), 7), max = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([1])), box = $('chart'); box.textContent = '';
    days.forEach(function (d) { var c = document.createElement('div'), i = document.createElement('i'); i.style.height = Math.round(d.minutes / max * 80) + '%'; i.title = d.minutes + ' min'; c.appendChild(i); c.appendChild(document.createTextNode(d.day.slice(5))); box.appendChild(c); });
    var tl = $('todayLog'); tl.textContent = ''; log.filter(function (x) { var d = new Date(x.at); return today() === d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }).forEach(function (x) { var li = document.createElement('li'), d = new Date(x.at); li.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' · ' + x.minutes + ' min' + (x.task ? ' · ' + x.task : '') + (x.note ? ' · “' + x.note + '”' : ''); tl.appendChild(li); }); if (!tl.children.length) { var li0 = document.createElement('li'); li0.textContent = 'No sessions yet today.'; tl.appendChild(li0); }
    var month = log.filter(function (x) { return x.at > Date.now() - 30 * 864e5; }), sm = P.summary(month), bt = $('byTask'); bt.textContent = ''; sm.byTask.slice(0, 8).forEach(function (r) { var row = document.createElement('div'), a = document.createElement('span'), bar = document.createElement('i'), b = document.createElement('b'); a.textContent = r.task; bar.style.width = (r.minutes / sm.total * 100) + '%'; b.textContent = Math.floor(r.minutes / 60) + 'h ' + r.minutes % 60 + 'm'; row.appendChild(a); row.appendChild(bar); row.appendChild(b); bt.appendChild(row); });
    $('bestHour').textContent = sm.bestHour == null ? 'Finish a few sessions to see where your time goes.' : 'You focus most around ' + ('0' + sm.bestHour).slice(-2) + ':00. Try putting your hardest task there.';
    var hm = $('heat'), hd = P.lastDays(stats, today(), 84), hmax = Math.max.apply(null, hd.map(function (d) { return d.minutes; }).concat([1])); hm.textContent = ''; hd.forEach(function (d) { var c = document.createElement('i'); c.title = d.day + ': ' + d.minutes + ' min'; c.style.opacity = d.minutes ? (0.25 + 0.75 * d.minutes / hmax).toFixed(2) : ''; if (d.minutes) c.className = 'on'; hm.appendChild(c); });
    var tot = days.reduce(function (a, d) { return a + d.minutes; }, 0); $('total').textContent = 'This week: ' + Math.floor(tot / 60) + ' h ' + tot % 60 + ' min of focus in ' + days.reduce(function (a, d) { return a + d.sessions; }, 0) + ' sessions.';
  }
  function onFinish(phase) {
    chime();
    if (phase === 'focus') { P.logSession(stats, today(), cfg.focus); save(K.stats, stats); var t = tasks.filter(function (x) { return x.id === cur; })[0]; if (t) { t.pomos = (t.pomos || 0) + 1; save(K.tasks, tasks); renderTasks(); } log.push({ at: Date.now(), minutes: cfg.focus, task: t ? t.text : '' }); log = log.slice(-2000); save('pomo-log', log); $('noteF').hidden = false; $('noteIn').value = ''; renderChart(); }
    else $('noteF').hidden = true;
    var text = phase === 'focus' ? 'Focus session done. Time for a ' + (s.phase === 'long' ? 'long' : 'short') + ' break.' : 'Break over. Ready to focus?';
    $('msg').textContent = text; notify(text);
    if ($('auto').checked) s = P.start(s, Date.now());
    syncNoise();
  }
  function beep(f, d) { try { var C = window.AudioContext || window.webkitAudioContext; ctx = ctx || new C(); var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = 0.03; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d); } catch (e) {} }
  var ctx = null;
  function makeNoise(kind) {
    var C = window.AudioContext || window.webkitAudioContext; ctx = ctx || new C(); var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; if (kind === 'white') d[i] = w * 0.5; else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } }
    var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; var g = ctx.createGain(); g.gain.value = $('vol').value / 100 * 0.6; var node = src;
    if (kind === 'rain') { var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; src.connect(f); node = f; d.forEach(function (v, k) { if (Math.random() < 0.0008) d[k] = (Math.random() - 0.5) * 1.5; }); }
    node.connect(g); g.connect(ctx.destination); src.start(); return { src: src, gain: g };
  }
  function syncNoise() {
    var want = $('noise').value && s.running && (s.phase === 'focus' || $('noiseBreak').checked);
    if (want && (!noise || noise.kind !== $('noise').value)) { stopNoise(); try { noise = makeNoise($('noise').value); noise.kind = $('noise').value; } catch (e) { noise = null; } }
    else if (!want) stopNoise();
    if (noise) noise.gain.gain.value = $('vol').value / 100 * 0.6;
  }
  function stopNoise() { if (noise) { try { noise.src.stop(); } catch (e) {} noise = null; } }
  function loop() { var r = P.tick(s, Date.now()); if (r.finished) { s = r.state; onFinish(r.finished); persist(); } render(); }
  $('go').onclick = function () { s = s.running ? P.pause(s, Date.now()) : P.start(s, Date.now()); $('msg').textContent = ''; persist(); syncNoise(); render(); };
  $('skip').onclick = function () { s = P.advance(s, false); persist(); syncNoise(); render(); };
  $('reset').onclick = function () { s = P.reset(s); persist(); syncNoise(); render(); };
  $('plus').onclick = function () { s = P.addTime(s, 60000, Date.now()); persist(); render(); };
  $('minus').onclick = function () { s = P.addTime(s, -60000, Date.now()); persist(); render(); };
  $('noteF').onsubmit = function (e) { e.preventDefault(); var v = $('noteIn').value.trim(); if (v && log.length) { log[log.length - 1].note = v.slice(0, 200); save('pomo-log', log); renderChart(); } $('noteF').hidden = true; };
  $('noise').onchange = syncNoise; $('noiseBreak').onchange = syncNoise; $('vol').oninput = syncNoise;
  ['tick', 'noise', 'noiseBreak', 'vol', 'sound', 'auto'].forEach(function (id) { var el = $(id), k = 'pomo-ui-' + id, v = load(k, null); if (v != null) { if (el.type === 'checkbox') el.checked = v; else el.value = v; } el.addEventListener('change', function () { save(k, el.type === 'checkbox' ? el.checked : el.value); }); });
  $('cGoal').value = goal; $('cGoal').onchange = function () { goal = Math.max(1, Math.min(20, Math.round(+$('cGoal').value) || 8)); $('cGoal').value = goal; save('pomo-goal', goal); render(); };
  $('preset').onchange = function () { var pr = P.PRESETS[$('preset').value]; if (!pr) return; cfg = Object.assign({}, cfg, pr); save(K.cfg, cfg); s.cfg = cfg; Object.keys(fields).forEach(function (id) { $(id).value = cfg[fields[id]]; }); if (!s.running) s = P.reset(s); persist(); render(); renderTasks(); $('msg').textContent = 'Preset set: ' + pr.focus + ' min focus, ' + pr.short + ' min break.'; };
  $('clearDone').onclick = function () { tasks = tasks.filter(function (t) { return !t.done; }); save(K.tasks, tasks); renderTasks(); };
  function dl(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('csvBtn').onclick = function () { dl('pomodoro-sessions.csv', P.csv(log), 'text/csv'); };
  $('backup').onclick = function () { dl('pomodoro-backup.json', JSON.stringify({ app: 'pomodoro', cfg: cfg, tasks: tasks, stats: stats, log: log, goal: goal }), 'application/json'); };
  $('restore').onchange = function () { var f = $('restore').files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); if (d.app !== 'pomodoro') throw 0; cfg = Object.assign({}, P.DEFAULTS, d.cfg); tasks = d.tasks || []; stats = d.stats || {}; log = d.log || []; goal = d.goal || 8; save(K.cfg, cfg); save(K.tasks, tasks); save(K.stats, stats); save('pomo-log', log); save('pomo-goal', goal); s.cfg = cfg; $('cGoal').value = goal; Object.keys(fields).forEach(function (id) { $(id).value = cfg[fields[id]]; }); renderTasks(); renderChart(); render(); $('msg').textContent = 'Backup restored.'; } catch (e) { $('msg').textContent = 'That file is not a Pomodoro backup.'; } }; r.readAsText(f); };
  document.addEventListener('keydown', function (e) { var tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); $('go').click(); } else if (k === 's') $('skip').click(); else if (k === 'r') $('reset').click(); else if (k === '+' || k === '=') $('plus').click(); else if (k === '-') $('minus').click(); else if (k === 'f') document.body.classList.toggle('zen'); });
  Array.prototype.forEach.call(document.querySelectorAll('.phases button'), function (b) { b.onclick = function () { s = P.reset(Object.assign({}, s, { phase: b.dataset.p })); persist(); render(); }; });
  $('addf').onsubmit = function (e) { e.preventDefault(); var v = $('newTask').value.trim(); if (!v) return; var t = { id: Date.now() + '-' + tasks.length, text: v, done: false, pomos: 0, est: Math.max(0, Math.min(20, Math.round(+$('newEst').value) || 0)) }; $('newEst').value = ''; tasks.push(t); if (!cur) cur = t.id; save(K.tasks, tasks); save('pomo-cur', cur); $('newTask').value = ''; renderTasks(); render(); };
  var fields = { cFocus: 'focus', cShort: 'short', cLong: 'long', cEvery: 'every' };
  Object.keys(fields).forEach(function (id) { $(id).value = cfg[fields[id]]; $(id).onchange = function () { var v = Math.max(1, Math.min(120, Math.round(+$(id).value) || P.DEFAULTS[fields[id]])); $(id).value = v; cfg = Object.assign({}, cfg); cfg[fields[id]] = v; save(K.cfg, cfg); s.cfg = cfg; if (!s.running) s = P.reset(s); persist(); render(); renderTasks(); }; });
  $('notify').onclick = function () { if (!window.Notification) { $('msg').textContent = 'This browser does not support notifications.'; return; } Notification.requestPermission().then(function (p) { $('msg').textContent = p === 'granted' ? 'Notifications are on.' : 'Notifications are off. You can change this in your browser settings.'; }); };
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
  setInterval(loop, 250); document.addEventListener('visibilitychange', loop);
  renderTasks(); renderChart(); render();
})();
