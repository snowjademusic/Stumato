export const UPGRADES = [
  { id: 'sprout',         name: 'Sprout',          desc: '+0.1/s each. A humble beginning.',        baseCost: 15,     growth: 1.15, producesPerSec: 0.1 },
  { id: 'watering-can',   name: 'Watering Can',    desc: '+0.5/s each. Hydration is life.',         baseCost: 100,    growth: 1.18, producesPerSec: 0.5 },
  { id: 'greenhouse',     name: 'Greenhouse',      desc: '+2.5/s each. Grow in any weather.',       baseCost: 600,    growth: 1.20, producesPerSec: 2.5 },
  { id: 'bee-colony',     name: 'Bee Colony',      desc: '+10/s each. The pollinators approve.',    baseCost: 3000,   growth: 1.22, producesPerSec: 10 },
  { id: 'tomato-orchard', name: 'Tomato Orchard',  desc: '+45/s each. An honest orchard.',          baseCost: 15000,  growth: 1.25, producesPerSec: 45 },
  { id: 'moon-farm',      name: 'Moon Farm',       desc: '+220/s each. Gravity is optional.',       baseCost: 100000, growth: 1.28, producesPerSec: 220 },
];

export function upgradeCost(def, count) {
  return Math.ceil(def.baseCost * Math.pow(def.growth, count));
}

export function ownedCount(state, id) {
  return state.upgrades[id]?.count ?? 0;
}

export function isUpgradeActive(state, id) {
  return state.upgrades[id]?.active ?? false;
}

export function buyUpgrade(state, id, now = Date.now()) {
  if (state.phase !== 'break' || !state.phaseRunning) return false;
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return false;
  const cost = upgradeCost(def, ownedCount(state, id));
  if (state.resources < cost) return false;
  state.resources -= cost;
  const owned = state.upgrades[id] ?? { count: 0, active: false };
  owned.count += 1;
  owned.active = true;
  state.upgrades[id] = owned;
  return true;
}

export function toggleUpgrade(state, id) {
  if (state.phase !== 'break' || !state.phaseRunning) return false;
  const owned = state.upgrades[id];
  if (!owned || owned.count === 0) return false;
  owned.active = !owned.active;
  return true;
}