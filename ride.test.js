const test = require('node:test');
const assert = require('node:assert/strict');
const Ride = require('./ride');

function advance(ride, metres) {
  const end = ride.distance + metres;
  while (!ride.crash && ride.distance < end) ride.update(1 / 120);
}

test('the opening trail scores once per coin and the first cone ends an idle ride', () => {
  const ride = new Ride();
  advance(ride, 60);
  assert.equal(ride.coins, 4);
  assert.equal(ride.score, 147);
  assert.equal(ride.crash, 'cone');
});

test('one timed jump clears a cone but cannot clear a van', () => {
  const ride = new Ride();
  advance(ride, 44);
  assert.ok(ride.jump());
  assert.ok(!ride.jump());
  advance(ride, 10);
  assert.equal(ride.crash, null);
  ride.steer(1);
  ride.steer(1);
  advance(ride, 22);
  ride.jump();
  advance(ride, 10);
  assert.equal(ride.x, 1);
  assert.equal(ride.crash, 'van');
});

test('steering before the sign changes lanes but does not choose a turn', () => {
  const ride = new Ride(() => 0);
  ride.steer(-1);
  advance(ride, 90);
  assert.equal(ride.lane, -1);
  assert.equal(ride.choice, 0);
  advance(ride, 31);
  assert.equal(ride.crash, 'missed');
});

test('wrong turns end the ride, but choices can be corrected before the line', () => {
  for (const correct of [false, true]) {
    const ride = new Ride(() => 0.8);
    ride.steer(-1);
    advance(ride, 92);
    ride.steer(-1);
    advance(ride, 27);
    if (correct) ride.steer(1);
    advance(ride, 2);
    assert.equal(ride.crash, correct ? null : 'wrong');
    if (correct) {
      assert.equal(ride.direction, -1);
      assert.equal(ride.choice, 0);
      ride.steer(-1);
      assert.equal(ride.lane, 0);
    }
  }
});

test('both fork exits are valid and lead to different destinations', () => {
  for (const dir of [-1, 1]) {
    const ride = new Ride();
    ride.turns = 2;
    ride.direction = 0;
    ride.turnAt = 350;
    ride.next = 381;
    ride.distance = 332;
    ride.steer(dir);
    advance(ride, 20);
    assert.equal(ride.crash, null);
    assert.equal(ride.area, dir === -1 ? 1 : 2);
    assert.equal(ride.turnAt, 470);
  }
});

test('a rider following openings and hopping barriers can keep going at top speed', () => {
  let seed = 1342;
  const ride = new Ride(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  let barriers = 0;
  while (ride.distance < 10000) {
    const next = ride.objects.find((o) => o.type !== 'coin' && o.at > ride.distance);
    if (!next) {
      advance(ride, ride.toTurn - 24);
      assert.equal(ride.crash, null);
      assert.ok(ride.choosing);
      assert.ok(!ride.objects.some((o) => o.at > ride.distance));
      ride.steer(ride.direction || 1);
      advance(ride, ride.toTurn + 1);
      assert.equal(ride.crash, null);
      continue;
    }
    const row = ride.objects.filter((o) => o.type !== 'coin' && o.at === next.at);
    const safe = [-1, 0, 1].find((lane) => !row.some((o) => o.lane === lane && o.type !== 'barrier'));
    assert.notEqual(safe, undefined);
    const barrier = row.some((o) => o.type === 'barrier');
    advance(ride, next.at - ride.distance - ride.speed * 0.8);
    while (ride.lane !== safe) ride.steer(Math.sign(safe - ride.lane));
    advance(ride, ride.speed * 0.4);
    if (barrier) {
      assert.ok(ride.jump());
      barriers++;
    }
    advance(ride, next.at - ride.distance + 2);
    assert.equal(ride.crash, null);
  }
  assert.ok(ride.turns >= 85);
  assert.ok(barriers > 10);
  assert.equal(ride.speed, 24);
});

const Shop = require('./shop');

test('only affordable items can be bought, and purchases persist until equipped', () => {
  const shop = new Shop();
  assert.equal(shop.buy('shield'), false);
  shop.balance = 84;
  assert.ok(shop.buy('hop'));
  assert.equal(shop.buy('hop'), false);
  assert.ok(shop.buy('shield'));
  assert.equal(shop.balance, 0);
  const loaded = new Shop(JSON.parse(JSON.stringify(shop)));
  const first = loaded.equip();
  assert.ok(first.shield && first.hop);
  const second = loaded.equip();
  assert.ok(!second.shield && second.hop);
  assert.ok(first.shield);
});

test('the shield absorbs one obstacle but does not rescue missed turns', () => {
  const ride = new Ride(Math.random, { shield: true });
  advance(ride, 55);
  assert.equal(ride.crash, null);
  assert.equal(ride.shield, false);
  ride.steer(1);
  advance(ride, 30);
  assert.equal(ride.crash, 'van');

  const missed = new Ride(Math.random, { shield: true });
  missed.steer(-1);
  advance(missed, 121);
  assert.equal(missed.crash, 'missed');
});

test('the magnet reaches one lane away and double coins affects earnings only', () => {
  const ride = new Ride(Math.random, { magnet: true, double: true });
  ride.steer(-1);
  advance(ride, 65);
  assert.equal(ride.coins, 4);
  assert.equal(ride.earnings, 8);
  assert.equal(ride.score, 165);
});

test('long hop stays up for 1.1 seconds and lands without a second jump', () => {
  const ride = new Ride(Math.random, { hop: true });
  ride.jump();
  ride.update(0.95);
  assert.ok(ride.height > 0);
  assert.equal(ride.jump(), false);
  ride.update(0.16);
  assert.equal(ride.height, 0);
});

test('early and late hops leave room to clear the whole obstacle', () => {
  for (const type of ['cone', 'barrier']) {
    for (const at of [1.6, 7.1]) {
      const ride = new Ride();
      ride.objects = [];
      ride.place(type, 0, at);
      ride.jump();
      advance(ride, at + 2);
      assert.equal(ride.crash, null);
    }
  }
});
