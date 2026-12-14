const TICK_MS = 200;       // game logic frequency
const AUTOSAVE_MS = 5000;

export function startGameLoop({ onFrame, onSave }) {
  let last = Date.now();

  const interval = setInterval(() => {
    const now = Date.now();
    const dtSec = Math.max(0, (now - last) / 1000);
    last = now;
    onFrame(now, dtSec);
  }, TICK_MS);

  const autosave = setInterval(onSave, AUTOSAVE_MS);

  // Persist immediately when the tab is hidden or closed.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onSave();
  });
  window.addEventListener('beforeunload', onSave);

  return () => {
    clearInterval(interval);
    clearInterval(autosave);
  };
}