// Run with node --test tests/omni.test.cjs. No browser or dependency required.
const test = require("node:test");
const assert = require("node:assert/strict");
global.window = {};
require("../game/alien-moves.js");
require("../game/omni.js");
const { Omni } = window;
const dt = 1 / 60;
const foe = (x, y = 310) => ({ x, y, h: 64, w: 42, hp: 100 });
function scene(id = 1, { flatFloor = false } = {}) {
  const m = {
    form: 0,
    x: 300,
    y: 310,
    face: 1,
    ground: true,
    vx: 0,
    vy: 0,
    hp: 100,
  };
  const f = {
    id,
    speed: 250,
    jump: 548,
    damage: 3,
    reach: id === 1 ? 57 : undefined,
    rate: id === 7 ? 0.55 : 0.39,
    color: "#fff",
  };
  const shots = [],
    hits = [],
    held = new Set(),
    taps = new Set();
  const ctx = {
    left: 0,
    right: 1300,
    forms: [f],
    foes: [],
    tap: (...keys) => keys.some((k) => taps.has(k)),
    pressed: (...keys) => keys.some((k) => held.has(k)),
    shoot: (...args) => shots.push(args),
    strike: (e) => hits.push(e),
    burst() {},
    shake() {},
    sound() {},
  };
  function step(count = 1) {
    for (let i = 0; i < count; i++) {
      const oldX = m.x;
      Omni.move(m, dt, ctx);
      taps.clear();
      // The two game modes resolve contact before sampling the animation.
      if (m.ground || (flatFloor && m.y >= 310 && m.vy >= 0)) {
        m.ground = true;
        m.y = 310;
        m.vy = 0;
      }
      Omni.animate(m, ctx.forms[m.form], oldX, dt);
    }
  }
  return { m, shots, hits, held, taps, ctx, step };
}

test("Ben rolls in either direction, then punches once from a buffered tap", () => {
  for (const sign of [-1, 1]) {
    const { m, ctx, hits, held, taps, step } = scene();
    const start = m.x;
    const target = foe(start + sign * 145);
    ctx.foes = [target];
    held.add(sign < 0 ? "KeyA" : "KeyD");
    taps.add("KeyL");
    taps.add("KeyJ");
    step();
    assert.equal(m.motion.roll, 0);
    assert.equal(m.face, sign);
    assert.ok(m.inv > 0);
    let progress = -1;
    for (let i = 0; i < 30 && m.rolling; i++) {
      assert.ok(m.motion.roll > progress && m.motion.roll <= 1);
      assert.equal(m.motion.phase, 0);
      assert.equal(m.swing, 0);
      assert.equal(hits.length, 0);
      assert.ok(m.vx * sign > 0);
      progress = m.motion.roll;
      step();
    }
    assert.ok(progress > 0.9 && !m.rolling);
    assert.equal(m.motion.roll, null);
    assert.equal(m.inv, 0);
    assert.ok(Omni.dodgeReady(m) < 1);
    assert.ok((m.x - start) * sign > 90 && (m.x - start) * sign < 120);
    step(30);
    assert.deepEqual(hits, [target]);
    assert.equal(Omni.dodgeReady(m), 1);
  }
});

test("Jumping, changing forms or leaving the ground clears a roll without refunding it", () => {
  for (const action of ["jump", "transform", "edge"]) {
    const { m, taps, ctx, step } = scene();
    taps.add("ShiftLeft");
    step(6);
    assert.ok(m.motion.roll > 0);
    if (action === "jump") taps.add("KeyK");
    if (action === "transform") {
      Omni.cancelRoll(m);
      assert.equal(m.motion.roll, null);
      ctx.forms[0].id = 4;
    }
    if (action === "edge") m.ground = false;
    step();
    assert.equal(m.rolling, false);
    assert.equal(m.motion.roll, null);
    assert.equal(m.dodge, 0);
    assert.ok(Omni.dodgeReady(m) < 1);
    if (action === "jump") assert.equal(m.motion.state, "jump");
    if (action === "edge") assert.equal(m.motion.state, "fall");
  }
});

test("Ben dodges in midair and aliens dodge on the ground without playing a roll", () => {
  for (let id = 1; id <= 13; id++) {
    const { m, taps, step } = scene(id);
    if (id === 1) taps.add("KeyW");
    taps.add("ShiftRight");
    step();
    assert.ok(m.dodge > 0 && !m.rolling);
    assert.equal(m.airDodge, id === 1);
    assert.equal(m.motion.roll, null);
    step(10);
    assert.equal(m.dodge, 0);
  }
});

test("Heatblast's stride follows distance through shots, retreat and a wall stop", () => {
  const { m, ctx, held, shots, step } = scene(4);
  const start = m.x;
  ctx.foes = [foe(560)];
  held.add("KeyJ");
  held.add("ArrowRight");
  for (let i = 0; i < 65; i++) {
    if (i === 30) {
      held.delete("ArrowRight");
      held.add("ArrowLeft");
    }
    step();
    assert.equal(m.face, 1);
    assert.ok(m.swing > 0);
    const radians = ((m.x - start) * 2 * Math.PI) / 96;
    assert.ok(Math.abs(m.motion.phase - radians) < 1e-8);
    assert.ok(m.motion.speed >= 0 && m.motion.speed <= 1);
    if (Math.abs(m.vx) > 2) assert.equal(m.motion.state, "move");
  }
  assert.ok(shots.length >= 3 && m.x < start);
  ctx.left = m.x;
  const phase = m.motion.phase;
  step(30);
  assert.equal(m.motion.phase, phase);
  assert.equal(m.motion.state, "idle");
  assert.equal(m.motion.speed, 0);
  assert.ok(shots.length >= 4);
});

test("Firing through a jump preserves stride, blends through the apex and lands once", () => {
  const { m, held, taps, shots, step } = scene(4, { flatFloor: true });
  held.add("KeyD");
  held.add("Space");
  step(12);
  const phase = m.motion.phase;
  const shotsAtTakeoff = shots.length;
  const ascent = [],
    descent = [],
    landing = [];
  taps.add("ArrowUp");
  for (let i = 0; i < 65; i++) {
    step();
    const { state, speed, airQ, apex, landing: compression } = m.motion;
    assert.ok(m.swing > 0);
    if (m.ground) {
      if (!landing.length) assert.ok(shots.length >= shotsAtTakeoff + 2);
      assert.equal(state, "move");
      assert.equal(apex, 0);
      assert.equal(airQ, 0);
      landing.push(compression);
      continue;
    }
    assert.equal(landing.length, 0);
    assert.equal(state, m.vy < 0 ? "jump" : "fall");
    assert.equal(m.motion.phase, phase);
    assert.equal(speed, 0);
    assert.equal(compression, 0);
    assert.ok(airQ >= 0 && airQ <= 1 && apex >= 0 && apex <= 1);
    const track = state === "jump" ? ascent : descent;
    if (track.length) assert.ok(airQ > track.at(-1).airQ);
    track.push({ airQ, apex });
  }
  assert.ok(ascent.length > 20 && descent.length > 20);
  assert.equal(ascent[0].apex, 0);
  assert.ok(ascent.at(-1).apex > 0.9 && descent[0].apex > 0.9);
  assert.equal(descent.at(-1).apex, 0);
  const peak = Math.max(...landing);
  assert.ok(peak > 0.9 && peak <= 1 && landing[0] < peak);
  assert.equal(landing.at(-1), 0);
  assert.ok(m.motion.phase > phase);
});

test("Ben and every alien take the same stride at 30, 60 and 120 fps", () => {
  for (let id = 1; id <= 13; id++) {
    const phases = [30, 60, 120].map((fps) => {
      const { m, ctx } = scene(id);
      const f = ctx.forms[0];
      // Hold distance constant so frame rate is the only variable.
      for (let i = 0; i < fps; i++) {
        const oldX = m.x;
        m.x += 125 / fps;
        const motion = Omni.animate(m, f, oldX, 1 / fps);
        assert.equal(motion.state, "move");
        assert.ok(Math.abs(motion.speed - 0.5) < 1e-8);
      }
      return m.motion.phase;
    });
    assert.ok(phases[0] > 0);
    assert.ok(phases.every((angle) => Math.abs(angle - phases[0]) < 1e-8));
  }
});

test("The live watch interrupts manual and automatic fire without stopping movement", () => {
  for (const autoFire of [false, true]) {
    const { m, ctx, held, shots, step } = scene(4);
    ctx.foes = [foe(640)];
    ctx.autoFire = autoFire;
    held.add("KeyD");
    if (!autoFire) held.add("KeyJ");
    step(3);
    assert.ok(m.swing > 0 && !m.fired);
    const phase = m.motion.phase;
    window.Wrist = { active: true };
    try {
      step(30);
      assert.equal(m.swing, 0);
      assert.equal(shots.length, 0);
      assert.ok(m.motion.phase > phase && m.motion.state === "move");
    } finally {
      delete window.Wrist;
    }
    step(12);
    assert.equal(shots.length, 1);
  }
});

test("A sustained shot tracks the same target while retreating until it disappears", () => {
  const { m, ctx, held, shots, step } = scene(4);
  const first = foe(465),
    second = foe(56);
  ctx.foes.push(first, second);
  step();
  held.add("ArrowLeft");
  held.add("KeyJ");
  step(26);
  assert.ok(m.x < 220 && m.face === 1);
  assert.equal(m.lock, first);
  assert.ok(shots[0][2] > 0);
  first.hp = 0;
  step();
  assert.equal(m.face, -1);
  assert.equal(m.lock, second);
  second.hidden = true;
  step();
  assert.equal(m.lock, null);
});

test("Projectiles lead moving targets from both directions", () => {
  for (const sign of [-1, 1]) {
    const { m, ctx, held, shots, step } = scene(12);
    const e = foe(300 + sign * 180, 250);
    ctx.foes.push(e);
    held.add("KeyJ");
    while (!shots.length && e.y > 180) {
      e.y -= dt * 80;
      step();
    }
    const [x, y, vx, vy] = shots[0];
    const flight = (e.x - x) / vx;
    assert.equal(m.face, sign);
    assert.ok(flight > 0);
    assert.ok(Math.abs(y + flight * vy - (e.y - e.h * 0.46 - 80 * flight)) < 1);
  }
});

test("Auto fire only triggers for visible targets and only for ranged forms", () => {
  for (let i = 1; i <= 13; i++) {
    const { ctx, shots, step, m, hits } = scene(i);
    ctx.foes = [foe(240)];
    step(26);
    assert.equal(shots.length, 0);
    ctx.autoFire = true;
    ctx.viewLeft = 270;
    step(26);
    assert.equal(shots.length, 0);
    ctx.viewLeft = 0;
    step(18);
    const ranged = [4, 6, 9, 10, 12].includes(i);
    assert.equal(shots.length, i === 6 ? 3 : ranged ? 1 : 0);
    if (ranged) assert.equal(m.face, -1);
    assert.equal(hits.length, 0);
  }
});

test("Auto fire cancels a lost lock, but a short manual tap still shoots", () => {
  const { ctx, step, shots, taps, m } = scene(4);
  ctx.autoFire = true;
  ctx.foes = [foe(420)];
  step(2);
  ctx.foes.length = 0;
  step(12);
  assert.equal(shots.length, 0);
  m.change = 0.32;
  taps.add("Space");
  step(54);
  assert.equal(shots.length, 1);
});

test("Melee assist covers rear blind spot and favors a target ahead", () => {
  for (const front of [false, true]) {
    const { m, ctx, hits, taps, step } = scene();
    const a = foe(251),
      b = foe(350);
    ctx.foes = [a, foe(315, 100)];
    if (front) ctx.foes.push(b);
    taps.add("KeyJ");
    step(18);
    assert.deepEqual(hits, [front ? b : a]);
    assert.equal(m.face, front ? 1 : -1);
  }
});

test("A directional dodge avoids damage briefly, respects cooldown and stops at the boundary", () => {
  const { m, ctx, held, taps, hits, step } = scene(4);
  assert.equal(Omni.dodgeReady(m), 1);
  ctx.foes = [foe(258)];
  held.add("KeyA");
  taps.add("KeyL");
  step();
  assert.ok(m.inv >= 0.19 && m.vx < 0);
  assert.equal(Omni.dodgeReady(m), 0);
  held.clear();
  held.add("KeyD");
  taps.add("ShiftRight");
  step(4);
  assert.ok(m.vx < 0);
  held.clear();
  step(12);
  assert.equal(m.inv, 0);
  assert.ok(m.x < 245 && m.x > 200);
  assert.equal(hits.length, 0);
  step(32);
  assert.equal(Omni.dodgeReady(m), 1);
  ctx.left = m.x - 3;
  held.add("ArrowLeft");
  taps.add("ShiftLeft");
  step(4);
  assert.equal(m.x, ctx.left);
});

test("Dodge changes neither gravity nor flight budget and is restricted to once per jump", () => {
  const { m, held, taps, step } = scene(10);
  m.ground = false;
  m.vy = 20;
  m.fly = 0.25;
  held.add("KeyW");
  taps.add("KeyL");
  step(53);
  assert.ok(m.fly <= 0 && m.vy > 0);
  assert.ok(Omni.dodgeReady(m) < 1);
  taps.add("KeyL");
  step();
  assert.equal(m.dodge, 0);
  m.ground = true;
  step();
  assert.ok(m.dodge > 0);
});

test("XLR8 attack and dodge each run exactly once, without stacking", () => {
  for (const delay of [0, 4, 13]) {
    const { m, taps, step } = scene(7);
    taps.add("KeyJ");
    let rush = 0,
      dodge = 0;
    for (let i = 0; i < 42; i++) {
      if (i === delay) taps.add("KeyL");
      step();
      if (m.dodge) dodge++;
      if (m.dash) rush++;
      assert.ok(!(m.dodge && m.dash));
    }
    assert.ok(dodge >= 9 && dodge <= 10);
    assert.ok(rush >= 12 && rush <= 13);
  }
});

test("A jump tap survives a landing, a late input off an edge and cannot cause a double jump", () => {
  const { m, taps, step } = scene();
  m.ground = false;
  taps.add("ArrowUp");
  step(7);
  assert.ok(m.vy > 0);
  m.ground = true;
  step();
  assert.ok(m.vy < 0);
  const speed = m.vy;
  taps.add("KeyK");
  step(2);
  assert.ok(m.vy > speed);
  step(55);
  assert.ok(m.vy > 0);
  m.ground = true;
  step();
  m.ground = false;
  step(5);
  taps.add("KeyW");
  step();
  assert.ok(m.vy < 0);
});

test("Master Control grants exactly one extra jump and halves dodge recovery", () => {
  window.Omnitrix = { active: true };
  try {
    const { m, step, taps } = scene();
    taps.add("KeyK");
    step(23);
    assert.ok(!m.ground && m.vy > -100);
    taps.add("KeyK");
    step();
    assert.ok(m.vy < -400 && !m.extraJump);
    step(19);
    const v = m.vy;
    taps.add("KeyK");
    step();
    assert.ok(m.vy > v);
    step(13); // Let the buffered tap expire before landing.
    m.ground = true;
    step();
    assert.ok(m.extraJump);
    taps.add("KeyL");
    step();
    assert.equal(m.dodgeCool, 0.39);
    step(24);
    assert.equal(Omni.dodgeReady(m), 1);
  } finally {
    delete window.Omnitrix;
  }
});

test("Ben chains jab, cross and uppercut, then resets after a break", () => {
  const { ctx, m, held, step } = scene();
  ctx.foes.push(foe(346));
  const events = [];
  ctx.strike = (_, damage) => events.push([m.combo, damage, m.airStrike]);
  held.add("KeyJ");
  step(50);
  assert.deepEqual(events, [
    [1, 3, false],
    [2, 3, false],
    [3, 5, false],
  ]);
  assert.equal(m.motion.combo, 3);
  held.clear();
  step(42);
  held.add("KeyJ");
  step(8);
  assert.deepEqual(events.at(-1), [1, 3, false]);
});

test("An airborne punch has its own pose and interrupts the ground chain", () => {
  const { ctx, m, taps, step } = scene();
  const target = foe(351, 254);
  ctx.foes.push(target);
  let hit = 0;
  ctx.strike = (_, damage) => (hit += damage);
  taps.add("KeyK");
  taps.add("KeyJ");
  step(8);
  assert.equal(m.motion.airStrike, true);
  assert.equal(m.combo, 0);
  assert.equal(hit, 4);
});

test("Aim favors a forward windup and drops obsolete lead after a reversal", () => {
  const { ctx, m, step, held } = scene(4);
  const close = foe(399),
    danger = foe(440),
    rear = foe(275);
  rear.warning = danger.warning = true;
  danger.aimX = 155;
  ctx.foes.push(close, danger, rear);
  step();
  assert.equal(m.lock, danger);
  held.add("KeyJ");
  danger.warning = false;
  danger.aimX = -144;
  step();
  assert.equal(m.targetVX, -144);
  assert.equal(m.lock, danger);
  ctx.foes.splice(1, 1);
  step();
  assert.equal(m.lock, close);
});

test("An advancing fist can connect late without double damage or replaying its sound", () => {
  const { ctx, m, taps, step, hits } = scene();
  let count = 0;
  ctx.sound = () => count++;
  const foeLate = foe(400);
  ctx.foes.push(foeLate);
  taps.add("KeyJ");
  step(7);
  assert.equal(m.fired, true);
  assert.equal(hits.length, 0);
  foeLate.x = 355;
  step(12);
  assert.deepEqual(hits, [foeLate]);
  assert.equal(count, 1);
});
