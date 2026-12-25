"""Replay untransformed Ben's four platform routes with combat isolated.

Each routes.json record gives the expected final x/y followed by horizontal
input ticks, jump tick, jump hold, reserved dodge tick and total segment ticks.
Position checks never set the hero's coordinates. A forward run must reach the
level exit and a return run must start the end scene before the pursuer arrives.
"""
import json
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = root / "game"
routes = json.loads(Path(__file__).with_name("routes.json").read_text())


def intercept(route):
    target = source / route.request.url.split("?")[0].removeprefix("http://localhost/")
    if not target.is_file() or not target.resolve().is_relative_to(source):
        return route.abort()
    if target.name in ("classic-forms.js", "remaster.js"):
        # No stomp bounces or texture uploads in this collision-only replay.
        text = target.read_text()
        old, new = {
            "classic-forms.js": ("const foes = collect().filter", "const foes = collect().filter(() => false).filter"),
            "remaster.js": ("worldArt?.draw(opts.hd, opts.fx);", "return;"),
        }[target.name]
        assert text.count(old) == (2 if target.name == "remaster.js" else 1)
        return route.fulfill(body=text.replace(old, new), content_type="application/javascript")
    return route.fulfill(path=target)


def simulate(browser, level):
    page = browser.new_page(viewport={"width": 800, "height": 550})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", intercept)
    save = dict(level=level, lives=4, x=0, y=0, score=0, extra=0,
                cards=[[1, 1, False]], foes=0, checkpoint=False)
    page.add_init_script("localStorage.setItem('pursuit.v1.save',JSON.stringify(" + json.dumps(save) + "));")
    page.goto("http://localhost/index.html")
    page.locator("#main [data-go=start]").click(timeout=45000)
    page.wait_for_function("TProject.Global.player?.action?.onground && !TProject.Global.pause")
    page.evaluate("window.game=Phaser.GAMES[0];game.raf.stop()")
    result = page.evaluate("""steps=>{
      const game=Phaser.GAMES[0], G=TProject.Global, a=G.player.action;

      if (Omnitrix.active || ClassicForms.id!==1) throw Error('Expected Ben without Master Control');
      const tick=()=>{G.invincible=true;game.updateLogic(1/60)};
      for(let i=0;i<8;i++)tick();
      const dir=G.level===3||G.level===6?-1:1;
      let ticks=0,gap=Infinity;
      for(const [x,y,run,j,hold,,time] of steps){
        for(let i=0;i<time;i++){
          const go=i<Math.abs(run)?dir*Math.sign(run):0;
          PursuitControls.touch("left",go===-1);
          PursuitControls.touch("right",go===1);
          PursuitControls.touch("up",i===j||i<hold);
          tick();
          if(G.bossReturn) gap=Math.min(gap,G.bossReturn.mGpx.x-a.x);
          ticks++;
          if(G.actionEndEscene||G.levelChanging) return {
            exit:G.levelChanging,cut:!!G.actionEndEscene,ticks,x:a.x,gap
          };
        }
        if(Math.abs(a.x-x)>12 || Math.abs(a.y-y)>14)
          throw Error('Expected '+[x,y]+' at tick '+ticks+' but got '+[a.x,a.y]);
      }
      throw Error('Route never reached exit');
    }""", routes[str(level)])
    assert not errors, errors
    if level in (1, 4):
        assert result["exit"], result
    else:
        assert result["cut"] and result["gap"] > 0, result
    print("Stage", level, result, flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                    args=["--disable-webgl"])
        for level in (1, 3, 4, 6):
            simulate(browser, level)
        browser.close()
