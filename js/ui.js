import { UPGRADES, upgradeCost, ownedCount, isUpgradeActive } from './upgrades.js';
import { phaseInfo, ROUNDS_PER_CYCLE } from './timer.js';
import { productionPerSec } from './economy.js';
import { fertilizerGain, prestigeMultiplier, canPrestige } from './prestige.js';

let state = null;
let els = {};
const rows = {};

const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const CHEEKY_COMMENTS = [
  'The shop opens on breaks. Go study, come back rich.',
  'Yes, you should be studying. No, poking the tomato will not help.',
  'Fun fact: refreshing this page teaches you nothing.',
  'The tomatoes ripen on focus, not on clicks.',
  'Error 404: break not found. Suggested replacement: homework.',
  'Your focus left the chat. The timer noticed.',
  'Break time is for spending. This is not break time.',
  'The worms are unionised and they expect you to study.',
  'Impatience detected. The ring fills at its own pace.',
  'Somewhere a bee is pollinating. You could be doing something productive. Like studying.',
];

let lastCheeky = -1;
let nextCheekyAt = 0;

function showCheeky(now = Date.now()) {
  let pick = Math.floor(Math.random() * CHEEKY_COMMENTS.length);
  if (pick === lastCheeky) pick = (pick + 1) % CHEEKY_COMMENTS.length;
  lastCheeky = pick;
  els.tipLine.textContent = CHEEKY_COMMENTS[pick];
  nextCheekyAt = now + 30_000;
}

export function initUI(gameState) {
  state = gameState;
  els = {
    main: document.querySelector('main'),
    timerPanel: document.getElementById('timer-panel'),
    phaseLabel: document.getElementById('phase-label'),
    timerDisplay: document.getElementById('timer-display'),
    ringFill: document.getElementById('ring-fill'),
    ringWrap: document.getElementById('timer-ring-wrap'),
    tipLine: document.getElementById('tip-line'),
    startBtn: document.getElementById('start-btn'),
    resetBtn: document.getElementById('reset-btn'),
    autoToggle: document.getElementById('autostart-toggle'),
    stats: document.getElementById('stats'),
    shopPanel: document.getElementById('shop-panel'),
    shopNote: document.getElementById('shop-note'),
    upgrades: document.getElementById('upgrades'),
    prestigeBtn: document.getElementById('prestige-btn'),
    prestigeInfo: document.getElementById('prestige-info'),
  };
  buildShop();
  els.ringFill.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  els.startBtn.addEventListener('click', () => actions.start());
  els.resetBtn.addEventListener('click', () => {
    if (state.phase === 'work' && state.phaseRunning) showCheeky();
    actions.reset();
  });
  els.autoToggle.addEventListener('change', () => actions.setAuto(els.autoToggle.checked));
  els.prestigeBtn.addEventListener('click', () => actions.prestige());
  els.ringWrap.addEventListener('click', () => {
    // Poking the ring during study time earns a cheeky reminder.
    if (state.phase === 'work' && state.phaseRunning) showCheeky();
  });
}

// Callbacks wired by main.js; kept separate so ui.js never mutates state directly.
export const actions = {
  buy: () => {},
  toggle: () => {},
  start: () => {},
  reset: () => {},
  setAuto: () => {},
  prestige: () => {},
};

export function setActions(impl) {
  Object.assign(actions, impl);
}

function buildShop() {
  els.upgrades.innerHTML = '';
  for (const def of UPGRADES) {
    const row = document.createElement('div');
    row.className = 'upgrade';
    row.innerHTML = `
      <div class="upgrade-info">
        <span class="upgrade-name">${def.name}</span><span class="upgrade-owned"></span>
        <p class="upgrade-desc">${def.desc}</p>
      </div>
      <div class="upgrade-buy">
        <span class="upgrade-cost"></span>
        <button data-action="buy" data-id="${def.id}">Buy</button>
        <button data-action="toggle" data-id="${def.id}" disabled>On</button>
      </div>`;
    els.upgrades.appendChild(row);
    rows[def.id] = {
      owned: row.querySelector('.upgrade-owned'),
      cost: row.querySelector('.upgrade-cost'),
      buyBtn: row.querySelector('button[data-action="buy"]'),
      toggleBtn: row.querySelector('button[data-action="toggle"]'),
    };
  }
  els.upgrades.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, id } = btn.dataset;
    if (action === 'buy') actions.buy(id);
    else if (action === 'toggle') actions.toggle(id);
  });
}

export function render(now = Date.now()) {
  if (!els.timerDisplay) return;

  const info = phaseInfo(state, now);
  const onBreak = info.phase === 'break';
  const running = state.phaseRunning;

  els.timerPanel.classList.toggle('break-mode', onBreak && running);
  const roundTag = `round ${state.round}/${ROUNDS_PER_CYCLE}`;
  els.phaseLabel.textContent = running
    ? (onBreak
        ? (state.breakLong ? '☕ Long break — still producing' : '☕ Break — invest in your garden')
        : `🍅 Focus time — ${roundTag}`)
    : (onBreak
        ? (state.breakLong ? '☕ Long break ready — start when you are' : '☕ Break ready — start when you are')
        : `🍅 Focus ready — ${roundTag} — start when you are`);
  els.timerDisplay.textContent = fmtTime(info.remaining);
  const progress = Math.min(1, Math.max(0, info.elapsed / info.duration));
  els.ringFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));

  // Side-by-side timer + shop on wide screens, but only while the shop is open (breaks).
  els.main.classList.toggle('shop-open', onBreak);

  // During study time the tip line rotates cheeky reminders; outside work it clears.
  if (state.phase === 'work' && state.phaseRunning) {
    if (now >= nextCheekyAt) showCheeky(now);
  } else if (els.tipLine.textContent) {
    els.tipLine.textContent = '';
    nextCheekyAt = now + 5_000; // first comment shortly after starting focus
  }

  const startLabel = onBreak ? 'Start Break' : 'Start Focus';
  document.title = running ? `${fmtTime(info.remaining)} - Stumato` : `${startLabel} - Stumato`;
  els.startBtn.classList.toggle('hidden', running);
  if (!running) els.startBtn.textContent = startLabel;
  els.autoToggle.checked = state.autoStart;

  const rate = productionPerSec(state);
  els.stats.innerHTML = `
    <span class="stat-label">🌞 Sunlight</span><span class="stat-value">${fmtNum(state.resources)}</span>
    <span class="stat-label">Per second</span><span class="stat-value">${fmtNum(rate)}/s</span>
    <span class="stat-label">🪱 Fertilizer</span><span class="stat-value">${fmtNum(state.fertilizer)} (×${prestigeMultiplier(state).toFixed(2)})</span>
    <span class="stat-label">Prestiges</span><span class="stat-value">${state.prestigeCount}</span>`;

  const gain = fertilizerGain(state);
  els.prestigeInfo.textContent =
    `Compost your progress for +${fmtNum(gain)} fertilizer (each point = +2% production). ` +
    (onBreak && running ? '' : 'Available during an active break only.');
  els.prestigeBtn.disabled = !canPrestige(state);

  els.shopPanel.classList.toggle('hidden', !onBreak);
  els.shopNote.textContent = running
    ? 'Break time — buy and toggle upgrades. They produce during focus and long breaks.'
    : 'Start the break to shop.';

  for (const def of UPGRADES) {
    const row = rows[def.id];
    const count = ownedCount(state, def.id);
    const cost = upgradeCost(def, count);
    row.owned.textContent = count > 0 ? `×${count}` : '';
    row.cost.textContent = fmtNum(cost);
    row.buyBtn.disabled = !onBreak || !running || state.resources < cost;
    row.toggleBtn.disabled = !onBreak || !running || count === 0;
    row.toggleBtn.textContent = isUpgradeActive(state, def.id) ? 'On' : 'Off';
    row.toggleBtn.classList.toggle('toggle-on', count > 0 && isUpgradeActive(state, def.id));
  }
}

function fmtTime(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function fmtNum(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  if (n >= 100) return Math.floor(n).toString();
  if (Number.isInteger(n)) return n.toString();
  return n.toFixed(1);
}