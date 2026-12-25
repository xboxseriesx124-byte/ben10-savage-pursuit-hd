"""Offline campaign smoke test. Stage positions and boss damage are advanced to exercise transitions."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, shutil
chromium = os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("chromium-browser")
import sys,time
p=sync_playwright().start()
b=p.chromium.launch(executable_path=chromium,headless=True,args=['--autoplay-policy=no-user-gesture-required','--disable-webgl'])
page=b.new_page(viewport={'width':900,'height':600},device_scale_factor=1)
errors=[]
def err(e):
 if len(errors)<5: print("ERROR",e,e.stack)
 errors.append(str(e))
page.on('pageerror',err)
page.on('console',lambda m: print(m.type,m.text[:180]) if m.type=='error' else None)
page.on('response',lambda r:print('http',r.status,r.url) if r.status>=400 else None)
root=Path(__file__).resolve().parents[1]/'game'
def local(route):
 target=root / route.request.url.split('?')[0].removeprefix('http://localhost/')
 if target.is_file() and target.resolve().is_relative_to(root): route.fulfill(path=target)
 else: route.abort()
page.route('**/*',local)
page.goto('http://localhost/index.html')
ev=page.evaluate
ms=page.wait_for_timeout
key=page.keyboard
def show(m):
 print(m,ev("S()"))
def expect(c,timeout=42000):
 try: page.wait_for_function(c,timeout=timeout)
 except Exception:
  show("failure "+c)
  page.screenshot(path='qa-error.png');raise
page.locator('#main [data-go=start]').click(timeout=35000)
ev('''() => {
 window.G=TProject.Global
 window.game=Phaser.GAMES[0]
 window.A=()=>G.player.action
 window.save=()=>JSON.parse(localStorage.getItem('pursuit.v1.save'))
 window.S=()=>{let a=G.player?.action;return {can:G.playerActiveChange,temp:G.playerTemp,alive:G.playerAlive,collision:G.mode_collision,keyCb:!!game.input.keyboard.onDownCallback,enabled:PursuitControls.enabled,change:G.activePanelChange,state:a?.state,game:game.state.current,level:G.level,form:G.activePlayer,menu:game.paused,pause:G.pause,anim:G.player?.currentAnimName,x:a?.x,y:a?.y,ground:a?.onground,exit:G.levelChanging,boss:G.boss?.health,bossState:G.boss?.action?.mState,piece:G.pieceModulator?.state,chase:G.actionEndEscene?.state,clock:Math.round(Remaster.clock.now),save:save()?.level}}
 window.hop=(x,y)=>{const a=A(); a.x=x;a.y=y;a.moveWorld()}
}''')
expect('G.player && A().onground && !G.pause')
show('started')
def boss(level):
 expect(f'G.level==={level} && !G.pause && !G.levelChanging && G.boss && A().onground')
 show('boss room')
 expect('G.boss.gpx.getX()<540')
 show('before key 1')
 ev("""()=>{let me=TProject.BaseGame.instance, old=me.onKeyDown; me.onKeyDown=function(e){window.last=[e.keyCode,e.repeat,S()];old.call(this,e)}}""")
 key.press('1')
 print("sent",ev('window.last'))
 show('after key 1')
 expect('G.activePlayer===4 && !G.pause')
 key.down('j');expect('ClassicForms.projectileCount>0');key.up('j')
 expect('!A().shooting && G.boss.isCollisionActive() && !G.boss.isInvincible() && !ClassicForms.projectileCount')
 show('boss started')
 ev('G.boss.gpx.setPosition(295,G.level===2?280:110);G.boss.processHit(G.DAMAGE_TOTAL,0,0)')
 assert ev('G.boss.health===0')
 show('boss defeat')
 expect('G.pieceModulator && !G.boss && G.activePlayer===1')
 show('pickup')
 ev("hop(G.pieceModulator.mGpx.x+10,352)")
 expect('G.pieceModulator.state===5')
 show('modulator')
 expect('G.pieceModulator.state===2')
 ev('G.player._x=-95')
 expect('G.pieceModulator.state===4')
 show('boss returns')
 ev('G.pieceModulator.mGpxBoss.x=-140')
 expect(f'G.level==={level+1} && !G.pause && !G.levelChanging && A().onground')
 show('chase')
def chase(level):
 key.press('2');expect('G.activePlayer===3 && !G.pause')
 key.down('j');expect('A().mSpecial')
 ev('hop(90,1125)')
 expect('G.actionEndEscene')
 show("chase cutscene")
 ev('G.bossReturn.mGpx.x=340')
 expect('G.actionEndEscene.state===4')
 show("chase attack")
 key.up("j")
 ev("G.actionEndEscene.mGpxShoot.x=355")
 if level==3:
  expect("document.querySelector('button[data-go=advance]')")
  show("halfway")
  page.locator("button[data-go=advance]").click()
  expect("G.level===4 && !G.levelChanging && !G.pause && A().onground")
  show("second stage")
  key.press('4');expect('G.activePlayer===5 && !G.pause')
  key.press('0');expect('G.activePlayer===1 && !G.pause')
 else:
  expect('game.state.current==="Win"')
  show('WIN')
if __name__=='__main__':
 key.down('d');expect('A().x>175');key.up('d')
 key.press('w');expect('A().jumping')
 key.press('Escape');expect('game.paused')
 now=ev('Remaster.clock.now');ms(300);assert ev('Remaster.clock.now')==now
 key.press('Escape');expect('!game.paused && A().onground')
 print('pause passed')
 ev('hop(G.world.width-110,968)')
 boss(2)
 chase(3)
 expect("!G.panel || !G.panel.exists || G.panel.alpha<=0.01")
 ms(500)
 ev('hop(G.world.width-110,960)')
 boss(5)
 chase(6)
 expect("Omnitrix.unlocked && !Omnitrix.active")
 page.locator('button[data-go=expedition]').click()
 expect("Frontier.mode==='map'")
 ms(550)
 Path("qa").mkdir(exist_ok=True)
 page.screenshot(path="qa/sector2.jpg")
 assert len(errors)==0,errors[:5]
 print("FULL FLOW PASSED")
 b.close()
