import { loadState, saveState } from './state.js';
import { syncPhases, startPhase, resetTimer, freezeWhileClosed } from './timer.js';
import { tick } from './economy.js';
import { buyUpgrade, toggleUpgrade } from './upgrades.js';
import { doPrestige } from './prestige.js';
import { startGameLoop } from './loop.js';
import { initUI, setActions, render } from './ui.js';

const { state, fresh } = loadState();
if (!fresh) {
  // The game only progresses while the page is open: resume the paused clock.
  freezeWhileClosed(state);
}
syncPhases(state);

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