from playwright.sync_api import sync_playwright
from pathlib import Path
import os, shutil
chromium = os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("chromium-browser")
import re
import json
root=Path(__file__).resolve().parents[1]/'game'
def run(style):
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=chromium,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-webgl'])
  page=b.new_page(viewport=dict(width=1152,height=648))
  page.on('console',lambda m:print('CONSOLE:',m.text[:160]) if m.type=='error' else None)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   f=root/r.request.url.split('?')[0][len('http://localhost/'):].lstrip('/')
   if f.name=='frontier.js':
    source=f.read_text()
    match=re.search(r'window\.Frontier\s*=',source)
    assert match
    hooks='window.QA={start,update,keyDown,world,held,taps,forms,get state(){return {me,lv,boss,foes,battle,mode,t,score,respawn,arena,loot,progress,shots}}};'
    r.fulfill(body=source[:match.start()]+hooks+source[match.start():],content_type='text/javascript')
   elif f.is_file() and f.resolve().is_relative_to(root):r.fulfill(path=f)
   else:r.abort()
  page.route('**/*',route)
  page.goto('http://localhost/index.html')
  page.wait_for_function('Phaser.GAMES[0] && Phaser.GAMES[0].state.current==="MainMenu"')
  page.evaluate('window.g=Phaser.GAMES[0]')
  page.evaluate('Frontier.open(g,{fx:true,hd:true},()=>{},()=>{})')
  page.wait_for_function('Frontier.mode==="map"')
  data=page.evaluate(Path(__file__).with_name('bot.js').read_text(),style)
  Path('results.json').write_text(json.dumps(data,indent=2,ensure_ascii=False))
  for stage in data:
   assert stage['mode']=='win' and stage['dna']==3 and stage['bossPhases']==[1,2,3],stage
   print(stage['map'],stage['mode'],stage['score'],flush=True)
  assert page.evaluate('Omnitrix.dna===18 && Omnitrix.unlocked && !Omnitrix.active')
  page.screenshot(path='final.png')
  assert not errors, errors[:5]
  b.close()
if __name__=='__main__':run('KeyE')
