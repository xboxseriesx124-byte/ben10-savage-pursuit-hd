/* Story events and assistance resolve on simulation time, independent of rendering. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
global.window = global;
global.Frontier = { sound() {} };
global.Wrist = { active: false };
require("../game/support.js");
const sim = (m, n, progress = 0, boss = false) => {
  for (let i = 0; i < n; i++)
    FamilyTeam.step(m, 1 / 60, progress, boss, () => {});
};
test("Both campaigns get one ward and one kit per attempt", () => {
  for (const bonus of [false, true])
    for (let index = 0; index < 6; index++) {
      const m = { hp: 61, x: 100, y: 200 };
      FamilyTeam.start(m, index, bonus, 358);
      assert.equal(FamilyTeam.intercept(m), false);
      m.hp = 60;
      assert.equal(FamilyTeam.intercept(m), true);
      assert.equal(m.team.call.who, "gwen");
      sim(m, 163);
      assert.equal(FamilyTeam.intercept(m), true);
      sim(m, 6);
      assert.equal(FamilyTeam.intercept(m), false);
      m.hp = 30;
      sim(m, 28);
      assert.equal(m.team.call.who, "max");
      assert.equal(m.hp, 30);
      sim(m, 36);
      assert.equal(m.hp, 60);
      m.hp = 25;
      sim(m, 125);
      assert.equal(m.hp, 25);
      FamilyTeam.start(m, index, bonus, 358);
      assert.equal(m.team.delivered, false);
      assert.equal(m.team.shieldUsed, false);
    }
});
test("No revival after a fatal fall during delivery", () => {
  const m = { hp: 19 };
  FamilyTeam.start(m, 0);
  sim(m, 23);
  m.hp = 0;
  sim(m, 100);
  assert.equal(m.hp, 0);
});
test("Plot beats follow the route, suppress repeats, and wait for the watch", () => {
  const m = { hp: 100, x: 90, y: 358 };
  FamilyTeam.start(m, 5, true, 358);
  Wrist.active = true;
  sim(m, 200);
  assert.equal(m.team.call, null);
  Wrist.active = false;
  sim(m, 2);
  assert.equal(m.team.call.who, "max");
  sim(m, 355);
  assert.equal(m.team.call, null);
  sim(m, 2, 0.51);
  assert.equal(m.team.call.who, "gwen");
  sim(m, 370, 0.14);
  assert.equal(m.team.call, null);
  sim(m, 1, 1, true);
  assert.match(m.team.call.one, /Dynamo/);
});
