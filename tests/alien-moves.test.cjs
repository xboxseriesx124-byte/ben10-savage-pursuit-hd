// Exercise the exact command, attack and animation clocks used in both modes.
const test = require("node:test");
const assert = require("node:assert/strict");
global.window = {};
require("../game/alien-moves.js");
require("../game/omni.js");
const { AlienMoves, Omni } = window;
const dt = 1 / 60,
  floor = 310;

// The renderer and the two map adapters are not needed for these checks.
const forms = [
  [1, 0.32, 3, 57],
  [2, 0.37, 6, 83],
  [3, 0.63, 8],
  [4, 0.39, 4],
  [5, 0.48, 6, 184],
  [6, 0.48, 2],
  [7, 0.55, 7],
  [8, 0.59, 9, 94],
  [9, 0.48, 4],
  [10, 0.32, 3],
  [11, 0.48, 8, 74],
  [12, 0.48, 5],
  [13, 0.65, 7],
].map(([id, rate, damage, reach]) => ({
  id,
  rate,
  damage,
  reach,
  speed: 250,
  jump: 548,
  color: "#fff",
}));
const target = (x) => ({ x, y: floor, h: 64, w: 42, hp: 100 });

function arena(id) {
  const m = {
    form: id - 1,
    x: 520,
    y: floor,
    vx: 0,
    vy: 0,
    ground: true,
    hp: 50,
    face: 1,
  };
  const hits = [],
    shots = [],
    keys = new Set(),
    held = new Set();
  const ctx = {
    forms,
    left: 0,
    right: 2800,
    foes: [target(m.x + 31)],
    pressed: (...codes) => codes.some((k) => held.has(k)),
    tap: (...codes) => codes.some((k) => keys.has(k)),
    shoot: (x, y, vx, vy, r, color, power, enemy, type) =>
      shots.push({ x, y, vx, vy, r, power, type }),
    strike: (e, power) => {
      e.hp -= power;
      hits.push(power);
    },
    burst() {},
    sound() {},
    shake() {},
  };
  function step(n = 1) {
    for (let i = 0; i < n; i++) {
      const old = m.x;
      Omni.move(m, dt, ctx);
      keys.clear();
      if (m.y >= floor && m.vy >= 0) {
        m.ground = true;
        m.vy = 0;
        m.y = floor;
      }
      Omni.animate(m, forms[m.form], old, dt);
    }
  }
  function press(...codes) {
    codes.forEach((k) => keys.add(k));
    step();
  }
  function finish() {
    for (let i = 0; i < 90 && (m.swing || m.dash); i++) step();
    assert.equal(m.swing, 0);
    assert.equal(m.dash, 0);
  }
  return { m, ctx, step, press, finish, hits, shots, held };
}

// Each entry lists direct damage, plus the power of each independent projectile.
const specials = {
  2: [[15], []],
  3: [[15, 5], []],
  4: [[16], []],
  5: [[14], []],
  6: [[15], []],
  7: [[16], []],
  8: [[13], [7, 7]],
  9: [[11], []],
  10: [[], Array(12).fill(2)],
  11: [[6, 6, 6], []],
  12: [[], Array(5).fill(3)],
  13: [[13], []],
};
for (const [key, spec] of Object.entries(AlienMoves.moves)) {
  const id = +key;
  test(spec.name + " fires once per beat and waits for its cooldown", () => {
    const { m, ctx, hits, shots, step, press, finish } = arena(id);
    press("KeyU");
    assert.equal(m.motion.special, true);
    assert.equal(m.motion.combo, 0);
    assert.equal(m.skillCool, 0);
    step(Math.floor((spec.span * spec.beats[0]) / dt) - 1);
    assert.deepEqual([hits, shots], [[], []]);
    assert.equal(m.skillCool, 0);
    finish();
    assert.equal(m.movePulse, spec.beats.length);
    assert.equal(m.motion.special, false);
    assert.deepEqual([hits, shots.map((s) => s.power)], specials[id]);
    assert.equal(m.skillPeriod, spec.recharge);
    const status = AlienMoves.status(m, id);
    assert.ok(status.charge > 0 && status.charge < 1);
    if (id === 5) assert.ok(ctx.foes[0].goo > 0);
    if (id === 9) assert.ok(ctx.foes[0].stop > 0);
    if (id === 8)
      assert.deepEqual(
        shots.map((s) => Math.sign(s.vx)),
        [-1, 1],
      );
    if (id === 10)
      assert.equal(new Set(shots.slice(0, 3).map((s) => s.vy)).size, 3);
    if (id === 11) assert.equal(m.hp, 65);
    if (id === 12)
      assert.deepEqual(
        shots.map((s) => floor - s.y),
        [53, 43, 53, 43, 53],
      );
    if (id === 13) assert.ok(m.inv > 0);
    press("KeyU");
    step(12);
    assert.equal(m.swing, 0);
    step(Math.ceil(m.skillCool / dt) + 1);
    assert.equal(AlienMoves.status(m, id).charge, 1);
    assert.deepEqual([hits, shots.map((s) => s.power)], specials[id]);
    press("KeyU");
    assert.equal(m.special, true);
  });
}

test("All 12 forms chain three attacks with distinct hits and reset on a break", () => {
  // Total power in each swing. Multiple projectiles are counted separately.
  const powers = {
    2: [5, 6, 9],
    3: [8, 7, 11],
    4: [4, 6, 7],
    5: [6, 6, 10],
    6: [6, 8, 8],
    7: [7, 6, 10],
    8: [8, 9, 16],
    9: [4, 6, 7],
    10: [3, 4, 6],
    11: [8, 7, 11],
    12: [5, 5, 7],
    13: [7, 6, 11],
  };
  assert.equal(Object.keys(AlienMoves.moves).length, 12);
  for (let id = 2; id <= 13; id++) {
    const { m, ctx, step, press, finish, hits, shots } = arena(id);
    for (let j = 1; j <= 3; j++) {
      ctx.foes = [target(m.x + 31)];
      hits.length = shots.length = 0;
      press("KeyJ");
      assert.equal(m.motion.combo, j);
      assert.equal(m.motion.special, false);
      finish();
      const power = [...hits, ...shots.map((s) => s.power)].reduce(
        (sum, p) => sum + p,
        0,
      );
      assert.equal(power, powers[id][j - 1], "form " + id + ", combo " + j);
    }
    step(32);
    assert.equal(AlienMoves.status(m, id).step, 0);
    press("KeyJ");
    assert.equal(m.combo, 1);
  }
});

test("A transformation clears the old chain and queued pulses, preserving shared recharge", () => {
  const { m, ctx, step, press, shots } = arena(12);
  press("KeyU");
  step(23);
  assert.equal(shots.length, 1);
  const remaining = m.skillCool;
  AlienMoves.reset(m);
  m.form = 3;
  m.dash = m.swing = m.cool = 0;
  ctx.foes.length = 0;
  press("KeyU");
  assert.equal(m.special, false);
  assert.equal(m.combo, 0);
  assert.ok(m.skillCool > 0 && m.skillCool < remaining);
  step(60);
  assert.equal(shots.length, 1);
  press("KeyJ");
  assert.equal(m.combo, 1);
});
test("Interrupted windups cost no charge. The watch suppresses special input", () => {
  const { m, press, step, hits } = arena(4);
  press("KeyU");
  step(4);
  m.flash = 0.25;
  step(36);
  assert.equal(hits.length, 0);
  assert.equal(m.skillCool, 0);
  window.Wrist = { active: true };
  try {
    press("KeyU");
  } finally {
    delete window.Wrist;
  }
  step(45);
  assert.equal(m.skillCool, 0);
  assert.equal(hits.length, 0);
});
test("Crystal Fault is directional, Solar Nova surrounds, and bosses resist disabling effects", () => {
  for (const id of [4, 5, 6, 9]) {
    const { m, ctx, press, finish } = arena(id);
    const rear = target(m.x - 80),
      boss = { ...target(m.x + 95), isBoss: true },
      hidden = { ...target(m.x + 40), hidden: true },
      far = target(m.x + 400);
    ctx.foes.push(rear, boss, hidden, far);
    press("KeyU");
    finish();
    assert.equal(rear.hp < 100, id !== 6);
    assert.ok(boss.hp < 100 && !boss.stop && !boss.goo);
    assert.equal(hidden.hp, 100);
    assert.equal(far.hp, 100);
  }
});
test("Attack rushes buffer a dodge, keep ground contact and never stack displacement", () => {
  for (const id of [2, 3, 7]) {
    const { m, step, press } = arena(id);
    press("KeyU");
    step(Math.floor((m.rate * 0.4) / dt) - 1);
    press("KeyL");
    let rushed = false,
      dodged = false;
    for (let i = 0; i < 70; i++) {
      assert.ok(
        !(m.dodge && m.dash),
        "Overlapping dodge and dash on form " + id,
      );
      rushed ||= m.dash > 0;
      dodged ||= m.dodge > 0;
      assert.equal(m.y, floor);
      assert.equal(m.ground, true);
      step();
    }
    assert.ok(rushed && dodged);
  }
});
