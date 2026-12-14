import { UPGRADES } from './upgrades.js';
import { prestigeMultiplier } from './prestige.js';

export const BASE_WORK_RATE = 0.2;  // resources/sec while focusing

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

