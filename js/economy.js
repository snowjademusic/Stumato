import { UPGRADES } from './upgrades.js';
import { prestigeMultiplier } from './prestige.js';
import { phaseDurationMs, syncPhases } from './timer.js';

export const BASE_WORK_RATE = 0.2;                  // resources/sec while focusing
export const OFFLINE_CAP_MS = 24 * 60 * 60 * 1000;  // max offline accrual: 24h

// Work always earns; the long break earns too (it's a reward). Short breaks
// and waits earn nothing.
export function isEarningPhase(state) {
  return state.phase === 'work' || (state.phase === 'break' && state.breakLong);
}

export function productionPerSec(state) {
  if (!state.phaseRunning || !isEarningPhase(state)) return 0;
  let rate = 0;
  if (state.phase === 'work') rate += BASE_WORK_RATE;
  for (const def of UPGRADES) {
    const owned = state.upgrades[def.id];
    if (owned && owned.active) rate += def.producesPerSec * owned.count;
  }
  return rate * prestigeMultiplier(state);
}

export function tick(state, dtSec) {
  const gain = productionPerSec(state) * dtSec;
  if (gain > 0) {
    state.resources += gain;
    state.earnedSincePrestige += gain;
    state.lifetimeEarned += gain;
  }
  return gain;
}

// Grant resources for time spent away (capped at OFFLINE_CAP_MS).
// Only work-phase seconds count toward production.
// Auto-start on: phases chain, so work time accrues throughout the away period.
// Auto-start off: only the still-running phase accrues — once it would have
// ended, the game waits and nothing more is produced.
export function applyOfflineEarnings(state, now = Date.now()) {
  const elapsedMs = Math.min(Math.max(0, now - state.lastSavedAt), OFFLINE_CAP_MS);
  if (elapsedMs <= 0) return { elapsedMs: 0, gain: 0 };

  if (state.autoStart) {
    syncPhases(state, now);
    const gain = productionPerSec(state) * (elapsedMs / 1000);
    if (gain > 0) {
      state.resources += gain;
      state.earnedSincePrestige += gain;
      state.lifetimeEarned += gain;
    }
    return { elapsedMs, gain };
  }

  if (!state.phaseRunning) return { elapsedMs, gain: 0 };

  const remainingMs = Math.max(0, phaseDurationMs(state.phase, state.breakLong) - (state.lastSavedAt - state.phaseStartedAt));
  const productiveMs = Math.min(remainingMs, elapsedMs);
  const gain = productionPerSec(state) * (productiveMs / 1000);
  if (gain > 0) {
    state.resources += gain;
    state.earnedSincePrestige += gain;
    state.lifetimeEarned += gain;
  }
  syncPhases(state, now); // flips to the next phase and stops it if the boundary passed
  return { elapsedMs, gain };
}