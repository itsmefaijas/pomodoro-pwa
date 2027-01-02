# Pomodoro Focus Timer

A simple, installable Pomodoro timer. Focus for 25 minutes, take a 5-minute break, and every fourth session take a longer one. Add the tasks you are working on, and see how much you focused over the last 7 days. It works offline once opened.

**Live demo:** https://itsmefaijas.github.io/pomodoro-pwa/

## Features

- Focus, short break and long break with your own lengths
- Keeps correct time even when the tab sleeps (it uses the clock, not a counter)
- Start, pause, skip and reset; the time shows in the browser tab title
- Task list: pick a current task and count 🍅 sessions per task
- Soft chime and optional notifications when a timer ends
- Optional auto-start for the next timer
- 7-day focus chart and weekly total
- Presets: classic 25/5, quick 15/3, study 45/15, deep work 50/10 and 52/17
- Progress ring, +1 / −1 minute buttons and keyboard keys (Space, S, R, +, −, F for a distraction-free view)
- Daily goal with a progress bar and a streak of days you met it
- Estimate 🍅 per task, see how many sessions are left and when you would finish
- A short note after each session, and a list of today's sessions
- Background white noise, brown noise or soft rain made in the browser, with volume; optional ticking in the last minute
- 30-day focus per task, your best hour, and a 12-week heatmap
- Download sessions as CSV, and back up or restore all data as a file
- Installable app (PWA) with an offline service worker; all data stays on your device

## Run locally

Serve the folder (for example `npx serve`) so the service worker can register, or just open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
