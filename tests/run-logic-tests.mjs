import { WORK_MS, BREAK_MS, phaseInfo, syncPhases, startPhase } from '../js/timer.js';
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

// ---- phases must be actively started ----
let s = defaultState(T);
check('fresh state waits for start', s.phaseRunning === false && s.phase === 'work');
check('waiting produces nothing', productionPerSec(s) === 0);
tick(s, 60);
check('tick while waiting adds nothing', s.resources === 0);

startPhase(s, T);
check('startPhase begins work timer', s.phaseRunning === true);
check('work base rate now accrues', productionPerSec(s) === BASE_WORK_RATE);

s = defaultState(T);
s.phase = 'break';
s.phaseRunning = true;
s.phaseStartedAt = T;
check('no base rate during break', productionPerSec(s) === 0);

// ---- timer boundaries ----
let info = phaseInfo(defaultState(T), T);
check('unstarted work shows full 25:00', info.remaining === WORK_MS && info.running === false);

s = defaultState(T);
s.autoStart = true;
startPhase(s, T);
info = phaseInfo(s, T + WORK_MS - 1);
check('1ms before boundary still working', info.remaining === 1);

s = defaultState(T);
s.autoStart = true;
startPhase(s, T);
syncPhases(s, T + WORK_MS + 60 * 1000); // 26 min elapsed, auto on
check('auto: after 26 min phase is break', s.phase === 'break' && s.phaseRunning === true);
check('auto: break has ~4 min left', phaseInfo(s, T + WORK_MS + 60 * 1000).remaining === BREAK_MS - 60 * 1000);

s = defaultState(T);
s.autoStart = true;
startPhase(s, T);
syncPhases(s, T + WORK_MS + BREAK_MS + 30 * 1000);
check('auto: after full cycle back to work', s.phase === 'work' && s.phaseRunning === true);
check('auto: overflow carried into work timer', phaseInfo(s, T + WORK_MS + BREAK_MS + 30 * 1000).remaining === WORK_MS - 30 * 1000);

// auto-start off: stop at the boundary and wait
s = defaultState(T);
startPhase(s, T);
syncPhases(s, T + WORK_MS + 60 * 1000);
check('manual: stops at work boundary', s.phase === 'break' && s.phaseRunning === false);
check('manual: waiting break shows full duration', phaseInfo(s, T + WORK_MS + 60 * 1000).remaining === BREAK_MS);
check('manual: waiting break produces nothing', productionPerSec(s) === 0);

// ---- economy ----
s = defaultState(T);
startPhase(s, T);
const before = s.resources;
tick(s, 10);
check('work base rate accrues', Math.abs(s.resources - (before + BASE_WORK_RATE * 10)) < 1e-9);
check('lifetime earnings tracked', s.lifetimeEarned === s.earnedSincePrestige);

// ---- upgrades ----
const sprout = UPGRADES[0];
check('first sprout costs base cost', upgradeCost(sprout, 0) === sprout.baseCost);
check('cost grows with count', upgradeCost(sprout, 5) > upgradeCost(sprout, 4));

s = defaultState(T);
startPhase(s, T); // work running
check('buy rejected during work', buyUpgrade(s, sprout.id, T) === false && s.resources === 0);

s = defaultState(T);
s.phase = 'break';
s.phaseRunning = false;
check('buy rejected while break not started', buyUpgrade(s, sprout.id, T) === false);

s = defaultState(T);
startPhase(s, T);
s.phase = 'break';
s.phaseStartedAt = T;
s.resources = sprout.baseCost;
check('buy succeeds in active break', buyUpgrade(s, sprout.id, T) === true);
check('resources deducted', s.resources === 0);
check('sprout active after purchase', s.upgrades[sprout.id].active === true);
check('production reflects sprout', productionPerSec(s) > 0);
check('toggle flips active', toggleUpgrade(s, sprout.id) === true && s.upgrades[sprout.id].active === false);
check('inactive upgrade produces nothing', productionPerSec(s) === 0);

// ---- offline earnings, auto-start on ----
s = defaultState(T);
s.phase = 'break';
s.phaseRunning = true;
s.phaseStartedAt = T;
s.autoStart = true;
s.upgrades[sprout.id] = { count: 10, active: true };
s.lastSavedAt = T - 48 * 60 * 60 * 1000;
let away = applyOfflineEarnings(s, T);
check('auto: offline accrual capped at 24h', away.elapsedMs === OFFLINE_CAP_MS);
check('auto: offline gain positive', away.gain > 0);
check('auto: offline gain added to resources', s.resources === away.gain);

// ---- offline earnings, auto-start off ----
// saved with break 1 min in (4 min remaining), then 10 min pass -> only 4 min accrue
s = defaultState(T);
s.phase = 'break';
s.phaseRunning = true;
s.phaseStartedAt = T - 60 * 1000;
s.autoStart = false;
s.upgrades[sprout.id] = { count: 10, active: true };
s.lastSavedAt = T;
const rate = 10 * sprout.producesPerSec; // no work base rate, no fertilizer
const T_LATER = T + 10 * 60 * 1000;
away = applyOfflineEarnings(s, T_LATER);
check('manual: only remaining phase time accrues', Math.abs(away.gain - rate * 4 * 60) < 1e-6);
check('manual: game waits after boundary passes', s.phaseRunning === false);

// saved while already waiting -> nothing accrues
s = defaultState(T);
s.phaseRunning = false;
s.autoStart = false;
s.lastSavedAt = T - 60 * 60 * 1000;
away = applyOfflineEarnings(s, T);
check('manual: waiting at save time accrues nothing', away.gain === 0);

// ---- prestige ----
s = defaultState(T);
s.phase = 'break';
s.phaseRunning = true;
s.earnedSincePrestige = 4000;
check('fertilizer gain formula', fertilizerGain(s) === 2);
check('prestige allowed in active break', canPrestige(s) === true);
s.resources = 500;
s.upgrades[sprout.id] = { count: 3, active: true };
const gained = doPrestige(s);
check('prestige gained fertilizer', gained === 2 && s.fertilizer === 2);
check('prestige resets resources', s.resources === 0);
check('prestige resets upgrades', Object.keys(s.upgrades).length === 0);
check('multiplier applies', prestigeMultiplier(s) === 1.04);

s = defaultState(T);
s.phase = 'work';
s.phaseRunning = true;
s.earnedSincePrestige = 100000;
check('prestige blocked during work', canPrestige(s) === false && doPrestige(s) === 0);

s = defaultState(T);
s.phase = 'break';
s.phaseRunning = false;
s.earnedSincePrestige = 100000;
check('prestige blocked while break not started', canPrestige(s) === false && doPrestige(s) === 0);

console.log(failures === 0 ? '\nAll tests passed.' : `\n${failures} test(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);