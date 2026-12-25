"""Run real Operation Mutant combat without player input, at 60 ticks per second."""
from playwright.sync_api import sync_playwright

from mutantes import chromium, root


# Inject the test runner into the served copy only. The simulation, enemy factory,
# projectile sweeps, damage callbacks and support timers all come from the game.
SCENARIOS = r"""
window.testSquad = () => {
  const check = (ok, reason) => {
    if (!ok) throw new Error(reason);
  };
  function ticks(n) {
    for (let i = 0; i < n; i++) update(1/60);
  }
  function fresh() {
    start(0);
    foes.length = 0;
    me.x = 179;
    ticks(60);
    return me.team;
  }
  function targets() {
    // Hold the threats still so any lost HP must come from the two allies.
    const guard = create("guard", 306, 0);
    const wasp = create("wasp", 349, 235);
    guard.rest = wasp.rest = 60;
    foes.push(guard, wasp);
    return [guard, wasp];
  }

  const support = fresh();
  me.hp = 60;
  damage(30, 415);
  check(me.hp === 60 && support.shieldUsed && support.shield > 0, "Gwen did not intercept");
  ticks(120);
  damage(30, 415);
  check(me.hp === 60, "Gwen's shield expired early");
  ticks(60);
  damage(30, 415);
  ticks(12);
  check(me.hp === 30 && support.kit > 0 && support.delivered, "Max did not start delivery");
  ticks(60);
  check(me.hp === 60 && !support.kit, "Max did not heal 30 HP");
  damage(30, 415);
  ticks(110);
  check(me.hp === 30 && !support.shield && !support.kit, "Shield or kit repeated");

  const team = fresh();
  check(!team.shieldUsed && !team.delivered, "New attempt did not restore support");
  check(team.allies?.length === 2, "Expected two companions");
  const gwen = team.allies.find(a => a.who === "gwen");
  const max = team.allies.find(a => a.who === "max");
  check(gwen && max, "Expected Gwen and Grandpa Max");
  const [ground, air] = targets();
  const fired = {gwen: [], max: []};
  let split = false, paused = false;
  for (let frame = 0; frame < 480; frame++) {
    const before = team.allies.map(a => a.shots);
    ticks(1);
    if (gwen.target === air && max.target === ground) split = true;
    team.allies.forEach((a, i) => {
      const shotsBefore = before[i];
      if (shotsBefore === a.shots) return;
      check(a.shots === shotsBefore + 1 && a.cool > 0, a.who + " invalid shot counter or cooldown");
      // Cooldown starts at windup. Compare the spacing of consecutive releases.
      const frames = fired[a.who];
      if (frames.length) {
        const interval = frame - frames[frames.length-1];
        check(interval >= a.rate*60 - 1e-6, a.who + " fired during cooldown");
      }
      frames.push(frame);
    });
    if (!paused && team.bolts.length) {
      const snapshot = () => JSON.stringify([
        t, team.time, ground.hp, air.hp,
        team.allies.map(a => [a.x,a.y,a.shots,a.hits,a.mode,a.cool]),
        team.bolts.map(b => [b.x,b.y]),
      ]);
      const beforePause = snapshot();
      pause();
      ticks(90);
      check(mode === "pause" && beforePause === snapshot(), "Pause advanced squad combat");
      resume();
      paused = true;
    }
    if (gwen.hits >= 2 && max.hits >= 2) break;
  }
  check(paused, "No projectile was available to test pause");
  check(split, "Gwen and Max did not independently acquire airborne and ground threats");
  check(air.hp < air.max && ground.hp < ground.max, "Both enemies must take damage");
  for (const a of team.allies) {
    const frames = fired[a.who];
    check(a.hits >= 2 && frames.length >= 2, a.who + " did not land two shots");
  }

  // An enemy falling in the middle of a volley must never retain a target lock.
  if (air.hp > 0) strike(air, air.hp, lime);
  ticks(30);
  check(team.allies.every(a => a.target !== air), "Dead enemy retained a target lock");

  // On level ground Gwen should prefer the attack that is already winding up.
  const warned = fresh();
  const near = create("guard", 299, 0);
  const charging = create("guard", 365, 0);
  state(charging, "windup", 2);
  foes.push(near, charging);
  ticks(1);
  check(warned.allies.find(a => a.who === "gwen").target === charging, "Gwen ignored a windup");
  check(warned.allies.find(a => a.who === "max").target === near, "Max ignored a close threat");

  // Repeat the airborne and ground encounter with a solid barrier in the way.
  const blocked = fresh();
  const enemies = targets();
  const wall = {x: 277, y: 0, r: 286, h: 358, thin: false};
  surfaces.push(wall);
  ticks(300);
  check(blocked.allies.every(a => !a.shots && a.x < wall.x), "Ally passed or fired through the wall");
  check(enemies.every(e => e.hp === e.max), "Damage through a wall");
  surfaces.pop();
  for (let frame = 0; frame < 180 && !blocked.bolts.length; frame++) ticks(1);
  check(blocked.bolts.length && blocked.bolts.every(b => b.x < wall.x), "No open firing lane");
  surfaces.push(wall);
  ticks(180);
  check(!blocked.bolts.length && enemies.every(e => e.hp === e.max), "A bolt crossed a new barrier");

  // Enter the actual arena. The allies can help but cannot trigger victory.
  function arenaFight() {
    fresh();
    me.x = arena + 228;
    ticks(1);
    check(battle && boss && boss.isBoss, "Boss encounter did not start");
    boss.rest = 60;
    boss.x = me.x + 165;
  }
  arenaFight();
  ticks(32 * 60);
  const chip = boss.max - boss.hp;
  check(chip === Math.floor(boss.max / 4), "Unexpected squad damage cap: " + chip);
  arenaFight();
  for (let frame = 0; frame < 480 && boss.hp === boss.max; frame++) ticks(1);
  check(boss.hp < boss.max, "Allies did not engage the boss");
  boss.hp = 1;
  ticks(300);
  check(boss.hp === 1 && !wonAt && mode === "play", "Allies finished the boss");
  strike(boss, 1, lime);
  check(wonAt && boss.state === "dead", "Player could not finish the boss");
  return {fired, hits: [gwen.hits, max.hits], boss: boss.type, chip, maxHP: boss.max};
};
"""


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=chromium,
            args=["--autoplay-policy=no-user-gesture-required", "--disable-webgl"],
        )
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def intercept(route):
            file = root / route.request.url.split("?")[0].removeprefix("http://localhost/")
            if not file.resolve().is_relative_to(root) or not file.is_file():
                route.abort()
            elif file.name == "frontier.js":
                source = file.read_text()
                marker = "window.Frontier ="
                assert source.count(marker) == 1
                route.fulfill(
                    body=source.replace(marker, SCENARIOS + marker),
                    content_type="text/javascript",
                )
            else:
                route.fulfill(path=file)

        page.route("**/*", intercept)
        page.goto("http://localhost/index.html")
        page.wait_for_function("Phaser.GAMES[0]?.state.current === 'MainMenu'")
        page.evaluate("Frontier.open(Phaser.GAMES[0], {fx:false, autoFire:false}, ()=>{}, ()=>{})")
        page.wait_for_function("Frontier.mode === 'map'")
        results = page.evaluate("testSquad()")
        assert not errors, errors[:5]
        print("Squad combat, targeting, pause, walls, assistance and boss protection passed", results)
        browser.close()


if __name__ == "__main__":
    run()
