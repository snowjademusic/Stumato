export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;

export function phaseDurationMs(phase) {
  return phase === 'work' ? WORK_MS : BREAK_MS;
}

export function phaseInfo(state, now = Date.now()) {
  const duration = phaseDurationMs(state.phase);
  const elapsed = Math.max(0, now - state.phaseStartedAt);
  const remaining = Math.max(0, duration - elapsed);
  return {
    phase: state.phase,
    duration,
    elapsed: Math.min(elapsed, duration),
    remaining,
    finished: remaining <= 0,
  };
}

// Advance phaseStartedAt across any elapsed boundaries so the schedule stays
// wall-clock accurate even after the tab was asleep or closed.
export function syncPhases(state, now = Date.now()) {
  let guard = 0;
  while (now - state.phaseStartedAt >= phaseDurationMs(state.phase) && guard++ < 2000) {
    state.phaseStartedAt += phaseDurationMs(state.phase);
    state.phase = state.phase === 'work' ? 'break' : 'work';
  }
}