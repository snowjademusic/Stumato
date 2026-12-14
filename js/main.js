import { loadState, saveState } from './state.js';
import { syncPhases, startPhase, resetTimer } from './timer.js';
import { tick, applyOfflineEarnings } from './economy.js';
import { buyUpgrade, toggleUpgrade } from './upgrades.js';
import { doPrestige } from './prestige.js';
import { startGameLoop } from './loop.js';
import { initUI, setActions, render, showAwayBanner } from './ui.js';

const { state, fresh } = loadState();
syncPhases(state);

let away = null;
if (!fresh) {
  away = applyOfflineEarnings(state);
}

initUI(state);
setActions({
  buy: (id) => { if (buyUpgrade(state, id)) saveAndRender(); },
  toggle: (id) => { if (toggleUpgrade(state, id)) saveAndRender(); },
  start: () => { startPhase(state); saveAndRender(); },
  reset: () => { resetTimer(state); saveAndRender(); },
  setAuto: (on) => { state.autoStart = on; saveAndRender(); },
  prestige: () => { if (doPrestige(state) > 0) saveAndRender(); },
});

function saveAndRender() {
  saveState(state);
  render();
}

if (away) showAwayBanner(away);

startGameLoop({
  onFrame: (now, dtSec) => {
    syncPhases(state, now);
    tick(state, dtSec);
    render(now);
  },
  onSave: () => saveState(state),
});

saveState(state);
render();