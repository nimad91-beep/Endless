// Low-resolution scenery is painted in whole pixels, then scaled by the browser.
const routes = [
  {
    name: 'Sunset Pass',
    sky: ['#653eac', '#f96479', '#ffbd55', '#fff193'],
    sun: '#fff69d',
    ridges: ['#ee908a', '#ae5b91', '#663d86'],
    light: '#ffc796',
    ground: ['#753e76', '#9e4e71'],
    road: ['#433963', '#493d6a'],
    tree: ['#211c49', '#352558', '#b35472'],
  },
  {
    name: 'Coral Coast',
    sky: ['#227ed0', '#42d3ed', '#fff4ba', '#fff5cb'],
    sun: '#fffbd1',
    ridges: ['#76c9d4', '#52abbc', '#357e97'],
    light: '#e7ffec',
    ground: ['#efad6b', '#ffcc7c'],
    road: ['#505579', '#565d80'],
    tree: ['#133958', '#0c746e', '#4fce85'],
  },
  {
    name: 'Cactus Canyon',
    sky: ['#9e406c', '#ff8454', '#ffcb63', '#ffebb1'],
    sun: '#fff9c6',
    ridges: ['#f29a58', '#cf5d4c', '#8c374d'],
    light: '#ffad56',
    ground: ['#b04538', '#e46438'],
    road: ['#52344d', '#5c3853'],
    tree: ['#37203f', '#614055', '#fe994a'],
  },
  {
    name: 'Midnight Summit',
    sky: ['#10143d', '#3a2a82', '#b259be', '#ff92b5'],
    sun: '#edffff',
    ridges: ['#8056a3', '#533183', '#331f62'],
    light: '#cebdef',
    ground: ['#695bac', '#8775c9'],
    road: ['#232349', '#2d2952'],
    tree: ['#121332', '#2d275e', '#9f8afc'],
  },
  {
    name: 'Aurora Ice',
    sky: ['#131945', '#1d488a', '#23d6c6', '#d2fff3'],
    sun: '#eeffff',
    ridges: ['#86dcf4', '#468ccc', '#274b99'],
    light: '#cfffff',
    ground: ['#abebff', '#81c8ed'],
    road: ['#243f68', '#294a7f'],
    tree: ['#1a3068', '#448dea', '#bfffff'],
  },
  {
    name: 'Lantern Vale',
    sky: ['#552258', '#d74568', '#ff9b62', '#ffe8ac'],
    sun: '#fff2b0',
    ridges: ['#d66a70', '#923769', '#502351'],
    light: '#ffcb8a',
    ground: ['#8c3057', '#b93d5c'],
    road: ['#342241', '#412848'],
    tree: ['#281733', '#e73c42', '#ffdd71'],
  },
  {
    name: 'Spore Grove',
    sky: ['#162340', '#17635e', '#65cb87', '#fffab5'],
    sun: '#fffdbe',
    ridges: ['#5bb58e', '#308375', '#16495d'],
    light: '#c7ff9a',
    ground: ['#216557', '#348869'],
    road: ['#23344a', '#293f53'],
    tree: ['#271c4b', '#fc577a', '#fff6bd'],
  },
];
const noise = (n) => Math.abs(Math.sin(n * 71.37 + 3) * 13579.123) % 1;

class Scenery {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
  }
  region(i) {
    return routes[i % routes.length].name;
  }

  draw(ride, area) {
    const canvas = this.canvas;
    const screen = this.ctx;
    const aspect = innerWidth / innerHeight;
    const H = Math.round(Math.min(520, Math.max(270, 210 / aspect)));
    const W = Math.round(aspect * H);
    const horizon = Math.round(H * 0.415),
      depth = Math.round(H * 0.445);
    const lane = Math.min(H * 0.36, W * 0.31);
    const unit = Math.min(H / 270, W / 275);
    const index = area % routes.length,
      colors = routes[index];
    const distance = ride.distance;
    const mid = W / 2;
    const scale = (z) => 12 / (12 + z);
    const yAt = (k) => horizon + depth * k;
    // A turn starts at the projected junction and sweeps toward the horizon.
    // Once through, unwind the bend as the camera follows the chosen exit.
    const exit = ride.lastTurn ? Math.max(0, 1 - (distance - ride.lastTurn.at) / 22) : 0;
    const turnK = scale(Math.max(0, ride.toTurn));
    const approach = Math.min(1, Math.max(0, (ride.warningDistance - ride.toTurn) / 8));
    const sweep = Math.min(W * 1.18, H * 1.9);
    const split = !ride.direction && approach > 0;
    const center = (k, dir = ride.direction) =>
      mid +
      sweep * exit ** 2 * (ride.lastTurn?.dir ?? 0) * Math.max(0, 1 - k) ** 1.55 +
      dir * sweep * approach * turnK * Math.max(0, 1 - k / turnK) ** 1.55;
    let ctx = screen;
    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    }
    function oval(x, y, rx, ry, color) {
      for (let j = -Math.floor(ry); j <= ry; j++) {
        const half = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2));
        rect(x - half, y + j, 2 * half + 1, 1, color);
      }
    }

    // Keep the panorama fixed between regions.
    if (canvas.width !== W || canvas.height !== H || this.index !== index) {
      this.index = index;
      canvas.width = W;
      canvas.height = H;
      const sky = (this.sky = document.createElement('canvas'));
      sky.width = W * 2;
      sky.height = horizon + 1;
      ctx = sky.getContext('2d');
      const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
      colors.sky.forEach((c, i) => gradient.addColorStop(i / 3, c));
      rect(0, 0, W * 2, horizon + 1, gradient);
      if (index === 4) {
        for (let x = 0; x < W * 2; x++) {
          const y = horizon * (0.34 + 0.11 * Math.sin(x / 30) + 0.06 * Math.sin(x / 14));
          const h = horizon * (0.15 + 0.1 * noise(x) + 0.08 * Math.cos(x / 22));
          rect(x, y - h, 1, h, '#50ffca55');
          rect(x, y - h / 3, 1, h / 3, '#8affcb77');
        }
      }
      const sunX = W * 1.12;
      oval(sunX, horizon * 0.55, H * 0.092, H * 0.092, colors.sun);
      if (index === 3 || index === 4) {
        for (let i = 0; i < W; i++) rect(noise(i) * W * 2, noise(i + 9) * horizon * 0.7, 1, 1, '#ffffffaa');
      }
      for (let i = 0; i < 36; i++) {
        const x = noise(i + 47) * W * 2,
          y = noise(i + 56) * horizon * 0.64;
        for (let j = 0; j < 10; j++) {
          rect(
            x + noise(i * j + 1) * 45,
            y + noise(i * 3 + j) * 8,
            noise(i + j) * 30,
            noise(j) * 3,
            colors.light + '70',
          );
        }
      }
      for (let layer = 0; layer < 3; layer++) {
        let prev = 0;
        for (let x = 0; x < W * 2; x++) {
          const t = (x / H) * (9 + layer * 2) + layer * 24;
          const ridge =
            Math.sin(t) + 0.36 * Math.sin(3 * t) + 0.18 * Math.cos(8 * t) + 0.06 * Math.sin(19 * t);
          let height = (1.55 + ridge) * [0.058, 0.046, 0.026][layer];
          if (index === 1) height *= 0.52;
          if (index === 2) height = Math.min(height, 0.115 - layer * 0.02) + 0.04 * Math.floor(height * 9);
          const y = Math.floor(horizon * (0.88 + layer * 0.05) - H * height - noise(x) * 2);
          rect(x, y, 1, horizon - y + 1, colors.ridges[layer]);
          if (prev > y && layer !== 2) {
            rect(x, y, 1, 1 + noise(x) * height * 55, colors.light);
          }
          if (layer === 0 && index !== 2 && y < horizon * 0.56)
            rect(x, y, 1, (horizon * 0.56 - y) * noise(x) * 0.8, colors.sun);
          prev = y;
        }
      }
      if (index !== 2) {
        rect(0, horizon * 0.91, W * 2, horizon * 0.1, index === 1 ? '#19aabf' : colors.ridges[1]);
        for (let i = 0; i < W; i++) {
          const x = noise(i) * W * 2;
          rect(
            x,
            horizon * (0.91 + 0.1 * noise(i + 9)),
            noise(i + 3) * 16,
            1,
            Math.abs(x - sunX) < H * 0.16 ? colors.sun : colors.light + '88',
          );
        }
      }
      if (index === 5) {
        // Stepped pagoda roofs on the far shore.
        for (const fraction of [0.69, 1.31]) {
          const x = fraction * W;
          const base = horizon * 0.91;
          const u = horizon / 110;
          for (let i = 0; i < 4; i++) {
            const y = base - i * 11 * u;
            const r = 13 - i * 2;
            rect(x - r * u, y - 11 * u, r * 2 * u, 12 * u, colors.tree[0]);
            for (let j = -1; j <= 1; j++) rect(x + (j * 4 - 1) * u, y - 6 * u, 2 * u, 4 * u, colors.sun);
            for (let j = 0; j < 5; j++) {
              const w = (r + 6 - j * 2) * u;
              rect(x - w, y - (9 + j) * u, 2 * w, 2 * u, colors.tree[0]);
            }
          }
          rect(x - u, base - 57 * u, 2 * u, 12 * u, colors.tree[0]);
        }
      }
      if (index === 6) {
        for (let i = 0; i < W / 3; i++) {
          const x = noise(i) * W * 2, y = noise(i + 5) * horizon;
          oval(x, y, 3, 3, '#edff7233');
          rect(x, y, 1, 1, '#ffff99');
        }
      }
      ctx = screen;
    }
    screen.drawImage(this.sky, Math.round(-W * 0.5), 0);

    // Invert the perspective projection for each scanline of road.
    for (let y = horizon + 1; y < H; y++) {
      const k = (y - horizon) / depth;
      const half = lane * k * 1.5;
      const track = distance + 12 / k - 12;
      const band = Math.floor(track / 3) % 2;
      const ground = Math.floor(track / 9) % 2;
      rect(0, y, W, 1, colors.ground[ground]);
      const fork = split && k < turnK;
      const left = center(k, fork ? -1 : ride.direction);
      const right = fork ? center(k, 1) : left;
      const merged = right - left < half * 2.2;
      function strip(x, end) {
        rect(x - half * 1.11, y, end - x + half * 2.22, 1, band ? '#f75b49' : '#fff4d5');
        rect(x - half * 1.03, y, end - x + half * 2.06, 1, colors.road[band]);
        for (const sign of [-1, 1]) {
          const side = sign < 0 ? x : end;
          rect(side + half * sign - half * 0.012, y, half * 0.024, 1, '#ffd85a');
          if (track % 6 < 3) rect(side + (half * sign) / 3, y, half * 0.024, 1, '#fff0d9');
          const stripe = noise(Math.floor(track) * sign);
          if (!fork || merged || sign * (side - center(k)) > 0)
            rect(side + sign * (1.16 + stripe) * half, y, k * 11, 1, colors.ground[1 - ground]);
        }
      }
      if (merged) strip(left, right);
      else {
        strip(left, left);
        strip(right, right);
      }
      if (track >= ride.turnAt && track < ride.turnAt + 0.7) {
        for (let i = -9; i < 9; i++)
          rect(center(k) + (i * half) / 9, y, half / 9 + 1, 1, i % 2 ? '#fff6db' : '#241c46');
      }
    }

    function tree(x, y, s, kind) {
      const [dark, light, edge] = colors.tree;
      const box = (a, b, w, h, c) => rect(x + a * s, y - b * s, w * s, h * s, c);
      if (index === 4) {
        for (const offset of [-16, 15, 0]) {
          const h = offset ? 52 : 98;
          for (let i = 0; i < 10; i++) {
            const w = 12 - Math.max(0, i - 5) * 2.5;
            box(offset - w, h * (i + 1) / 10, w * 2, h / 10 + 1, dark);
            box(offset - w, h * (i + 1) / 10, w, h / 10 + 1, light);
            box(offset - w, h * (i + 1) / 10, 2, h / 10 + 1, edge);
          }
        }
      } else if (index === 5) {
        box(-3, 94, 6, 94, dark);
        box(-25, 94, 50, 5, dark);
        for (const a of [-15, 15]) {
          box(a - 1, 90, 2, 45, dark);
          box(a - 6, 82, 12, 31, dark);
          box(a - 10, 78, 20, 23, light);
          box(a - 6, 78, 10, 23, '#ff882f');
          box(a - 4, 76, 5, 19, edge);
          box(a - 2, 51, 4, 8, edge);
        }
      } else if (index === 6) {
        box(-8, 60, 16, 60, dark);
        box(-6, 54, 9, 54, edge);
        for (let i = 0; i < 12; i++) {
          const w = Math.sqrt(144 - i * i) * 3;
          box(-w, 54 + i * 3, 2 * w, 4, i < 2 ? dark : light);
          box(-w, 54 + i * 3, 4, 4, edge);
        }
        for (const a of [-18, 0, 18]) box(a - 4, a ? 71 : 82, 8, 7, edge);
      } else if (index === 2) {
        box(-5, 87, 10, 87, dark);
        box(-5, 86, 3, 82, light);
        for (const side of [-1, 1]) {
          const h = 35 + side * 9;
          box(side * 15 - 4, h + 24, 8, 26, dark);
          box(side * 15 - 4, h + 23, 2, 22, light);
          box(side > 0 ? 4 : -16, h + 2, 12, 8, dark);
          box(side * 15 - 4, h + 24, 6, 2, edge);
        }
      } else if (index === 1) {
        for (let i = 0; i < 30; i++) box(-4 + Math.sin(i * 0.07) * 10, i * 3, 7, 4, i % 3 ? dark : light);
        for (let j = 0; j < 10; j++) {
          for (let i = 0; i < 18; i++) {
            const a = j * 1.9 + kind;
            box(
              8 + Math.cos(a) * i * 2.7,
              87 + Math.sin(a) * i * 1.7 - i * i * 0.08,
              6,
              3 + Math.sin(i / 6) * 6,
              j % 3 ? light : dark,
            );
            box(8 + Math.cos(a) * i * 2.7, 87 + Math.sin(a) * i * 1.7 - i * i * 0.08, 5, 1, edge);
          }
        }
      } else {
        box(-3, 48, 6, 48, dark);
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 14; j++) {
            const w = (j + 1) * (0.78 + i * 0.33) + noise(j + kind) * 3;
            const h = 108 - i * 19 - j * 3;
            box(-w, h, w * 2, 4, dark);
            box(-w, h, w * (0.3 + noise(j) * 0.6), 3, light);
            if (j % 3 === 1) box(-w, h, w * 0.3, 1, edge);
          }
        }
      }
    }

    for (let i = 16; i >= -1; i--) {
      const id = Math.floor(distance / 6) + i,
        z = id * 6 - distance;
      if (z < -4) continue;
      const k = scale(z),
        s = k * unit;
      for (const sign of [-1, 1]) {
        const x = center(k, split ? sign : ride.direction) + sign * lane * k * 1.71,
          y = yAt(k);
        const seed = noise(id * sign + 13);
        const tx = x + sign * lane * k * (0.36 + seed * 1.6);
        if (seed > 0.21 && tx > -70 * s && tx < W + 70 * s) tree(tx, y, s * (0.7 + seed), id);
        rect(x - 2 * s, y - 15 * s, 4 * s, 15 * s, '#221b40');
        rect(x - 2 * s, y - 15 * s, 4 * s, 9 * s, '#fff4dc');
        rect(x - 2 * s, y - 13 * s, 4 * s, 3 * s, '#ff553a');
      }
    }

    const playerX = mid + ride.x * lane;
    const floor = yAt(1);
    // Sprite drawing coordinates use the centre of the base as the origin.
    function at(x, y, s) {
      return (a, b, w, h, c) => rect(x + a * s, y + b * s, w * s, h * s, c);
    }
    function object(obj) {
      if (obj.at < distance - 4) return; // Behind the camera’s visible road.
      const z = obj.at - distance,
        k = scale(z),
        s = k * unit;
      const gap = ride.x - obj.lane;
      const pull =
        obj.type === 'coin' && ride.coinReach > 1 && Math.abs(gap) <= ride.coinReach
          ? Math.min(1, Math.max(0, (8 - z) / 7)) ** 2
          : 0;
      const x = center(k) + lane * (obj.lane + gap * pull) * k,
        y = yAt(k),
        box = at(x, y, s);
      const dark = '#1b1534',
        white = '#fff6dc';
      if (obj.type === 'coin') {
        oval(x, y, 8 * s, 2 * s, '#23173f88');
        const cy = y - (23 + Math.sin(distance * 0.45 + obj.at) * 2) * s;
        oval(x, cy, 10 * s, 11 * s, '#973746');
        oval(x, cy - s, 9 * s, 10 * s, '#ffe04b');
        oval(x, cy - s, 6 * s, 7 * s, '#eb8413');
        oval(x, cy, 5 * s, 6 * s, '#ffbd12');
        rect(x - 2 * s, cy - 4 * s, 3 * s, 8 * s, '#fff6b8');
        rect(x - 7 * s, cy - 7 * s, 5 * s, 2 * s, white);
      } else if (obj.type === 'van') {
        box(-32, -7, 64, 7, dark);
        box(-29, -54, 58, 51, dark);
        box(-26, -57, 52, 4, dark);
        box(-27, -52, 54, 44, '#e24b36');
        box(-25, -55, 50, 24, '#ff8644');
        box(-24, -49, 48, 20, dark);
        box(-22, -47, 44, 16, '#3b3a68');
        for (let i = 0; i < 16; i++) box(-8 - i, -47 + i, 7, 1, '#68618a');
        box(-2, -49, 4, 22, dark);
        box(-26, -26, 52, 3, '#ffae46');
        box(-7, -17, 14, 6, white);
        box(-25, -9, 50, 3, '#9b6681');
        for (const side of [-1, 1]) {
          box(side * 30 - 3, -40, 6, 9, dark);
          box(side * 20 - 5, -10, 10, 10, dark);
          box(side * 21 - 4, -20, 8, 7, '#ad1c39');
          box(side * 21 - 3, -19, 6, 3, '#ffed90');
        }
      } else if (obj.type === 'cone') {
        box(-18, -5, 36, 5, dark);
        box(-16, -7, 32, 4, '#ff5526');
        for (let i = 0; i < 13; i++) {
          box(-i - 3, -32 + i * 2, i * 2 + 6, 3, dark);
        }
        for (let i = 0; i < 13; i++) {
          box(-i - 1, -31 + i * 2, i * 2 + 2, 3, i % 5 > 2 ? white : '#ff5526');
          box(-i - 1, -31 + i * 2, 2, 2, '#ffb040');
        }
      } else {
        for (const dx of [-26, 21]) box(dx, -30, 5, 30, dark);
        box(-34, -26, 68, 19, dark);
        box(-32, -24, 64, 15, white);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 14; j++) box(-25 + i * 16 - j * 0.5, -24 + j, 8, 1, '#f34430');
      }
    }
    const items = ride.objects.slice().sort((a, b) => b.at - a.at);
    for (const obj of items) if (obj.at >= distance || (obj.type !== 'van' && ride.air)) object(obj);
    oval(playerX, floor, lane * 0.23, unit * 4, '#1a1439aa');
    // Keep an approaching hazard visible through the rider. At the safe
    // takeoff point a pair of chevrons signals when to hop or swerve.
    const threat = items.findLast(
      (obj) =>
        obj.type !== 'coin' &&
        obj.at >= distance &&
        obj.at - distance < 21 &&
        Math.abs(obj.lane - ride.x) < 0.5,
    );
    const riderScale = unit * 0.93;
    const riderY = floor - ride.height * unit * 36;
    if (ride.shield || ride.shieldFlash > 0) {
      // The shield breaks into an expanding ring of sparks on impact.
      const burst = ride.shield ? 0 : 1 - ride.shieldFlash / 0.65;
      const radius = riderScale * (1 + burst);
      const size = unit * (2 - burst);
      for (let i = 0; i < 40; i++) {
        const angle = (i * Math.PI) / 20 + distance * 0.08;
        rect(
          playerX + Math.cos(angle) * radius * 28,
          riderY - 35 * riderScale + Math.sin(angle) * radius * 37,
          size,
          size,
          i % 2 ? '#62eaff' : '#ddffff',
        );
      }
    }
    if (threat && ride.height < 0.38) {
      const van = threat.type === 'van';
      const seconds = (threat.at - distance) / ride.speed;
      if ((van && seconds < 0.95) || (!van && seconds < 0.70)) {
        const cue = at(playerX, riderY - riderScale * 90, riderScale);
        const row = items.filter((o) => o.at === threat.at && o.type !== 'coin');
        const openings = [-1, 0, 1].filter((l) => !row.some((o) => o.lane === l));
        if (!openings.length) openings.push(row.find((o) => o.type === 'barrier').lane);
        for (const outline of [1, 0]) {
          for (const dir of [-1, 1]) {
            if (van && !openings.some((l) => Math.sign(l - threat.lane) === dir)) continue;
            for (let j = 0; j < 8; j++) {
              const color = outline ? '#1b1534' : '#ffeb38';
              if (van) {
                for (const sign of [-1, 1])
                  cue(dir * (13 - j) - outline, sign * j - outline, 4 + outline * 2, 2 + outline * 2, color);
              } else {
                for (const offset of [0, 8])
                  cue(dir * j - outline, offset + j - outline, 2 + outline * 2, 5 + outline * 2, color);
              }
            }
          }
        }
      }
      // Draw the rider as one translucent layer to preserve solid pixel edges.
      const ghost = (this.ghost ??= document.createElement('canvas'));
      if (ghost.width !== W || ghost.height !== H) {
        ghost.width = W;
        ghost.height = H;
      }
      ctx = ghost.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      this.cyclist(at(playerX, riderY, riderScale), ride);
      ctx = screen;
      ctx.globalAlpha = 0.48;
      ctx.drawImage(ghost, 0, 0);
      ctx.globalAlpha = 1;
    } else {
      this.cyclist(at(playerX, riderY, riderScale), ride);
    }
    for (const obj of items) if (obj.at < distance && (obj.type === 'van' || !ride.air)) object(obj);
    // The pack trails the back tyre. Keep its feet inside the bottom margin.
    const size = Math.min(H / 270, W / 235);
    const packX = mid + ride.x * lane * 0.39;
    for (const rank of [0, 1]) {
      for (const side of [-1, 1]) {
        const phase = distance * 1.28 + rank * 2.2 + side;
        const spread = (rank ? 78 : 37) + 4 * Math.sin(phase / 5);
        const x = packX + side * spread * size;
        const y = H - size * (rank ? 4 : 11) + 2 * size * Math.cos(phase / 4);
        const scale = size * (rank ? 1.2 : 1);
        oval(x, y, scale * 12, scale * 2, '#14112780');
        this.hatchling(at(x, y, scale), side, phase, rank);
      }
    }
    for (const p of ride.particles) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = unit * (9 + 90 * p.age);
        rect(
          mid + p.lane * lane + Math.cos(a) * r,
          floor - 28 * unit + Math.sin(a) * r - 55 * p.age * unit,
          2 * unit,
          2 * unit,
          i % 2 ? '#fffbb0' : '#ffb01c',
        );
      }
    }
  }

  hatchling(box, side, phase, rank) {
    const ink = '#171430';
    const skin = rank ? '#54dca0' : '#a9ea55';
    const shade = rank ? '#208572' : '#46965b';
    const step = Math.sin(phase);
    const bob = Math.round(2 * Math.abs(step));
    // Mirror each runner so the snouts point inward and the tails fan out.
    const draw = (x, y, w, h, color) => box(side < 0 ? x : -x - w, -y - bob, w, h, color);
    for (const foot of [-1, 1]) {
      const lift = Math.round(Math.max(0, foot * step) * 4);
      const x = foot * 4 - 3;
      draw(x, 9 + lift, 6, 9, ink);
      draw(x + 1, 8 + lift, 4, 6, shade);
      draw(x + 1, 3 + lift, 4, 2, '#ffe29b');
    }
    // Haunches, swinging tail and contrasting dorsal plates.
    draw(-8, 15, 16, 10, ink);
    draw(-7, 14, 14, 8, shade);
    draw(-5, 15, 11, 6, skin);
    for (let i = 0; i < 5; i++) {
      const y = Math.round(12 - i + (2 + 2 * Math.cos(phase)) * (i / 4) ** 2);
      draw(-7 - i * 2, y, 5, 8 - i, ink);
      draw(-6 - i * 2, y - 1, 4, 6 - i, skin);
      if (i < 3) draw(-6 - i * 2, y + 2, 2, 3, '#ff9644');
    }
    draw(-2, 20, 10, 10, ink);
    draw(-1, 19, 8, 9, skin);
    draw(6, 14, 5, 3, ink);
    draw(6, 14, 4, 2, skin);
    draw(-5, 24, 4, 6, '#ff6845');
    draw(-1, 27, 4, 5, '#ffae49');
    draw(-4, 24, 14, 9, ink);
    draw(-2, 25, 10, 11, ink);
    draw(7, 21, 8, 7, ink);
    draw(-3, 23, 12, 7, skin);
    draw(-1, 24, 8, 2, '#e1ff95');
    draw(7, 20, 7, 4, skin);
    draw(12, 20, 1, 1, ink);
    draw(6, 16, 7, 2, '#fff0a7');
    draw(3, 23, 5, 5, '#ffffff');
    draw(5, 22, 3, 4, ink);
    draw(-2, 19, 3, 2, shade);
  }

  cyclist(box, ride) {
    const ink = '#15132d',
      white = '#fff4d7',
      red = '#f52436',
      shadow = '#981435';
    const bank = ride.lastTurn
      ? Math.max(0, 1 - (ride.distance - ride.lastTurn.at) / 18) * ride.lastTurn.dir
      : 0;
    const lean = Math.max(-1, Math.min(1, ride.lane - ride.x + bank + ride.choice * 0.45));
    const phase = ride.distance * 0.85;
    const sway = Math.round(Math.sin(phase) * 1.5 + lean * 7);
    // Tyre, rim, seat stays and crank.
    box(-3, -34, 6, 32, ink);
    box(-2, -2, 4, 2, ink);
    box(-1, -30, 2, 27, '#494066');
    box(-2, -25, 1, 21, '#b49bad');
    for (let i = 0; i < 14; i++) {
      for (const side of [-1, 1]) box(side * (3 + i * 0.15) - 1, -12 - i * 1.65, 2, 3, red);
    }
    box(-5, -33, 10, 4, ink);
    box(-2, -32, 4, 2, '#ff5835');
    for (const side of [-1, 1]) {
      const dy = Math.round(6 * side * Math.cos(phase));
      const x = side * 8 + sway * 0.4;
      box(x - 4, -38, 8, 16 + dy, ink);
      box(x - 3, -34, 6, 11 + dy, '#b85045');
      box(x - 2, -30, 4, 7 + dy, '#f49158');
      box(x - 3, -24 + dy, 6, 10, ink);
      box(x - 2, -24 + dy, 4, 7, white);
      box(x - 2, -22 + dy, 4, 1, red);
      box(x - 4, -19 + dy, 8, 6, ink);
      box(x - 3, -18 + dy, 6, 3, white);
      box(x - 2, -15 + dy, 4, 1, '#9182a2');
    }
    // Pixel sprite of the jersey, shorts and helmet, mirrored about the spine.
    const palette = {
      x: ink,
      b: '#2c234d',
      s: shadow,
      r: red,
      h: '#ff6942',
      w: white,
      g: '#c294a3',
      t: '#f49459',
      a: '#b55244',
    };
    const rows = [
      'xxxxx',
      'wwwwwxx',
      'rrxrrhwx',
      'rrxrrrhwx',
      'srxrsxrrx',
      'ssrssxsrx',
      'xxxxxxxgx',
      'bbbbxxxx',
      'xxxxxxax',
      'aaaaax',
      'ssssssssx',
      'rrrrrrrrssxxx',
      'rrrrrrrrrrrhhxx',
      'hrrrrrrrrrrrrhhx',
      'rrrrrrrrrrrsrrrrx',
      'rrrrrrrrrrrsrrrrx',
      'sssssssssssxrrrrx',
      'wwwwwwwwwwwxwwwwwx',
      'gggggggggggxgggggx',
      'rrrrrrrrrrsxssrssx',
      'rrrrrrrrrrsxattttx',
      'srrrrrrrrrsxattttx',
      'ssrrrrrrrssx attax',
      'sssssssssssx attax',
      'xxxxxxxxxxxx aaaax',
      'bbbbbbbbbbxx xxxx',
      'bbbbbbbbbbbx xxxx',
      'bbbbbbbbbbbx',
      'xbbbbbbbbbbx',
      'xxbbbbbbbbbx',
      'xxxxbbbbbbbx',
      'xx xxxxxxxx',
      '    xxxxxxx',
    ];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      for (let j = 0; j < row.length; j++) {
        const color = palette[row[j]];
        if (!color) continue;
        const x = sway * (1 - i * 0.017);
        for (const dir of [-1, 1]) box(x + j * dir, -71 + i * 1.24, 1.15, 1.55, color);
      }
    }
  }
}
