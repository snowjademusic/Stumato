# Stumato

A pomodoro timer idle game.

## How it works

- **Work phase (25 minutes):** Press **Start Focus**, then focus. You earn a small base trickle of 🌞 Sunlight while the timer runs.
- **Break phase (5 minutes):** When work ends, the timer waits for you to press **Start Break** (unless *Auto-start* is toggled on). The shop is only visible during breaks — spend Sunlight to buy and toggle upgrades. Activated upgrades produce automatically while any phase runs.
- **Auto-start:** Toggle it on to chain phases automatically (work → break → work…). Off by default; the timer always waits for you to start each phase.
- **Prestige:** During an active break you can **Compost** — reset resources and upgrades in exchange for 🪱 Fertilizer. Each Fertilizer point grants a permanent +2% production multiplier.
- **Away time:** With auto-start on, your garden keeps producing while you're gone (capped at 24 hours). With auto-start off, production stops when the running phase ends.

The loop: focus to earn, break to invest, repeat.

## Run locally

The game uses ES modules, so it needs to be served over HTTP (opening `index.html` directly from disk won't work):

```
python -m http.server 8000
```

Then open http://localhost:8000.

Logic tests live at `tests/timer.test.html` (serve the same way).

## Save system

Progress is saved to your browser's `localStorage` automatically (every 5 seconds, on purchases, and when the tab is hidden or closed). Reopening the site restores your timer position, resources, upgrades, and prestige — plus a summary of what your garden produced while you were away.

## Deploy to GitHub Pages

1. Push this folder's contents to a GitHub repo (`main` branch).
2. Repo → **Settings** → **Pages** → *Deploy from a branch* → `/ (root)`.
3. The game is live at `https://<your-user>.github.io/<repo>/`.

No build step, no dependencies — the folder is deployable as-is.

## Architecture

Plain HTML/CSS/JS (ES modules), no framework, no build step:

| File | Responsibility |
|---|---|
| `js/state.js` | Game state shape, localStorage save/load with versioning |
| `js/timer.js` | Wall-clock work/break phase machine (drift-free) |
| `js/economy.js` | Production rates, ticking, offline accrual |
| `js/upgrades.js` | Upgrade data definitions + buy/toggle rules |
| `js/prestige.js` | Compost formula and prestige execution |
| `js/ui.js` | DOM rendering (reads state, never mutates it) |
| `js/loop.js` | Game loop, autosave, tab-visibility persistence |
| `js/main.js` | Wiring: load save, offline earnings, start loop |