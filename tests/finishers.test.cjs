const { test } = require("node:test");
const assert = require("node:assert/strict");
global.window = {};
require("../game/combat.js");
const { Combat } = window;
const ben = { id: 1, color: "#baff33" };
const enemy = { type: "minion", hp: 0, x: 165 };
const hero = () => ({ x: 100, y: 200, hp: 60, vx: 230, vy: -115, face: 1 });
test("A confirmed finisher holds the world state and emits one impact", () => {
  const m = hero(),
    audio = [];
  global.Frontier = { sound: (i) => audio.push(i) };
  Combat.hit(m, enemy, 1, ben, true);
  assert.equal(m.cinema.style, "melee");
  let frames = 0;
  while (Combat.advance(m, 1 / 60, true)) assert.ok(++frames < 60);
  assert.equal(frames, 49);
  assert.deepEqual(audio, [4, 11]);
  for (const [k, v] of Object.entries(hero())) assert.equal(m[k], v);
  Combat.hit(m, enemy, 1, ben, true);
  assert.equal(m.cinema, null);
  Combat.hit(m, { ...enemy, isBoss: true }, 1, { id: 7 }, true);
  assert.equal(m.cinema.style, "rush");
  assert.equal(m.cinema.boss, true);
  assert.equal(Combat.advance(m, 1 / 60, false), false);
  assert.equal(m.cinema, null);
});
test("Cut-ins honor effects settings, the dial, auto-fire and real HP loss", () => {
  for (const [data, fx, watch, prior] of [
    [{}, false, false, 1],
    [{}, true, true, 1],
    [{ autoAttack: true }, true, false, 1],
    [{}, true, false, 0],
  ]) {
    const m = { ...hero(), ...data };
    window.Wrist = { active: watch };
    Combat.hit(m, enemy, prior, ben, fx);
    assert.ok(!m.cinema);
  }
});
test("Nonlethal attacks count and bosses can trigger an energy finisher on auto-fire", () => {
  const m = { ...hero(), autoAttack: true };
  const target = { ...enemy, isBoss: true, hp: 4 };
  Combat.hit(m, target, 7, { id: 4 }, true);
  assert.equal(m.streak, 1);
  assert.ok(!m.cinema);
  Combat.hit(m, { ...target, hp: 0 }, 4, { id: 4 }, true);
  assert.equal(m.streak, 2);
  assert.equal(m.cinema.style, "energy");
});
test("Perfect dodge rewards one direct hit, never an ally, and requires an incoming attack", () => {
  global.Frontier = { sound: () => {} };
  const m = { ...hero(), precision: 0.11, inv: 0.34, dodge: 0.38 };
  assert.equal(Combat.bonus(m), 0);
  assert.ok(Combat.evade(m, () => {}));
  assert.ok(!Combat.evade(m, () => {}));
  assert.equal(Combat.bonus(m, "ally"), 0);
  assert.equal(Combat.bonus(m), 3);
  Combat.hit(m, { hp: 2 }, 6, ben, true);
  assert.equal(Combat.bonus(m), 0);
  assert.ok(!Combat.evade({ ...m, precision: 0.1, dodge: 0 }, () => {}));
});
