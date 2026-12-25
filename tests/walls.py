"""Run the real player against the level 1 gate with all 13 forms.
The simulation runs at exactly 60 ticks per second, independent of rendering."""
from campaign import page, key, ev, errors, b
from pathlib import Path
import os
def snap(n):
    if os.getenv('SNAPSHOTS'):
        root = Path('qa/verified')
        root.mkdir(exist_ok=True,parents=True)
        page.screenshot(path=root/(n+'.png'))
ev('''()=>{
  game.raf.stop();
  window.frames=(n)=>{
    for(let i=0;i<n;i++)game.updateLogic(1/60);
    game.updateRender(1/60);
    return [A().x,A().y,ClassicForms.id, G.playerEnergyLife]
  };
}''')
ev('frames(174)')
snap('home')
ev('G.game.updateEnergyLife(60-G.playerEnergyLife);frames(1); G.player.hit(); frames(31)')
assert ev('G.playerEnergyLife')==60
snap('magic')
ev('G.player.hit();frames(152)')
assert ev('G.playerEnergyLife')==60
ev('G.player.hit();frames(68)')
assert ev('G.playerEnergyLife')==50
ev('G.game.updateEnergyLife(-20); frames(24)')
snap('max')
ev('frames(17)')
snap('kit')
assert ev('frames(29)[3]')==60
ev('G.game.updateEnergyLife(-30); frames(120)')
assert ev('G.playerEnergyLife')==30
print('One shield, one heal, no duplicate assists', flush=True)
ev('G.game.updateEnergyLife(70);hop(8400,1120.6);frames(18)')
key.down('d')
for n,ident in zip("0123456789qer",[1,4,3,2,5,6,7,8,9,10,11,12,13]):
    key.press(n)
    ev('frames(40)')
    assert ev('ClassicForms.id')==ident,(ident,ev('S()'))
    if ident in (1,3,7,13):
        key.press('l' if ident==1 else 'j')
        ev('frames(21)')
    edge=ev(f"8479.25-WorldPhysics.body({ident}).half")
    assert abs(ev("A().x")-edge)<.01,(ident,edge,ev('S()'))
    assert ev('A().onground && Math.abs(A().y-1120.6)<.01')
    if ident in (1,7,8):snap('wall'+str(ident))
    print('Gate holds',ident, edge,flush=True)
key.up("d")
key.press("0")
ev('frames(45)')
key.press("w")
values = ev('Array.from({length:100},()=>frames(1)[1])')
assert abs(min(values) - (925.55+54)) < .01, min(values)
assert ev('A().onground')
print("Low ceiling and landing OK",flush=True)
assert not errors,errors
b.close()
