// Run with node --test tests/physics.test.cjs. No browser or Phaser required.
const test = require("node:test");
const assert = require("node:assert/strict");
global.window = {};
require("../game/world-physics.js");
const { body, cast, clearPath, fit, resolve, missions } = window.WorldPhysics;

const shape = { half: 10, height: 20 };
const rect = (x, y, r, h = 200, thin = false) => ({ x, y, r, h, thin });
const close = (value, expected) =>
  assert.ok(
    Math.abs(value - expected) < 1e-6,
    `${value} should equal ${expected}`,
  );

// A single simulation tick. Check the final pose independently of fit() so a
// shared bug in the overlap test cannot hide penetration from these tests.
function move(rects, x, y, vx, vy, options = {}, ground = false) {
  const bounds = { ...shape, ...options };
  const m = { x: x + vx, y: y + vy, vx, vy, ground };
  const hit = resolve(m, x, y, rects, bounds);
  assert.ok([m.x, m.y, m.vx, m.vy].every(Number.isFinite));
  for (const s of rects) {
    if (s.thin) continue;
    const overlapX =
      Math.min(s.r, m.x + bounds.half) - Math.max(s.x, m.x - bounds.half);
    const overlapY =
      Math.min(s.y + s.h, m.y) - Math.max(s.y, m.y - bounds.height);
    assert.ok(
      overlapX <= 1e-6 || overlapY <= 1e-6,
      `Body at (${m.x}, ${m.y}) penetrated ${JSON.stringify(s)}`,
    );
  }
  assert.equal(m.ground, !!hit.floor);
  return { ...m, ...hit };
}

test("All thirteen bodies stop on either face of a subpixel wall at high speed", () => {
  const wall = rect(803.125, 0, 803.126);
  for (let id = 1; id <= 13; id++) {
    const box = body(id);
    assert.ok(box.half > 0 && box.height > 0);
    for (const dir of [-1, 1]) {
      const from = dir > 0 ? 20 : 1600;
      const contact = dir > 0 ? wall.x - box.half : wall.r + box.half;
      const stop = move([wall], from, 90, dir * 9000, 0, box);
      close(stop.x, contact);
      assert.equal(stop.vx, 0);
      assert.equal(stop.wall, dir);
      assert.ok(stop.blocked);
      const held = move([wall], stop.x, stop.y, dir * 6, 0, box);
      close(held.x, contact);
      const away = move([wall], held.x, held.y, -dir * 6, 0, box);
      close(away.x, contact - dir * 6);
      assert.equal(away.wall, 0);
    }
  }
});

test("Diagonal impacts slide along the free axis and preserve its velocity", () => {
  const wall = rect(110, 0, 112);
  const slide = move([wall], 20, 40, 240, 96);
  assert.deepEqual([slide.x, slide.y, slide.vx, slide.vy], [100, 136, 0, 96]);
  const floor = rect(0, 120, 400);
  const land = move([floor], 20, 40, 180, 240);
  assert.deepEqual([land.x, land.y, land.vx, land.vy], [200, 120, 180, 0]);
  assert.equal(land.floor, floor);
  // Both swept axis ranges intersect the block, but at different times.
  const clear = move([rect(120, 100, 124)], 20, 130, 180, -100);
  assert.deepEqual([clear.x, clear.y, clear.blocked], [200, 30, false]);
});

test("Floor-first, wall-first and simultaneous corner contacts are order-independent", () => {
  const wall = rect(110, 0, 112, 120),
    floor = rect(-200, 120, 500);
  for (const surfaces of [
    [floor, wall],
    [wall, floor],
  ]) {
    for (const [dx, dy] of [
      [110, 180],
      [200, 100],
      [160, 160],
    ]) {
      const end = move(surfaces, 20, 40, dx, dy);
      assert.deepEqual(
        [end.x, end.y, end.wall, end.vx, end.vy],
        [100, 120, 1, 0, 0],
      );
      assert.equal(end.floor, floor);
    }
  }
});

test("A jump hits the underside of a solid, then falls away freely", () => {
  const roof = rect(20, 30, 180, 12);
  const up = move([roof], 70, 135, 34, -260);
  assert.deepEqual([up.y, up.vy, up.ceiling, up.ground], [62, 0, true, false]);
  close(up.x, 104);
  assert.equal(up.vx, 34);
  const down = move([roof], up.x, up.y, 0, 9);
  assert.deepEqual([down.y, down.vy, down.ceiling], [71, 9, false]);
});

test("Grounded movement crosses fractional seams in both directions without bouncing", () => {
  const left = rect(0, 100, 101),
    right = rect(100, 96.5, 300);
  const terrain = [right, left],
    legs = { step: 4, stick: 4 };
  let x = 65,
    y = left.y;
  for (let i = 0; i < 30; i++) {
    const dx = i % 2 ? -70 : 70;
    const end = move(terrain, x, y, dx, 0.4, legs, true);
    assert.equal(end.wall, 0);
    assert.equal(end.floor, dx > 0 ? right : left);
    assert.equal(end.vy, 0);
    close(end.x, x + dx);
    x = end.x;
    y = end.y;
  }
  const fall = move([left, rect(100, 105, 300)], 65, 100, 70, 0, legs, true);
  assert.equal(fall.ground, false);
  assert.equal(fall.y, 100);
});

test("Step-up requires a grounded actor, a small rise and enough headroom", () => {
  const floor = rect(0, 100, 100),
    step = rect(100, 96, 300);
  const options = { step: 4, stick: 4 };
  const walk = move([floor, step], 60, 100, 80, 0, options, true);
  assert.deepEqual([walk.x, walk.y, walk.ground], [140, 96, true]);
  for (const blocked of [
    move([floor, step], 60, 100, 80, -1, options, false),
    move([floor, step], 60, 100, 80, 0, { ...options, top: 97 }, true),
    move([floor, rect(100, 95.9, 300)], 60, 100, 80, 0, options, true),
    move([floor, step, rect(45, 20, 175, 58)], 60, 100, 80, 0, options, true),
  ]) {
    assert.equal(blocked.wall, 1);
    close(blocked.x, 90);
  }
});

test("Resizing uses the nearest legal pose or rejects a blocked transformation", () => {
  const wall = rect(100, 0, 170),
    floor = rect(0, 130, 220);
  const small = body(9),
    large = body(8);
  const x = wall.x - small.half,
    needed = large.half - small.half;
  const terrain = [wall, floor];
  assert.deepEqual(fit(x, 130, terrain, small, 0), { x, y: 130 });
  assert.equal(fit(x, 130, terrain, large, needed - 0.01), null);
  assert.deepEqual(fit(x, 130, terrain, large, needed), {
    x: 100 - large.half,
    y: 130,
  });
  const roof = rect(0, 0, 220, 67);
  assert.equal(fit(x, 130, [...terrain, roof], large, 13), null);
  assert.deepEqual(
    fit(x, 130, [...terrain, { ...roof, thin: true }], large, 13),
    { x: 100 - large.half, y: 130 },
  );
});

test("Growing under a corner may require a two-axis shift", () => {
  const terrain = [rect(100, 0, 160), rect(0, 0, 67, 62)];
  assert.deepEqual(fit(90, 130, terrain, body(8), 13), { x: 78, y: 132 });
  assert.equal(fit(90, 130, terrain, body(8), 12), null);
});

test("A transformation respects room limits even when no terrain overlaps", () => {
  const room = { ...shape, left: 22, right: 168, top: 64 };
  assert.deepEqual(fit(16, 64, [], room, 6), { x: 22, y: 64 });
  assert.equal(fit(16, 64, [], room, 5), null);
  assert.deepEqual(fit(171, 60, [], room, 5), { x: 168, y: 64 });
  assert.equal(fit(171, 60, [], room, 4.99), null);
});

test("Room boundaries cannot push a diagonal sweep back inside a wall or floor", () => {
  const box = { half: 5, height: 16, top: 64 };
  const jump = move([rect(100, 60, 112, 240)], 80, 67, 25, -18, box);
  assert.deepEqual(
    [jump.x, jump.y, jump.wall, jump.ceiling],
    [95, 64, 1, true],
  );
  for (const dir of [-1, 1]) {
    const room = { ...box, left: -110, right: 110 };
    const fall = move(
      [rect(-112, 100, 112)],
      dir * 109,
      90,
      dir * 21,
      20,
      room,
    );
    assert.deepEqual(
      [fall.x, fall.y, fall.wall, fall.ground],
      [dir * 110, 100, dir, true],
    );
  }
});

test("One-way decks catch downward crossings only, including fast diagonals", () => {
  const deck = rect(100, 80, 180, 12, true);
  const up = move([deck], 124, 135, 0, -105);
  assert.deepEqual([up.y, up.ceiling, up.ground], [30, false, false]);
  const down = move([deck], 50, 30, 120, 110);
  assert.equal(down.floor, deck);
  assert.deepEqual([down.x, down.y, down.vy], [170, 80, 0]);
  const tests = [
    move([deck], 145, 80, 0, 75, { oneWay: false }, true),
    move([deck], 145, 81, 0, 74),
    move([deck], 40, 78, 105, 77),
    move([deck], 90, 25, 0, 130),
  ];
  for (const pass of tests)
    assert.deepEqual([pass.y, pass.ground], [155, false]);
});

test("Shooting returns the first blocker, skips decks and allows grazing past corners", () => {
  const terrain = missions({
    blocks: [
      [80, 30, 1],
      [30, 30, 5],
    ],
    ledges: [[10, 30, 8]],
  });
  close(cast(terrain, 0, 40, 100, 40), 0.3);
  close(cast(terrain, 100, 40, 0, 40), 0.19);
  close(cast(terrain, 32, 0, 32, 100), 0.3);
  assert.equal(clearPath(terrain, 0, 40, 100, 40), false);
  assert.equal(clearPath(terrain, 0, 40, 29, 40), true);
  assert.equal(clearPath(terrain, 0, 30, 100, 30), true);
  assert.equal(clearPath(terrain, 30, 45, 0, 45), true);
  assert.equal(cast(terrain, 30, 45, 70, 45), 0);
  assert.equal(clearPath([rect(50, 50, 100)], 0, 100, 100, 0), true);
});

test("Long shots cannot tunnel through a subpixel barrier from either side", () => {
  const barrier = rect(100, 60, 100.001);
  close(cast([barrier], 0, 97, 2500, 97), barrier.x / 2500);
  close(cast([barrier], 2500, 97, 0, 97), (2500 - barrier.r) / 2500);
});
