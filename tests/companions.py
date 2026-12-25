"""Check Gwen and Max on four campaign routes and all six Operation Mutant maps.

Run with python3 tests/companions.py. Set ESCORT_TRACE=1 to save the sampled
world positions and contact diagnostics under qa/escort for local inspection.
"""
import json
import math
import os
import shutil

from playwright.sync_api import sync_playwright

from traversal import intercept, root, routes

# Observe the real movement and contacts in the same frame, before a moving
# platform advances or the engine unloads the cell containing a follower.
HOOK = """() => {
  window.game=Phaser.GAMES[0];
  game.raf.stop();
  const original = FamilyTeam.step, G=TProject.Global;
  const names=['gwen','max'];
  const probe=window.escortProbe={samples:[], routes:[], team:null, previous:null};
  FamilyTeam.step=function(m,dt,progress,arena,burst,ctx) {
    const result=original.apply(this,arguments);
    const team=m.team;
    if (team.bossRoom) return result;
    if (team.mutant && probe.team && probe.team.index!==team.index) {
      probe.routes.push(probe.samples);
      probe.samples=[];
      probe.previous=probe.team;
      probe.team=null;
    }
    if(!team.allies || team.allies.length!==2) throw Error('Expected two companions');
    if (team.index!==(team.mutant ? probe.routes.length : G.level-1)) throw Error('Wrong team stage');
    if (probe.team && team!==probe.team) throw Error('Team restarted during a route');
    if (probe.previous && (team===probe.previous || team.allies.some(
      ally=>probe.previous.allies.includes(ally)))) throw Error('Ally state leaked across stages');
    probe.team=team;
    // During a level change, Ben can spawn above the floor. Allies are
    // assigned their first safe position when his feet touch down.
    if (!probe.samples.length && !m.ground && team.allies.some(a=>a.x==null)) return result;
    const samples = names.map(who=>{
      const a=team.allies.find(a=>a.who===who);
      if (!a) throw Error('Missing '+who);
      const {x,y,vx,vy,ground,face,mode,regroup,rescues,half,height}=a;
      if (![x,y,vx,vy,regroup,rescues,half,height].every(Number.isFinite)
         || half<=0 || height<=0 || Math.abs(face)!==1) throw Error('Invalid '+who+' body');
      let support=false, embedded=null;
      if (!(regroup>0)) for (const s of ctx.surfaces) {
        if (x+half<=s.x+1e-4 || x-half>=s.r-1e-4) continue;
        if (Math.abs(s.y-y)<0.5) support=true;
        if (!s.thin && y>s.y+.01 && y-height<s.y+s.h-.01)
          embedded=[s.x,s.y,s.r,s.h];
      }
      return {x,y,vx,vy,ground,face,mode,regroup,rescues,support,embedded,shots:a.shots,hits:a.hits};
    });
    probe.samples.push({x:m.x,y:m.y,gwen:samples[0],max:samples[1]});
    return result;
  };
}"""

REPLAY = """steps => {
  const G=TProject.Global, a=G.player.action, dir=G.bossReturn?-1:1;
  const tick=()=>{G.invincible=true;game.updateLogic(1/60)};
  if (Omnitrix.active || ClassicForms.id!==1) throw Error('Expected Ben');
  for(let i=0;i<8;i++) tick();
  let time=0;
  for (const [x,y,run,j,hold,,duration] of steps) {
    for (let i=0;i<duration;i++) {
      const go=i<Math.abs(run)?dir*Math.sign(run):0;
      PursuitControls.touch('left',go<0);
      PursuitControls.touch('right',go>0);
      PursuitControls.touch('up',i===j || i<hold);
      tick();
      time++;
      if (G.actionEndEscene || G.levelChanging) {
        if (dir<0 ? !G.actionEndEscene : !G.levelChanging) throw Error('Wrong exit');
        if (escortProbe.samples.length<time-2) throw Error('Missing escort ticks');
        return JSON.stringify(escortProbe.samples);
      }
    }
    if (Math.abs(a.x-x)>12 || Math.abs(a.y-y)>14)
      throw Error('Route diverged at tick '+time+' near '+[a.x,a.y]);
  }
  throw Error('Route never reached exit');
}"""


def simulate(browser, level):
    page = browser.new_page(viewport={"width": 800, "height": 550})
    page_errors = []
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.route("**/*", intercept)
    # Enter the second chapter from a running first chapter once, so a
    # fresh browser page cannot mask actors reused across level changes.
    save = dict(level=1 if level == 4 else level, lives=4, x=0, y=0, score=0, extra=0,
                cards=[[1, 1, False]], foes=0, checkpoint=False)
    page.add_init_script("localStorage.setItem('pursuit.v1.save',JSON.stringify(" + json.dumps(save) + "));")
    page.goto("http://localhost/index.html")
    page.locator("#main [data-go=start]").click(timeout=45000)
    page.wait_for_function("TProject.Global.player?.action?.onground && !TProject.Global.pause")
    page.evaluate(HOOK)
    if level == 4:
        page.evaluate("""() => {
          const G=TProject.Global,p=escortProbe;
          PursuitControls.touch('right',true);
          for(let i=0;i<300;i++) {
            G.invincible=true;
            PursuitControls.touch('up',i===100);
            game.updateLogic(1/60);
          }
          PursuitControls.touch('right',false);
          if (p.samples.length<295 || G.player.action.x<1000) throw Error('First stage did not run');
          for (const name of ['gwen','max']) {
            const frames=p.samples.map(f=>f[name]);
            const airborne=frames.findIndex(a=>!a.ground && a.vy < -80);
            if (airborne<0 || !frames.slice(airborne+1).some(a=>a.ground)
                || frames.some(a=>a.rescues || a.embedded || (a.ground&&!a.support)))
              throw Error(name+' missed the first jump or landing');
          }
          p.previous=p.team;
          p.team=null;
          p.samples=[];
          G.level=4;
          game.state.start('BaseGame',true);
          game.raf.start();
        }""")
        page.wait_for_function("""() => {
          const G=TProject.Global;
          return G.world?.mMapName==='level_02' && G.player?.action?.onground && !G.pause;
        }""")
        page.evaluate("game.raf.stop()")
    samples = json.loads(page.evaluate(REPLAY, routes[str(level)]))
    page.close()
    assert not page_errors, page_errors
    trace(f"stage-{level}", samples)
    return samples


def trace(name, samples):
    if os.getenv("ESCORT_TRACE"):
        target = root / "qa" / "escort"
        target.mkdir(exist_ok=True, parents=True)
        (target / f"{name}.json").write_text(json.dumps(samples))


def missions(browser):
    # Use the same combat and key inputs as tests/mutantes.py. These routes
    # include enemy knockback, firing and the transition into the boss arena.
    def serve(route):
        if route.request.url.split("?")[0] != "http://localhost/frontier.js":
            return intercept(route)
        script = (root / "game" / "frontier.js").read_text()
        pos = script.index("window.Frontier =")
        hooks = """window.QA={start,update,keyDown,world,held,taps,
          get state(){return {me,lv,boss,battle,mode,t,score,respawn,arena,loot,progress}}};"""
        route.fulfill(body=script[:pos]+hooks+script[pos:], content_type="application/javascript")

    page = browser.new_page(viewport={"width": 1152, "height": 648})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", serve)
    page.goto("http://localhost/index.html")
    page.wait_for_function('Phaser.GAMES[0]?.state.current==="MainMenu"')
    page.evaluate("Frontier.open(Phaser.GAMES[0],{fx:true,hd:true},()=>{},()=>{})")
    page.wait_for_function('Frontier.mode==="map"')
    page.evaluate(HOOK)
    reports = page.evaluate((root / "tests" / "bot.js").read_text(), "KeyE")
    runs = json.loads(page.evaluate("JSON.stringify([...escortProbe.routes,escortProbe.samples])"))
    page.close()
    assert not errors, errors
    assert len(runs) == len(reports) == 6
    for i, (report, samples) in enumerate(zip(reports, runs), 1):
        assert report["mode"] == "win", report
        print(f"Mission {i} cleared, {report['dna']}/3 DNA", flush=True)
        trace(f"mission-{i}", samples)
        yield report["map"], samples


def assess(samples, level, who):
    assert len(samples) >= 300, (level, "insufficient ticks", len(samples))
    previous = None
    jumps = lands = near = early = hidden = off = max_off = 0
    distances, errors = [], {}
    in_jump = False
    last_rescues = 0
    mission = isinstance(level, str)
    direction = -1 if level in (3, 6) else 1
    for tick, sample in enumerate(samples):
        a = sample[who]
        distance = math.hypot(a["x"] - sample["x"], a["y"] - sample["y"])

        def fail(issue):
            errors.setdefault(issue, (tick, round(sample["x"]), a))

        if tick == 0 and (a["rescues"] or distance > 250):
            fail("spawn")
        if not last_rescues <= a["rescues"] <= last_rescues + 1:
            fail("rescue counter")
        last_rescues = a["rescues"]
        if a["regroup"] > 0:
            hidden += 1
            previous = None
            in_jump = False
        else:
            if a["embedded"]:
                fail("inside solid")
            if a["ground"] and not a["support"]:
                fail("unsupported")
            if previous:
                step = math.hypot(a["x"] - previous["x"], a["y"] - previous["y"])
                # Compare positions in world coordinates. Leave room for
                # foot placement adjustments and moving-platform transport.
                speed = max(math.hypot(s["vx"], s["vy"]) for s in (a, previous))
                if step > max(24, speed / 60 + 10):
                    fail("visible warp")
                if a["vy"] < -80 and previous["vy"] >= 0 and not a["ground"]:
                    jumps += 1
                    in_jump = True
                if in_jump and a["ground"]:
                    lands += 1
                    in_jump = False
            elif tick and distance < 30:
                fail("reappeared on Ben")
            distances.append(distance)
            previous = a
        if a["regroup"] <= 0 and distance < 310:
            near += 1
            early += int(tick < 300)
            off = 0
        else:
            off += 1
            max_off = max(off, max_off)

    count = len(samples)
    last = samples[-1][who]
    rescues = last["rescues"]
    progress = direction * (samples[299][who]["x"] - samples[0][who]["x"])
    p95 = round(sorted(distances)[int(len(distances) * .95)]) if distances else None
    print(f"Stage {level} {who} | {count} ticks, near {near/count:.1%}, P95 {p95}px, "
          f"longest gap {max_off} ticks, hidden {hidden}, rescues {rescues}, "
          f"jumps/landings {jumps}/{lands}, first 300 ticks near {early} and ran {progress:.0f}px",
          flush=True)
    # Campaign replays have at least 26 jump inputs. The missions are
    # shorter. A follower may choose a shortcut or finish while in the air.
    required = 5 if mission else 12
    if jumps < required or lands < required:
        errors["insufficient jumping"] = jumps, lands
    if near < count * .90 or max_off > 150 or hidden > count * .05:
        errors["lost contact"] = near, count, max_off, hidden
    if early < 220 or progress < 600:
        errors["slow start"] = early, progress
    if mission and not last["shots"]:
        errors["no supporting fire"] = who
    if rescues > 3:
        errors["too many rescues"] = rescues
    return errors


def runs(browser):
    for level in (1, 3, 4, 6):
        yield level, simulate(browser, level)
    yield from missions(browser)


if __name__ == "__main__":
    failures = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                    args=["--disable-webgl"])
        for stage, run in runs(browser):
            for name in ("gwen", "max"):
                issues = assess(run, stage, name)
                if issues:
                    failures[stage, name] = issues
                    print("Issues", stage, name, issues, flush=True)
        browser.close()
    assert not failures, failures
