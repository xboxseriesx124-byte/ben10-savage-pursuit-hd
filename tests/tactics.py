"""Compare enemy warnings with actual campaign projectile angles on a scrolling map."""
from campaign import page, ev, errors, b

try:
    ev("game.raf.stop()")
    page.wait_for_timeout(50)
    report = ev("""() => {
      const P=TProject, cell=G.world.screenClips.find(c=>c.mGpx);
      const x=460-G.world._x-cell.mGpx.x;
      const y=227-G.world._y-cell.mGpx.y;
      const bat=new P.clsEnemyAerial(cell.mGpx,"mc_enemy_bat01",2,1,x+100,y,100,80,1);
      const worm=new P.clsEnemyHorWait(cell.mGpx,"mc_enemy_worm02",x,y+58,1,1,100,250);
      const shots=G.game.mzBulletsEnemy, base=G.TIMER;
      const canvas=document.getElementById('fx').getContext('2d');
      let warning=[];
      const rotate=canvas.rotate.bind(canvas);
      canvas.rotate=a=>{warning.push(-a*180/Math.PI);rotate(a)};
      for(const c of G.world.screenClips)c._emenys=[];
      cell._emenys=[bat,worm];
      function frame(dt) {
        G.TIMER=base+dt;
        bat.update();
        worm.update();
        warning=[];
        Tactics.tick(G);
        return warning;
      }
      G.player._x=170;
      G.player._y=334;
      G.player.action.dx=3.5;
      G.player.action.dy=0;
      G.player.action.onground=true;
      frame(0);
      const tracking=frame(300);
      G.player._x=225;
      const lock=frame(525);
      G.pause=true;
      frame(525);
      G.pause=false;
      G.player._x=126;
      G.player._y=224;
      G.world._x-=20;
      const after=frame(915);
      const early=shots.length;
      frame(985);
      const first=shots.map(b=>b.mAngleDir);
      const wormLock=frame(1200);
      G.player._y=350;
      const second=frame(1590);
      frame(1640);
      const last=shots.slice(first.length).map(b=>b.mAngleDir);
      return {tracking,lock,after,early,first,wormLock,second,last};
    }""")
    assert report["early"] == 0 and len(report["lock"]) == 3, report
    assert report["tracking"] != report["lock"] == report["after"], report
    assert len(report["wormLock"]) == 1 and report["wormLock"] == report["second"], report
    for a, b1 in [("lock", "first"), ("wormLock", "last")]:
        assert len(report[a]) == len(report[b1]), report
        assert all(abs(x-y) < 1e-6 for x,y in zip(report[a],report[b1])), report
    assert not errors, errors
    print("Bat and worm aiming, target lock, pause, camera movement and staggered shots passed")
finally:
    b.close()
