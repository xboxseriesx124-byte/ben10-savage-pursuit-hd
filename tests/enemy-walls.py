"""Exercise actual campaign spawn points and patrols in a stopped Phaser frame."""
from campaign import ev, b, errors, expect


def enter(level):
    ev(f"G.level={level}; game.state.start('BaseGame',true); game.raf.start()")
    name = {2: 'level_01_boss', 4: 'level_02', 5: 'level_02_boss'}[level]
    expect(f"G.level==={level} && G.world?.mMapName==='{name}' && !G.pause && !G.levelChanging && A().onground")
    ev('game.raf.stop()')


def patrols():
    return ev("""() => {
      const P=TProject, rects=WorldPhysics.campaign(G);
      const level = G.world.mMapName, monsters = [], errors = [], counts = {};
      for (const [key, data] of Object.entries(P.BaseGame.mapDataArray)) {
        if (!data.action || !key.startsWith('mc_screen_' + level + '_')) continue;
        const [col, row] = key.split('_').slice(-2).map(Number);
        const cell = new P.clsScreen(level, col, row);
        for (const e of cell._emenys) {
          monsters.push([e, col, row]);
          counts[e.mClip]=(counts[e.mClip]||0)+1;
        }
      }
      // Sweep right into a vertical wall and a cliff at much higher speeds
      // than normal. The original patrol limits alone cannot stop these.
      if (G.level===1) {
        const wall = new P.clsScreen(level, 6, 4), cliff = new P.clsScreen(level, 10, 4);
        const rodent = new P.clsEnemyHorizontal(wall.mGpx,"mc_enemy_hamsters02",175,100,380,1,350);
        const worm = new P.clsEnemyHorWait(cliff.mGpx,"mc_enemy_worm02",185,320,430,1,300,200);
        const shoot = (x, speed, angle=0) => {
          const shot = new P.clsBulletEnemy("mc_enemy_worm02_bullet",
            wall.mGpx.x+x, wall.mGpx.y+70, speed, G.SHOOT_NORMAL, 1, angle, 490, 1);
          shot.update();
          const dead = shot.state===G.ST_KILL;
          if (!dead) shot.free();
          return dead;
        };
        if (!shoot(360,4) || !shoot(180,345) || shoot(180,4) || shoot(360,4,180))
          errors.push(["shot crossed a wall or was blocked in open air"]);
        rodent.update();
        worm.update();
        if (Math.abs(rodent.mGpx.x - (389.95-43))>.01 || rodent.speed>=0)
          errors.push(["wall",rodent.mGpx.x,rodent.speed]);
        if (Math.abs(worm.mGpx.x - (372-36))>.01 || worm.speed>0)
          errors.push(["cliff",worm.mGpx.x,worm.speed]);
      }
      const seen = new Set(), coverage = {}, leapers = new Set();
      // Keep the player outside contact range and exercise the entire stage,
      // including distant cells. Use the native state machines and ellipses.
      G.world._x = -30000;
      for(let i=0;i<720;i++) {
        G.TIMER+=17;
        for(const [e,col,row] of monsters) {
          if(seen.has(e)) continue;
          if(e instanceof P.clsEnemyAquatic) {
            // Put the target in range for an ambush through the bridge.
            G.world._x = 270 - e.mParent.x - e.mGpx.x;
            G.world._y = -e.mParent.y;
            G.player._x = 270 + Math.sign(e.speed)*85;
            G.player._y = 228;
          } else G.world._x = -30000;
          e.update();
          const name=e.mClip.slice(9);
          if (name==='fish05' && e.mGpx.y<200) leapers.add(e);
          const [half, feet, height]={
            hamsters02:[43,0,53], worm02:[36,26,46], bat01:[48,20,98],
            bat02:[48,20,98], bird03:[48,27,109], fish04:[31,39,78], fish05:[39,39,78]
          }[name];
          const x=e.mParent.x+e.mGpx.x, y=e.mParent.y+e.mGpx.y+feet;
          const wall=rects.find(r=>!r.thin && r.x<x+half-.001 && r.r>x-half+.001
            && r.y<y-.001 && r.y+r.h>y-height+.001);
          const grounded= !['hamsters02','worm02'].includes(name)
            || rects.some(r=>r.x<=x && r.r>=x && Math.abs(r.y-y)<1.1);
          if(wall || !grounded || !Number.isFinite(x+y)) {
            errors.push([name,col,row,i,x,y,wall && [wall.x,wall.y,wall.r,wall.h],grounded]);
            seen.add(e);
          }
          if(!coverage[name]) coverage[name]=new Set();
          coverage[name].add(Math.round(e.mGpx.x)+','+Math.round(e.mGpx.y));
        }
      }
      if (G.level===4 && leapers.size!==4) errors.push(['fish failed to leap',leapers.size]);
      return {level,counts,errors, travel:Object.fromEntries(Object.entries(coverage).map(([n,s])=>[n,s.size]))};
    }""")


def duel():
    return ev("""() => {
      const P = TProject, bat = G.level===5, a = G.boss.action;
      a.mState = (bat ? P.clsActionBoss_02 : P.clsActionBoss_01).ST_02;
      a.mGpx.setPosition(503,bat?100:277);
      const floor=WorldPhysics.campaign(G).find(r=>!r.thin).y;
      let minX=600, maxX=0, maxY=0, steps=0;
      for(let step=0;step<840;step++) {
        if (step===280) G.boss.mHealth=G.boss.initHealth*.5;
        if (step===560) G.boss.mHealth=G.boss.initHealth*.25;
        G.TIMER+=55;
        a.update();
        const x=a.mGpx.getX(), y=a.mGpx.getY()+(bat?69:76);
        if (x<82-.01 || x>518+.01 || y>floor+.01 || (!bat && Math.abs(y-floor)>.01))
          throw Error('Boss crossed room boundary '+[G.level,step,x,y,floor]);
        minX=Math.min(minX,x);
        maxX=Math.max(maxX,x);
        maxY=Math.max(maxY,y);
        steps++;
      }
      return {minX,maxX,maxY,steps};
    }""")


try:
    ev('game.raf.stop()')
    first = patrols()
    print(first, flush=True)
    enter(4)
    second = patrols()
    print(second, flush=True)
    for report in [first, second]:
        assert not report['errors'] and sum(report['counts'].values()) >= 15, report
        assert all(n > 15 for n in report['travel'].values()), report
    for level in [2, 5]:
        enter(level)
        result = duel()
        print('Boss', level, result, flush=True)
        assert result['maxX'] - result['minX'] > 360 and result['maxY'] > 340, result
    assert not errors, errors
finally:
    b.close()
