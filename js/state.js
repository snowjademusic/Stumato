export const SAVE_KEY = 'stumato_save_v1';
export const SAVE_VERSION = 3;

export function defaultState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSavedAt: now,
    phase: 'work',              // 'work' | 'break'
    phaseStartedAt: now,
    phaseRunning: false,        // phases must be actively started unless autoStart is on
    autoStart: false,
    round: 1,                   // current study round within the 4-round cycle
    breakLong: false,           // current break is the 15-minute reward break
    resources: 0,
    earnedSincePrestige: 0,
    lifetimeEarned: 0,
    fertilizer: 0,
    prestigeCount: 0,
    upgrades: {},               // id -> { count, active }
  };
}

export function loadState(now = Date.now()) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: defaultState(now), fresh: true };
    return { state: migrate(JSON.parse(raw), now), fresh: false };
  } catch {
    return { state: defaultState(now), fresh: true };
  }
}

function migrate(data, now) {
  const base = defaultState(now);
  // v1 saves had no pause concept — every saved phase was running.
  const merged = { ...base, ...data };
  if (data.phaseRunning === undefined) merged.phaseRunning = true;
  merged.upgrades = { ...data.upgrades };
  return merged;
}

export function saveState(state, now = Date.now()) {
  state.lastSavedAt = now;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable — game keeps running unsaved this session
  }
}

export function wipeSave() {
  localStorage.removeItem(SAVE_KEY);
}