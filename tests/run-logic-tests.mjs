import { WORK_MS, BREAK_MS, phaseInfo, syncPhases } from '../js/timer.js';
import { defaultState } from '../js/state.js';
import { tick, productionPerSec, applyOfflineEarnings, OFFLINE_CAP_MS, BASE_WORK_RATE } from '../js/economy.js';
import { UPGRADES, upgradeCost, buyUpgrade, toggleUpgrade } from '../js/upgrades.js';
import { prestigeMultiplier, fertilizerGain, canPrestige, doPrestige } from '../js/prestige.js';

let failures = 0;
function check(name, cond) {
  if (!cond) { failures++; console.log(`FAIL  ${name}`); }
  else console.log(`pass  ${name}`);
}

const T = 1_000_000;

check('work is 25 minutes', WORK_MS === 25 * 60 * 1000);
check('break is 5 minutes', BREAK_MS === 5 * 60 * 1000);

let s = defaultState(T);
let info = phaseInfo(s, T);
check('fresh work phase has 25:00 remaining', info.remaining === WORK_MS && info.phase === 'work');
info = phaseInfo(s, T + WORK_MS - 1);
check('1ms before boundary still working', info.remaining === 1);

s = defaultState(T);
syncPhases(s, T + WORK_MS + 60 * 1000);
check('after 26 min phase is break', s.phase === 'break');
check('break has ~4 min left', phaseInfo(s, T + WORK_MS + 60 * 1000).remaining === BREAK_MS - 60 * 1000);

s = defaultState(T);
syncPhases(s, T + WORK_MS + BREAK_MS + 30 * 1000);
check('after full cycle back to work', s.phase === 'work');
check('overflow carried into work timer', phaseInfo(s, T + WORK_MS + BREAK_MS + 30 * 1000).remaining === WORK_MS - 30 * 1000);

s = defaultState(T);
const before = s.resources;
tick(s, 10);
check('work base rate accrues', Math.abs(s.resources - (before + BASE_WORK_RATE * 10)) < 1e-9);
check('lifetime earnings tracked', s.lifetimeEarned === s.earnedSincePrestige);

s = defaultState(T);
s.phase = 'break';
s.phaseStartedAt = T;
check('no base rate during break', productionPerSec(s) === 0);

const sprout = UPGRADES[0];
check('first sprout costs base cost', upgradeCost(sprout, 0) === sprout.baseCost);
check('cost grows with count', upgradeCost(sprout, 5) > upgradeCost(sprout, 4));

s = defaultState(T);
check('buy rejected during work', buyUpgrade(s, sprout.id, T) === false && s.resources === 0);

s = defaultState(T);
s.phase = 'break';
s.resources = sprout.baseCost;
check('buy succeeds when affordable in break', buyUpgrade(s, sprout.id, T) === true);
check('resources deducted', s.resources === 0);
check('sprout active after purchase', s.upgrades[sprout.id].active === true);
check('production reflects sprout', productionPerSec(s) > 0);
check('toggle flips active', toggleUpgrade(s, sprout.id) === true && s.upgrades[sprout.id].active === false);
check('inactive upgrade produces nothing', productionPerSec(s) === 0);

s = defaultState(T);
s.phase = 'break';
s.phaseStartedAt = T;
s.upgrades[sprout.id] = { count: 10, active: true };
s.lastSavedAt = T - 48 * 60 * 60 * 1000;
const away = applyOfflineEarnings(s, T);
check('offline accrual capped at 24h', away.elapsedMs === OFFLINE_CAP_MS);
check('offline gain positive', away.gain > 0);
check('offline gain added to resources', s.resources === away.gain);

s = defaultState(T);
s.phase = 'break';
s.earnedSincePrestige = 4000;
check('fertilizer gain formula', fertilizerGain(s) === 2);
check('prestige allowed in break', canPrestige(s) === true);
s.resources = 500;
s.upgrades[sprout.id] = { count: 3, active: true };
const gained = doPrestige(s);
check('prestige gained fertilizer', gained === 2 && s.fertilizer === 2);
check('prestige resets resources', s.resources === 0);
check('prestige resets upgrades', Object.keys(s.upgrades).length === 0);
check('multiplier applies', prestigeMultiplier(s) === 1.04);

s = defaultState(T);
s.phase = 'work';
s.earnedSincePrestige = 100000;
check('prestige blocked during work', canPrestige(s) === false && doPrestige(s) === 0);

console.log(failures === 0 ? '\nAll tests passed.' : `\n${failures} test(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);