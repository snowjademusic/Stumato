export const UPGRADES = [
  { id: 'sprout',         name: 'Sprout',          desc: '+0.1/s each. A humble beginning.',            baseCost: 15,       growth: 1.15, producesPerSec: 0.1 },
  { id: 'watering-can',   name: 'Watering Can',    desc: '+0.5/s each. Hydration is life.',             baseCost: 100,      growth: 1.17, producesPerSec: 0.5 },
  { id: 'seed-tray',      name: 'Seed Tray',       desc: '+1.6/s each. Twelve seeds, one tray, zero excuses.', baseCost: 400, growth: 1.18, producesPerSec: 1.6 },
  { id: 'compost-bin',    name: 'Compost Bin',     desc: "+5/s each. Yesterday's fries are tomorrow's fertilizer.", baseCost: 1500, growth: 1.19, producesPerSec: 5 },
  { id: 'greenhouse',     name: 'Greenhouse',      desc: '+15/s each. Grow in any weather, study in any mood.', baseCost: 5000, growth: 1.20, producesPerSec: 15 },
  { id: 'bee-colony',     name: 'Bee Colony',      desc: '+45/s each. The pollinators approve.',        baseCost: 18000,    growth: 1.21, producesPerSec: 45 },
  { id: 'worm-farm',      name: 'Worm Farm',       desc: '+120/s each. They work harder than you did this morning.', baseCost: 60000, growth: 1.22, producesPerSec: 120 },
  { id: 'solar-trellis',  name: 'Solar Trellis',   desc: '+320/s each. Grown on renewable sunshine.',   baseCost: 200000,   growth: 1.24, producesPerSec: 320 },
  { id: 'tomato-orchard', name: 'Tomato Orchard',  desc: '+900/s each. An honest orchard.',             baseCost: 700000,   growth: 1.25, producesPerSec: 900 },
  { id: 'moon-farm',      name: 'Moon Farm',       desc: '+2600/s each. Gravity is optional. So are excuses.', baseCost: 2500000, growth: 1.27, producesPerSec: 2600 },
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