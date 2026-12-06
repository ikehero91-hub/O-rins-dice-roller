// Rejection sampling gives every face the same chance. A simple remainder alone
// would slightly favor some faces when 2^32 isn't divisible by the die size.
function rollDie(sides) {
  if (!Number.isInteger(sides) || sides < 2 || sides > 100) {
    throw new RangeError('Choose a die size from 2 to 100.');
  }
  if (globalThis.crypto?.getRandomValues) {
    const range = 2 ** 32;
    const limit = range - (range % sides);
    const buffer = new Uint32Array(1);
    do {
      globalThis.crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return (buffer[0] % sides) + 1;
  }
  // Compatibility fallback only; modern browsers use secure randomness above.
  return Math.floor(Math.random() * sides) + 1;
}

const history = []; // This session only. Refreshing starts a new adventure.
const panel = document.querySelector('.result-panel');
const result = document.querySelector('#result');
const message = document.querySelector('#message');
const historyList = document.querySelector('#history');
let rollCount = 0;

function showRoll(sides, value) {
  rollCount += 1;
  const critical = sides === 20 && value === 20;
  const fumble = sides === 20 && value === 1;
  const text = critical ? '✦ Natural 20! A legend is born! ✦'
    : fumble ? 'Natural 1! You trip over your own heroic entrance.'
    : 'Fate has spoken. Your move, adventurer.';

  result.textContent = value;
  document.querySelector('#roll-label').textContent = `You rolled a d${sides}`;
  message.textContent = text;
  panel.classList.toggle('critical', critical);
  panel.classList.toggle('fumble', fumble);
  panel.classList.remove('celebrate');
  if (critical) {
    void panel.offsetWidth; // Restart the celebration for consecutive natural 20s.
    panel.classList.add('celebrate');
  }
  document.querySelector('#announcement').textContent = `Roll ${rollCount}: d${sides}, ${value}. ${text}`;
  history.unshift({ sides, value, critical, fumble });
  history.splice(5);
  historyList.replaceChildren(...history.map((roll) => {
    const item = document.createElement('li');
    const die = document.createElement('span');
    die.className = 'history-die';
    die.textContent = `d${roll.sides}${roll.critical ? ' · Natural 20!' : roll.fumble ? ' · Natural 1!' : ''}`;
    const number = document.createElement('span');
    number.className = 'history-value';
    number.textContent = roll.value;
    item.append(die, number);
    return item;
  }));
}

document.querySelectorAll('[data-sides]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-sides]').forEach((die) => die.classList.remove('selected'));
    button.classList.add('selected');
    const sides = Number(button.dataset.sides);
    showRoll(sides, rollDie(sides));
  });
});

// Service workers require HTTPS (or localhost for development).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      // Ready means an active worker exists and its install-time cache succeeded.
      document.querySelector('#offline-status').textContent = 'Ready for offline adventures.';
    } catch (error) {
      document.querySelector('#offline-status').textContent = 'Offline setup unavailable. You can still roll here.';
      console.warn('Offline setup failed:', error);
    }
  });
}
