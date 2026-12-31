// Distances are in metres. Lane centres are -1, 0 and 1.
class Ride {
  constructor(random = Math.random, equipment = {}) {
    this.hopTime = equipment.hop ? 1.1 : 0.88;
    this.coinReach = equipment.magnet ? 1.05 : 0.49;
    this.shield = Boolean(equipment.shield);
    this.multiplier = equipment.double ? 2 : 1;
    this.shieldFlash = 0;
    this.random = random;
    this.distance = this.lane = this.x = this.height = this.air = this.coins = 0;
    this.objects = [];
    this.particles = [];
    this.crash = null;
    this.trail(0, 9);
    this.place('cone', 0, 48);
    this.trail(1, 48);
    this.place('van', 1, 80);
    this.trail(0, 72);
    this.area = this.turns = this.choice = 0;
    this.turnAt = 120;
    this.warningDistance = 34;
    this.exitDistance = 31;
    this.next = this.turnAt + this.exitDistance;
    this.direction = random() < 0.5 ? -1 : 1;
    this.lastTurn = null;
  }

  get earnings() {
    return this.coins * this.multiplier;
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

  get toTurn() {
    return this.turnAt - this.distance;
  }

  get choosing() {
    return this.toTurn <= this.warningDistance;
  }

  // A direction of zero marks a fork. Both exits lead to a new landscape.
  destination(dir) {
    return this.area + (dir === -1 ? 1 : 2);
  }

  completeTurn() {
    if (!this.choice || (this.direction && this.choice !== this.direction)) {
      this.crash = this.choice ? 'wrong' : 'missed';
      return;
    }
    if (!this.direction) this.area = this.destination(this.choice);
    this.lastTurn = { at: this.turnAt, dir: this.choice };
    this.turns++;
    this.turnAt += this.turns % 3 === 0 ? 120 : 115;
    if (this.turns % 3 === 0) this.direction = this.random() < 0.5 ? -1 : 1;
    else this.direction = this.turns % 3 === 1 ? -this.choice : 0;
    this.choice = 0;
  }

  steer(dir) {
    if (this.choosing) {
      this.choice = this.lane = dir;
      return;
    }
    this.lane = Math.max(-1, Math.min(1, this.lane + dir));
  }

  jump() {
    if (this.air > 0) return false;
    this.air = this.hopTime;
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
    const remaining = this.air / this.hopTime;
    this.height = 1.85 * 4 * remaining * (1 - remaining);
    this.shieldFlash = Math.max(0, this.shieldFlash - dt);
    if (this.toTurn <= 0) this.completeTurn();
    // Reserve the approach for turning. Even the final 12 m coin trail
    // finishes before steering switches from lanes to the turn prompt.
    while (this.next < this.distance + 95 && this.next < this.turnAt) {
      if (this.next + 12 > this.turnAt - this.warningDistance - 2) {
        this.next = this.turnAt + this.exitDistance;
        break;
      }
      this.row();
    }

    for (const p of this.particles) p.age += dt;
    this.particles = this.particles.filter((p) => p.age < 0.42);
    for (const obj of this.objects) {
      const dz = obj.at - this.distance;
      const reach = obj.type === 'coin' ? this.coinReach : 0.49;
      if (obj.taken || Math.abs(dz) > 1 || Math.abs(obj.lane - this.x) > reach) continue;
      if (obj.type === 'coin') {
        obj.taken = true;
        this.coins++;
        this.particles.push({ lane: this.x, age: 0 });
      } else if (obj.type === 'van' || this.height < 0.38) {
        if (this.shield) {
          this.shield = false;
          this.shieldFlash = 0.65;
          obj.taken = true;
          continue;
        }
        this.crash = obj.type;
        break;
      }
    }
    this.objects = this.objects.filter((obj) => !obj.taken && obj.at > this.distance - 6);
  }
}
if (typeof module !== 'undefined') module.exports = Ride;
