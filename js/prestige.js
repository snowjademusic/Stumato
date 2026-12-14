// One place to tune the prestige economy.
export function prestigeMultiplier(state) {
  return 1 + state.fertilizer * 0.02;
}

export function fertilizerGain(state) {
  return Math.floor(Math.sqrt(state.earnedSincePrestige / 1000));
}

export function canPrestige(state) {
  return state.phase === 'break' && state.phaseRunning && fertilizerGain(state) >= 1;
}

// Reset resources + upgrades for a permanent production multiplier.
// Returns the fertilizer gained (0 if the prestige was not allowed).
export function doPrestige(state) {
  if (!canPrestige(state)) return 0;
  const gain = fertilizerGain(state);
  state.fertilizer += gain;
  state.prestigeCount += 1;
  state.resources = 0;
  state.earnedSincePrestige = 0;
  state.upgrades = {};
  return gain;
}