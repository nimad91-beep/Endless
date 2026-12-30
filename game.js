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

function menu() {
  mode = 'menu';
  dialog.close();
  el('menu').hidden = false;
  el('turn').hidden = el('pause').hidden = el('stats').hidden = el('region').hidden = true;
}

function start() {
  dialog.close();
  gesture = null;
  if (mode !== 'pause') {
    ride = new Ride();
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
  el('instructions').hidden = mode !== 'help';
  el('results').hidden = mode !== 'over';
  el('heading').textContent = { help: 'How to play', pause: 'Paused', over: 'Ride over' }[mode];
  el('confirm').textContent = { help: 'Start ride', pause: 'Resume', over: 'Ride again' }[mode];
  dialog.showModal();
  dialog.scrollTop = 0;
}

function finish() {
  const record = ride.score > best;
  best = Math.max(ride.score, best);
  save('best', best);
  el('best').textContent = best;
  play([233, 165, 110, 73], 0.13, 'sawtooth');
  el('turn').hidden = true;
  const tip = {
    van: 'Switch lanes to avoid vans.',
    missed: 'Missed turn! Steer when the sign appears, before the line.',
    wrong: 'Wrong turn! Follow the arrow before the line.',
  }[ride.crash] || 'Hop over cones and barriers.';
  el('results').innerHTML = `
    <p>${record ? 'New best!' : 'Score'} <strong>${ride.score}</strong></p>
    <p>${Math.floor(ride.distance)} m &nbsp; · &nbsp; ${ride.coins} coins &nbsp; · &nbsp; Best ${best}</p>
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
        ? (dir === -1 ? 'Turn left' : 'Turn right')
        : scene.region(ride.destination(dir));
    }
  }
  el('left').classList.toggle('chosen', ride.choice === -1);
  el('right').classList.toggle('chosen', ride.choice === 1);
  el('timer').firstElementChild.style.transform = 'scaleX(' + Math.max(0, ride.toTurn / ride.warningDistance) + ')';
}

function frame(now) {
  if (mode !== 'ride') return;
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const before = ride.coins;
  while (dt > 0) {
    const step = Math.min(dt, 1 / 120);
    ride.update(step);
    dt -= step;
  }
  if (ride.coins !== before) play([880, 1320], 0.055, 'sine');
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
