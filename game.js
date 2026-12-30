const el = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas');
const dialog = document.querySelector('dialog');
const scene = new Scenery(canvas);
let animationFrame;
let mode = 'menu',
  ride,
  last,
  gesture,
  area,
  banner;
let sound,
  muted = load('muted') === 'yes';
let best = Number(load('best')) || 0;
el('best').textContent = best;

function load(key) {
  try {
    return localStorage.getItem('ride.' + key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem('ride.' + key, value);
  } catch {
    /* Private browsing */
  }
}

function play(notes, duration = 0.085, wave = 'square') {
  if (muted || !window.AudioContext) return;
  sound ??= new AudioContext();
  if (sound.state === 'suspended') sound.resume();
  notes.forEach((hz, i) => {
    const osc = sound.createOscillator(),
      gain = sound.createGain();
    const t = sound.currentTime + i * duration;
    osc.frequency.value = hz;
    osc.type = wave;
    gain.gain.setValueAtTime(0.042, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration * 1.8);
    osc.connect(gain).connect(sound.destination);
    osc.start(t);
    osc.stop(t + duration * 2);
  });
}

function updateSound() {
  el('audio').classList.toggle('muted', muted);
  el('audio').ariaLabel = muted ? 'Enable sound' : 'Mute sound';
}
updateSound();
el('audio').onclick = () => {
  muted = !muted;
  save('muted', muted ? 'yes' : 'no');
  updateSound();
  play([660, 880]);
};
el('full').hidden = !document.fullscreenEnabled;
el('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    el('full').hidden = true;
  }
};

let savedShop;
try {
  savedShop = JSON.parse(load('shop'));
} catch {
  // Ignore unreadable save data.
}
const shop = new Shop(savedShop);
const icons = {
  hop: '<path fill="#50ecbd" d="M1 4h12v2h3v2h2v8h-4v-3H9v-2H5V9h7V8H3V6H1z"/><path fill="#effffa" d="M1 4h12v2H1zm4 5h6v1H5z"/>',
  magnet:
    '<path fill="#ff495d" d="M2 3h5v9h1v1h4v-1h1V3h5v11h-2v2h-2v2H6v-2H4v-2H2z"/><path fill="#c6edff" d="M2 2h5v4H2zm11 0h5v4h-5z"/>',
  shield:
    '<path fill="#75f3ff" d="M2 4h4V3h3V1h2v2h3v1h4v8h-2v3h-3v2h-2v2H9v-2H7v-2H4v-3H2z"/><path fill="#427ce4" d="M10 5h2v1h4v5h-2v2h-2v2h-2z"/>',
  double:
    '<path fill="#f5892a" d="M1 9h11v9H1zM8 3h11v9H8z"/><path fill="#ffdc3d" d="M1 8h11v8H1zM8 2h11v8H8z"/><path fill="#fffda9" d="M2 8h7v2H2zm7-6h8v2H9z"/><path fill="#e77912" d="M6 11h2v4H6zm7-6h2v4h-2z"/>',
};

function updateWallet() {
  el('wallet').textContent = shop.balance;
  el('shopAfter').querySelector('span').textContent = shop.balance;
  el('balance').textContent = shop.balance + ' coins';
}

function saveShop() {
  save('shop', JSON.stringify(shop));
  updateWallet();
}

function prices() {
  for (const item of Shop.items) {
    const button = el('buy-' + item.id);
    const owned = shop.owned[item.id];
    const label = item.temporary ? 'Ready' : 'Owned';
    button.disabled = owned || shop.balance < item.price;
    button.classList.toggle('owned', owned);
    button.innerHTML = owned ? label : '<i class="coin"></i>' + item.price;
    button.ariaLabel = owned ? item.name + ' ' + label : 'Buy ' + item.name + ' for ' + item.price + ' coins';
  }
}

for (const item of Shop.items) {
  const row = document.createElement('div');
  row.className = 'item';
  row.innerHTML = `
    <svg viewBox="0 0 20 20" aria-hidden="true">${icons[item.id]}</svg>
    <div><strong>${item.name}</strong><small>${item.detail}</small></div>
    <button id="buy-${item.id}"></button>`;
  row.querySelector('button').onclick = () => {
    if (!shop.buy(item.id)) return;
    saveShop();
    prices();
    play([523, 784, 1046, 1318], 0.065);
    el('notice').textContent = item.name + (item.temporary ? ' ready for your next ride!' : ' unlocked!');
  };
  el(item.temporary ? 'temporary' : 'permanent').append(row);
}
updateWallet();

el('openShop').onclick = el('shopAfter').onclick = () => {
  prices();
  el('notice').textContent = Shop.items.every((item) => shop.balance < item.price) ? 'Collect coins on the road to buy upgrades.' : '';
  show('shop');
};

function showBoosts() {
  const effects = [];
  if (ride.shield) effects.push('Shield');
  if (ride.shieldFlash > 0) effects.push('Shield used!');
  if (ride.multiplier > 1) effects.push('2× coins');
  el('boosts').hidden = !effects.length;
  el('boosts').textContent = effects.join('  ·  ');
}

function menu() {
  mode = 'menu';
  dialog.close();
  el('menu').hidden = false;
  el('boosts').hidden = true;
  el('turn').hidden = el('pause').hidden = el('stats').hidden = el('region').hidden = true;
}

function start() {
  dialog.close();
  gesture = null;
  if (mode !== 'pause') {
    padDirection = 0;
    padChoosing = false;
    ride = new Ride(Math.random, shop.equip());
    saveShop();
    showBoosts();
    el('earned').textContent = 0;
    area = -1;
    play([392, 523, 659, 784]);
  }
  mode = 'ride';
  el('menu').hidden = true;
  el('pause').hidden = el('stats').hidden = false;
  last = performance.now();
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(frame);
}

function show(next) {
  mode = next;
  el('store').hidden = mode !== 'shop';
  el('shopAfter').hidden = mode !== 'over';
  el('instructions').hidden = mode !== 'help';
  el('results').hidden = mode !== 'over';
  el('heading').textContent = {
    shop: 'Upgrade shop',
    help: 'How to play',
    pause: 'Paused',
    over: 'Ride over',
  }[mode];
  el('confirm').textContent = { shop: 'Start ride', help: 'Start ride', pause: 'Resume', over: 'Ride again' }[
    mode
  ];
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function finish() {
  const record = ride.score > best;
  best = Math.max(ride.score, best);
  save('best', best);
  el('best').textContent = best;
  play([233, 165, 110, 73], 0.13, 'sawtooth');
  el('turn').hidden = true;
  const tip =
    {
      van: 'Switch lanes to avoid vans.',
      missed: 'Missed turn! Steer when the sign appears, before the line.',
      wrong: 'Wrong turn! Follow the arrow before the line.',
    }[ride.crash] || 'Hop over cones and barriers.';
  el('results').innerHTML = `
    <p>${record ? 'New best!' : 'Score'} <strong>${ride.score}</strong></p>
    <p>${Math.floor(ride.distance)} m &nbsp; · &nbsp; +${ride.earnings} coins &nbsp; · &nbsp; Best ${best}</p>
    <p>${tip}</p>`;
  show('over');
}

function steer(dir) {
  if (mode !== 'ride') return;
  ride.steer(dir);
  if (ride.choosing) play(ride.direction && dir !== ride.direction ? [147, 110] : [659, 988]);
}
el('left').onclick = () => steer(-1);
el('right').onclick = () => steer(1);

function turnSigns() {
  const panel = el('turn');
  if (!ride.choosing) {
    panel.hidden = true;
    return;
  }
  if (panel.hidden) {
    panel.hidden = false;
    play([523, 784, 523], 0.1);
    for (const dir of [-1, 1]) {
      const button = el(dir === -1 ? 'left' : 'right');
      button.hidden = ride.direction === -dir;
      button.querySelector('b').textContent = ride.direction
        ? dir === -1
          ? 'Turn left'
          : 'Turn right'
        : scene.region(ride.destination(dir));
    }
  }
  el('left').classList.toggle('chosen', ride.choice === -1);
  el('right').classList.toggle('chosen', ride.choice === 1);
  el('timer').firstElementChild.style.transform =
    'scaleX(' + Math.max(0, ride.toTurn / ride.warningDistance) + ')';
}

let padDirection = 0, padJump = false, padChoosing = false;
function readPad() {
  let pad;
  try {
    pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
  } catch {
    // Embedded browsers can block gamepad access.
    return;
  }
  const pressed = (i) => Boolean(pad?.buttons[i]?.pressed);
  const x = pad?.axes[0] ?? 0;
  // Hysteresis prevents stick jitter from changing two lanes.
  const threshold = padDirection && Math.sign(x) === padDirection ? 0.35 : 0.6;
  const dir = pressed(14) ? -1 : pressed(15) ? 1 : Math.abs(x) > threshold ? Math.sign(x) : 0;
  if (dir && (dir !== padDirection || (ride.choosing && !padChoosing))) steer(dir);
  if (pressed(0) && !padJump) hop();
  padJump = pressed(0);
  padDirection = dir;
  padChoosing = ride.choosing;
}

function frame(now) {
  if (mode !== 'ride') return;
  readPad();
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const before = ride.earnings;
  const shield = ride.shield;
  const flashing = ride.shieldFlash > 0;
  while (dt > 0) {
    const step = Math.min(dt, 1 / 120);
    ride.update(step);
    dt -= step;
  }
  if (ride.earnings !== before) {
    shop.balance += ride.earnings - before;
    saveShop();
    el('earned').textContent = ride.earnings;
    play([880, 1320], 0.055, 'sine');
  }
  if (shield && !ride.shield) play([784, 523, 330], 0.08, 'triangle');
  if (flashing !== ride.shieldFlash > 0) showBoosts();
  turnSigns();
  const current = ride.area;
  if (area !== current) {
    area = current;
    banner = ride.distance + ride.speed * 1.65;
    el('region').textContent = scene.region(area);
    if (area > 0) play([523, 659, 784, 1046]);
  }
  el('region').hidden = ride.distance >= banner;
  el('score').textContent = ride.score;
  el('speed').textContent = Math.round(ride.speed * 3.6);
  scene.draw(ride, area);
  if (ride.crash) finish();
  else animationFrame = requestAnimationFrame(frame);
}

el('help').onclick = () => show('help');
el('start').onclick = el('confirm').onclick = start;
el('home').onclick = menu;
el('pause').onclick = () => show('pause');
dialog.oncancel = (e) => {
  e.preventDefault();
  if (mode === 'pause') start();
  else menu();
};
window.addEventListener('blur', () => {
  if (mode === 'ride') show('pause');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'ride') show('pause');
});
window.addEventListener('resize', () => {
  if (ride) scene.draw(ride, area);
});

function hop() {
  if (ride.jump()) play([330, 493, 659], 0.055, 'triangle');
}
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key.toLowerCase();
  if (mode !== 'ride') {
    if (mode === 'shop' || (key === ' ' && ['openShop', 'shopAfter'].includes(document.activeElement.id)))
      return;
    if (key === 'p' && mode === 'pause') start();
    else if (key === ' ' || (key === 'enter' && document.activeElement.tagName !== 'BUTTON')) {
      e.preventDefault();
      start();
    }
    return;
  }
  if (!['arrowleft', 'arrowright', 'arrowup', 'a', 'd', 'w', ' ', 'p', 'escape'].includes(key)) return;
  e.preventDefault();
  if (key === 'arrowleft' || key === 'a') steer(-1);
  if (key === 'arrowright' || key === 'd') steer(1);
  if (['arrowup', 'w', ' '].includes(key)) hop();
  if (key === 'escape' || key === 'p') show('pause');
});
canvas.onpointerdown = (e) => {
  if (mode !== 'ride' || !e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  gesture = e;
};
canvas.onpointermove = canvas.onpointerup = (e) => {
  if (mode !== 'ride' || !gesture || gesture.pointerId !== e.pointerId) return;
  const dx = e.clientX - gesture.clientX,
    dy = e.clientY - gesture.clientY;
  if (e.type === 'pointermove' && Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  gesture = null;
  if (Math.abs(dx) > Math.max(18, Math.abs(dy))) steer(Math.sign(dx));
  else if (dy < 18) hop();
};
