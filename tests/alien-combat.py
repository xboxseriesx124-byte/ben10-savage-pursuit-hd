"""Exercise real keyboard input, combat timers and renders at 60 Hz in both modes.

Run with python3 tests/alien-combat.py. The browser loads the local game through
an offline route. Only the test copy exposes the clocks and the active hero.
"""
from playwright.sync_api import sync_playwright
from mutantes import chromium, root

# Sample only the four impact poses per form. Advancing the game clock separately
# keeps scenery upload time from determining whether a short input is seen.
BRIDGES = {
    "classic-forms.js": (
        "window.ClassicForms =",
        """window.testStory = {
          get actor(){return hero},
          step(){Phaser.GAMES[0].updateLogic(1/60)},
          paint(){tick(false)}
        };""",
    ),
    "frontier.js": (
        "window.Frontier =",
        """window.testBonus = {
          get actor(){return me},
          init(){start(0);foes.length=0;},
          step(){update(1/60);taps.clear()},
          paint(){world()}
        };""",
    ),
    "remaster.js": (
        "update.call(this);",
        "if(window.testFast){update.call(this);return;}",
    ),
}


def intercept(route):
    target = root / route.request.url.split("?")[0].removeprefix("http://localhost/")
    if not target.is_file() or not target.resolve().is_relative_to(root):
        return route.abort()
    if target.name not in BRIDGES:
        return route.fulfill(path=target)
    text = target.read_text()
    marker, bridge = BRIDGES[target.name]
    assert text.count(marker) == 1
    text = text.replace(marker, bridge + marker)
    if target.name == "frontier.js":
        text = text.replace("requestAnimationFrame(frame)", "void 0")
    return route.fulfill(body=text, content_type="text/javascript")


CHECK = r"""
({ story, slot }) => {
  const g = TProject.Global,
    api = story ? ClassicForms : Frontier;
  const scene = story ? testStory : testBonus;
  const f = Frontier.forms[slot],
    spec = AlienMoves.moves[f.id],
    label = (story ? "Campaign" : "Mutant") + " " + f.name;
  function ensure(ok, msg) {
    if (!ok) throw Error(label + " / " + msg);
  }
  const press = (letter, down) =>
    window.dispatchEvent(
      new KeyboardEvent(down ? "keydown" : "keyup", {
        key: letter.toLowerCase(),
        code: "Key" + letter,
        keyCode: letter.charCodeAt(0),
        bubbles: true,
      }),
    );
  if (!story) scene.init();
  const m = scene.actor;
  const spawn = story ? 100 : 78;
  // A small flat starting area isolates the moves. Re-center after lunges so
  // the next move cannot fall into a pit. Enemy combat has its own replay.
  const step = () => {
    m.x = spawn;
    if (story) g.player.action.x = spawn;
    scene.step();
  };
  const until = (predicate, n, job) => {
    for (let i = 0; i < n && !predicate(); i++) step();
    ensure(
      predicate(),
      job +
        " " +
        JSON.stringify([m.form, m.combo, m.cool, m.special, m.skillCool]),
    );
  };
  if (story) ClassicForms.choose(slot);
  else Frontier.equip(slot);
  until(() => m.form === slot && !m.cool && !m.change, 60, "change form");
  ensure(api.skill.id === f.id && api.skill.name === spec.name, "skill label");
  const samples = new Set();
  const paint = (combo, special) => {
    window.seenPose = null;
    scene.paint();
    const pose = window.seenPose;
    ensure(
      pose &&
        pose.id === f.id &&
        pose.combo === combo &&
        pose.special === special,
      "attack pose expected " +
        combo +
        " got " +
        JSON.stringify(pose, ["id", "combo", "special", "progress"]),
    );
    ensure(pose.progress > 0 && pose.progress < 1, "animation time");
    samples.add(pose.snapshot);
  };
  press("J", true);
  for (let n = 1; n <= 3; n++) {
    until(() => m.combo === n && m.fired, 80, "normal " + n);
    ensure(!m.special && api.skill.step === n, "chain counter");
    paint(n, false);
  }
  press("J", false);
  until(() => !m.cool && !m.dash, 70, "recovery");
  press("U", true);
  press("U", false);
  step();
  ensure(m.special && api.skill.active && !m.combo, "special key");
  until(() => m.movePulse === 1, 60, "first release");
  ensure(
    api.skill.time > 0 && api.skill.charge < 0.05,
    "cooldown starts on release",
  );
  paint(0, true);
  ensure(samples.size === 4, "expected four distinct rendered poses");
  until(() => !m.special, 70, "special end");
  ensure(m.movePulse === spec.beats.length, "special event count");
  const left = api.skill.time;
  ensure(left > 0 && left < spec.recharge, "timer progression");
  press("U", true);
  step();
  ensure(!m.special && !m.skillBuffer, "cannot recast early");
  until(() => !m.skillCool, 450, "cooldown end");
  for (let j = 0; j < 8; j++) step();
  ensure(
    !m.special && !m.swing && api.skill.charge === 1,
    "holding U cannot recast",
  );
  press("U", false);
  return label + " / " + spec.name + " / " + m.movePulse + " release(s)";
}
"""

# Capture the exact arguments going into a real attack draw. Repaint that same
# pose against a clean background at fixed time so camera or particles cannot
# account for the difference between animations.
PROBE = r"""
() => {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  for (const letter of "ABCDE") {
    const name = "paintSet" + letter,
      draw = window[name];
    window[name] = function (c, id, t, state, progress, motion) {
      const result = draw.apply(this, arguments);
      if (state === "attack" && motion) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 220, 144);
        ctx.translate(86, 124);
        draw(ctx, id, 2, state, 0.4, {
          combo: motion.combo,
          special: motion.special,
          ground: true,
          alert: true,
          hp: 100,
          lookY: 0,
          state: "idle",
          phase: 0,
          speed: 0,
          apex: 0,
          landing: 0,
        });
        window.seenPose = {
          id,
          combo: motion.combo,
          special: motion.special,
          progress,
          snapshot: canvas.toDataURL(),
        };
      }
      return result;
    };
  }
}
"""


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chromium, args=["--disable-webgl"])
        for story in (True, False):
            page = b.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.route("**/*", intercept)
            page.goto("http://localhost/index.html")
            page.wait_for_function("Phaser.GAMES[0]?.state.current==='MainMenu'")
            if story:
                page.locator("#main [data-go=start]").click()
                page.wait_for_function("Remaster.playable && testStory.actor?.ground")
            else:
                page.evaluate(
                    "Frontier.open(Phaser.GAMES[0],{fx:true,autoFire:false},()=>{},()=>{})"
                )
                page.wait_for_function("Frontier.mode==='map'")
            page.evaluate("Phaser.GAMES[0].raf.stop();window.testFast=true")
            page.evaluate(PROBE)
            for slot in range(1, 13):
                result = page.evaluate(CHECK, {"story": story, "slot": slot})
                print(result, flush=True)
            assert not errors, errors[:5]
            page.close()
        b.close()


if __name__ == "__main__":
    run()
