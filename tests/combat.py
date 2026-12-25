"""Position the camera and player for repeatable encounters. Attack, targeting,
contact, jump, damage, transformation and recoil are handled by the game."""
from campaign import page, key, ev, ms, expect, errors, b

expect("A().onground")
assert abs(ev("A().y")-1124.95)<1
key.press("k")
expect("A().jumping")
key.press("z")
expect("Wrist.stage==='select' && !game.paused", 3000)
initial = ev("Wrist.selected")
key.press("e")
expect(f"Wrist.selected!=={initial} && ClassicForms.id===1", 3000)
key.press("q")
expect(f"Wrist.selected==={initial} && ClassicForms.id===1", 3000)
key.press("Tab")
expect("Frontier.mode==='choose' && game.paused && !Wrist.active", 3000)
key.press("5")
expect("Frontier.mode==='closed' && ClassicForms.id===6 && !game.paused")
expect("A().onground")
for k,identifier in zip("123456789qer0",[4,3,2,5,6,7,8,9,10,11,12,13,1]):
 key.press(k)
 expect(f"ClassicForms.id==={identifier}",3500)
 ms(55)
print("Jump selection and all 12 forms OK",flush=True)
ev("hop(706,1125)")
expect("G.world.screenClips.some(s=>s._emenys.length)")
ev("""()=>{
 const e=G.world.screenClips.flatMap(s=>s._emenys)[0], a=A();
 a.x=e.mParent.x+e.mGpx.x;
 a.y=e.mParent.y+e.mGpx.y-71;
 a.onground=false;
 a.moveWorld()
}""")
expect("ClassicForms.stomps===1 && A().dy<0",3500)
assert ev('G.playerEnergyLife===100 && G.enemiesDie>=1')
print("Stomp, enemy damage and bounce with no health loss OK",flush=True)
ev("G.level=4; game.state.start('BaseGame',true)")
expect("G.level===4 && G.world?.mMapName==='level_02' && A().onground")
key.press('e')
ev("hop(425,1123)")
expect("ClassicForms.target==='minion'")
key.down("j")
expect("ClassicForms.projectileCount>0")
expect("G.enemiesDie>=1")
key.down('d')
x=ev('A().x')
key.press('w')
expect(f"A().x>{x}+33 && A().jumping && A().shooting")
key.up('j')
key.up('d')
print("Aerial targeting and attacks in motion OK",flush=True)
assert not errors,errors[:2]
b.close()
