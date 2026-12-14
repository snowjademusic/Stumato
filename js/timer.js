export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;

export function phaseDurationMs(phase) {
  return phase === 'work' ? WORK_MS : BREAK_MS;
}

export function phaseInfo(state, now = Date.now()) {
  const duration = phaseDurationMs(state.phase);
  if (!state.phaseRunning) {
    return { phase: state.phase, duration, elapsed: 0, remaining: duration, running: false, finished: false };
  }
  const elapsed = Math.max(0, now - state.phaseStartedAt);
  const remaining = Math.max(0, duration - elapsed);
  return {
    phase: state.phase,
    duration,
    elapsed: Math.min(elapsed, duration),
    remaining,
    running: true,
    finished: remaining <= 0,
  };
}

// Advance across elapsed phase boundaries so the schedule stays wall-clock
// accurate. With autoStart on, phases chain automatically; with it off, the
// first boundary stops the timer and waits for the player to start the next.
export function syncPhases(state, now = Date.now()) {
  let guard = 0;
  while (state.phaseRunning && now - state.phaseStartedAt >= phaseDurationMs(state.phase) && guard++ < 2000) {
    state.phaseStartedAt += phaseDurationMs(state.phase);
    state.phase = state.phase === 'work' ? 'break' : 'work';
    if (!state.autoStart) state.phaseRunning = false;
  }
}

export function startPhase(state, now = Date.now()) {
  state.phaseRunning = true;
  state.phaseStartedAt = now;
}