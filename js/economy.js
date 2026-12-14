import { UPGRADES } from './upgrades.js';
import { prestigeMultiplier } from './prestige.js';
import { syncPhases } from './timer.js';

export const BASE_WORK_RATE = 0.2;                  // resources/sec while focusing
export const OFFLINE_CAP_MS = 24 * 60 * 60 * 1000;  // max offline accrual: 24h

export function productionPerSec(state) {
  let rate = 0;
  for (const def of UPGRADES) {
    const owned = state.upgrades[def.id];
    if (owned && owned.active) rate += def.producesPerSec * owned.count;
  }
  if (state.phase === 'work') rate += BASE_WORK_RATE;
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

// Grant resources for time spent away (capped). Call after syncPhases.
export function applyOfflineEarnings(state, now = Date.now()) {
  const elapsedMs = Math.min(Math.max(0, now - state.lastSavedAt), OFFLINE_CAP_MS);
  if (elapsedMs <= 0) return { elapsedMs: 0, gain: 0 };
  syncPhases(state, now);
  const gain = productionPerSec(state) * (elapsedMs / 1000);
  if (gain > 0) {
    state.resources += gain;
    state.earnedSincePrestige += gain;
    state.lifetimeEarned += gain;
  }
  return { elapsedMs, gain };
}