// Distances are in metres. Lane centres are -1, 0 and 1.
class Ride {
  constructor(random = Math.random) {
    this.random = random;
    this.distance = this.lane = this.x = this.height = this.air = this.coins = 0;
    this.objects = [];
    this.particles = [];
    this.crash = null;
    this.trail(0, 9);
    this.place('cone', 0, 48);
    this.trail(1, 48);
    this.place('van', 1, 80);
    this.trail(0, 80);
    this.next = 110;
  }

  get score() {
    return Math.floor(this.distance) + this.coins * 25;
  }
  get difficulty() {
    return Math.min(1, this.score / 3400);
  }
  get speed() {
    return 10 + this.difficulty * 14;
  }

  steer(dir) {
    this.lane = Math.max(-1, Math.min(1, this.lane + dir));
  }

  jump() {
    if (this.air > 0) return false;
    this.air = 0.8;
    return true;
  }

  place(type, lane, at) {
    this.objects.push({ type, lane, at });
  }

  trail(lane, start) {
    for (let i = 0; i < 4; i++) this.place('coin', lane, start + i * 4);
  }

  row() {
    const d = this.difficulty;
    const free = Math.floor(this.random() * 3) - 1;
    const double = this.random() < 0.12 + d * 0.74;
    const jumpRow = d > 0.3 && this.random() < 0.18;
    const blocked = [-1, 0, 1].filter((lane) => lane !== free);
    if (!double && !jumpRow) blocked.splice(Math.floor(this.random() * 2), 1);
    // Even a full roadblock always has at least one jumpable lane.
    for (const lane of blocked) {
      this.place(this.random() < 0.3 + d * 0.4 ? 'van' : 'cone', lane, this.next);
    }
    if (jumpRow) this.place('barrier', free, this.next);
    else this.trail(free, this.next);
    this.next += 32 - d * 9 + this.random() * 4;
  }

  update(dt) {
    if (this.crash) return;
    this.distance += this.speed * dt;
    this.x += Math.sign(this.lane - this.x) * Math.min(Math.abs(this.lane - this.x), dt * 6.5);
    this.air = Math.max(0, this.air - dt);
    this.height = (1.65 * this.air * (0.8 - this.air)) / 0.16;
    while (this.next < this.distance + 95) this.row();

    for (const p of this.particles) p.age += dt;
    this.particles = this.particles.filter((p) => p.age < 0.42);
    for (const obj of this.objects) {
      const dz = obj.at - this.distance;
      if (obj.taken || Math.abs(dz) > 1 || Math.abs(obj.lane - this.x) > 0.49) continue;
      if (obj.type === 'coin') {
        obj.taken = true;
        this.coins++;
        this.particles.push({ lane: obj.lane, age: 0 });
      } else if (obj.type === 'van' || this.height < 0.55) {
        this.crash = obj.type;
        break;
      }
    }
    this.objects = this.objects.filter((obj) => !obj.taken && obj.at > this.distance - 6);
  }
}
if (typeof module !== 'undefined') module.exports = Ride;
