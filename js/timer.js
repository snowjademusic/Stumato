export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;
export const LONG_BREAK_MS = 15 * 60 * 1000;
export const ROUNDS_PER_CYCLE = 4;

export function phaseDurationMs(phase, breakLong = false) {
  if (phase === 'work') return WORK_MS;
  return breakLong ? LONG_BREAK_MS : BREAK_MS;
}

export function phaseInfo(state, now = Date.now()) {
  const duration = phaseDurationMs(state.phase, state.breakLong);
  if (!state.phaseRunning) {
    return { phase: state.phase, duration, elapsed: 0, remaining: duration, running: false, finished: false, breakLong: state.breakLong };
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
    breakLong: state.breakLong,
  };
}

// Advance across elapsed phase boundaries so the schedule stays wall-clock
// accurate. With autoStart on, phases chain automatically; with it off, the
// first boundary stops the timer and waits for the player to start the next.
export function syncPhases(state, now = Date.now()) {
  let guard = 0;
  while (state.phaseRunning && now - state.phaseStartedAt >= phaseDurationMs(state.phase, state.breakLong) && guard++ < 2000) {
    state.phaseStartedAt += phaseDurationMs(state.phase, state.breakLong);
    if (state.phase === 'work') {
      if (state.round >= ROUNDS_PER_CYCLE) {
        state.breakLong = true; // 4th round done — reward with a long break
      } else {
        state.round += 1;
        state.breakLong = false;
      }
      state.phase = 'break';
    } else {
      // Short breaks keep the incremented round; only a long break (full
      // 4-round cycle) restarts the count.
      if (state.breakLong) state.round = 1;
      state.breakLong = false;
      state.phase = 'work';
    }
    if (!state.autoStart) state.phaseRunning = false;
  }
}

export function startPhase(state, now = Date.now()) {
  state.phaseRunning = true;
  state.phaseStartedAt = now;
}

// The game only progresses while the page is open. Shift the phase clock
// forward by the time spent closed so the timer resumes where it paused —
// no production accrues for closed time.
export function freezeWhileClosed(state, now = Date.now()) {
  const awayMs = Math.max(0, now - state.lastSavedAt);
  if (awayMs > 0) state.phaseStartedAt += awayMs;
}

// Abandon whatever phase is running and jump back to a fresh round-1 study session.
export function resetTimer(state, now = Date.now()) {
  state.phase = 'work';
  state.breakLong = false;
  state.round = 1;
  state.phaseRunning = true;
  state.phaseStartedAt = now;
}