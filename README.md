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
- Installable app (PWA) with an offline service worker; all data stays on your device

## Run locally

Serve the folder (for example `npx serve`) so the service worker can register, or just open `index.html`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
