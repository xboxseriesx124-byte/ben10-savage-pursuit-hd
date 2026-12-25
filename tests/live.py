"""Verify motion tracks with the live touch controls, in both modes."""
import mobile as m
m.load(832,384,2)
def check_dock(mode):
    # The live dial must stay inside the HUD row, clear of life and pause.
    box = m.ev("""mode=>{
      const rect=q=>document.querySelector(q).getBoundingClientRect(),
        stage=rect(mode==='story'?'#view':'#frontier'), live=rect('#liveWatch'),
        left=mode==='story'?rect('#status').right:stage.x+stage.width*220/768,
        right=mode==='story'?rect('#points button').left:stage.x+stage.width*719/768;
      return [live.x-left,right-live.right,(live.bottom-stage.y)/stage.height,
        Array.from(document.querySelectorAll('#liveWatch strong,#liveWatch small')).every(el=>el.scrollWidth<=el.clientWidth+1)];
    }""",mode)
    assert box[0]>=0 and box[1]>=0 and box[2]<.16 and box[3],box

try:
    m.ev("""()=>{window.framesSeen=[];
      for (const id of ['paintBen','paintSetA','paintSetB','paintSetC','paintSetD','paintSetE']) {
        const draw=window[id];window[id]=function(...args){
          const motion=args[5];if(motion){
             const human=id==='paintBen';
             framesSeen.push({form:human?1:args[1],pose:args[human?2:3],...motion,watch:motion.watch?.stage});
          }
          return draw.apply(this,args)
        }
      }
    }""")
    m.tap('#footer [data-go=skins]')
    m.tap("#looks [data-go=look3]")
    m.tap('#close')
    m.tap('#main [data-go=start]')
    m.wait('Remaster.playable && A().onground && !document.querySelector("#pad").hidden')
    m.ms(220)
    m.btn("dodge").tap()
    m.wait('framesSeen.some(f=>f.roll>.15)')
    m.snap('roll')
    m.wait("framesSeen.some(f=>f.roll>.8)")
    m.wait("framesSeen.at(-1).roll==null")
    m.btn("watch").tap()
    m.wait("Wrist.stage==='select' && !g.paused")
    m.ms(150)
    m.snap('live1')
    m.tap('[data-live=next]')
    m.tap('[data-live=next]')
    m.wait("Wrist.selected===5")
    check_dock("story")
    m.snap('live2')
    for w,h in [(640,360),(568,320),(824,618),(832,384)]:
        m.page.set_viewport_size({"width":w,"height":h})
        m.ms(105)
        check_dock("story")
    # Hold movement while opening the dial, jumping, and activating it.
    right, jump, hit, confirm=[m.center(el) for el in (m.btn('right'),m.btn('jump'),m.btn('attack'),m.page.locator('[data-live=confirm]'))]
    m.touch('Start',right)
    m.wait("framesSeen.some(f=>f.watch==='select'&&f.state==='move')")
    m.touch('Start',right,jump)
    m.wait("framesSeen.some(f=>f.watch==='select'&&f.state==='jump')")
    check_dock("story")
    m.snap("liveJump")
    m.touch('End')
    m.touch('Start',right)
    m.touch('Start',right,confirm)
    assert m.ev('PursuitControls.pressed("ArrowRight")')
    m.touch("End")
    m.wait("framesSeen.some(f=>f.watch==='slam')")
    m.snap("liveSlam")
    m.wait('ClassicForms.id===6 && Wrist.red')
    m.snap("liveRed")
    m.wait('!Wrist.red && A().onground')
    m.touch("Start",right)
    m.touch("Start",right,hit)
    m.wait("framesSeen.some(f=>f.form===6 && f.state==='move' && f.pose==='attack')")
    m.touch("Move",right,[hit[0],hit[1]-72])
    for st in ['jump','fall']:
        m.wait(f"framesSeen.some(f=>f.form===6 && f.state==='{st}' && f.pose==='attack')")
    m.touch("End")
    m.wait("framesSeen.some(f=>f.form===6 && f.landing>.03)")
    m.wait('A().onground&&!A().shooting&&Math.abs(A().dx)<.01')
    m.snap('liveEnd')
    m.tap('#view [data-go=pause]')
    m.tap('#content [data-go=home]')
    m.tap('#main [data-go=frontier]')
    m.wait('Frontier.mode==="map"')
    m.ms(150)
    m.card(126,212)
    m.wait('Frontier.mode==="play" && !document.querySelector("#pad").hidden')
    m.btn("watch").tap()
    m.wait("Wrist.stage==='select'")
    check_dock("mutant")
    m.snap("liveMutant")
    steer=m.center(m.btn('right'))
    m.touch('Start',steer)
    m.touch('Start',steer,m.center(m.page.locator('[data-live=confirm]')))
    m.touch("End")
    m.wait('Frontier.form===0 && Wrist.red')
    m.snap('liveExtra')
    m.btn("watch").tap()
    m.wait("Wrist.stage==='select'")
    m.tap('[data-live=confirm]')
    m.wait('Frontier.form===1 && !Wrist.active')
    assert not m.errors, m.errors
    print("Live turn, strike, recharge, roll and motion tracks passed")
except Exception:
    m.snap('liveFail')
    print(m.ev('[Wrist.stage, Wrist.selected, ClassicForms.id, window.framesSeen?.slice(-2)]'))
    raise
finally:
    m.browser.close()
