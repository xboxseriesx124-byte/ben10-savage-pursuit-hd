/* Read player movement early in each windup, then commit. Native collisions,
   animation callbacks, damage, score, death and campaign code stay in charge. */
window.Tactics = (function (P) {
  "use strict";
  const G = P.Global,
    H = P.clsActionBoss_01,
    B = P.clsActionBoss_02;
  const minds = new WeakMap();
  const spriteMinds = new WeakMap();
  const clamp = (v, low, high) => Math.max(low, Math.min(v, high));
  const phase = (actor) =>
    actor.health > (actor.initHealth * 2) / 3
      ? 1
      : actor.health > actor.initHealth / 3
        ? 2
        : 3;
  const brain = (e) => {
    if (!minds.has(e)) minds.set(e, {});
    return minds.get(e);
  };
  function warn(m, duration, kind, data = {}) {
    m.cue = { start: G.TIMER, end: G.TIMER + duration, kind, ...data };
  }
  const active = () =>
    G.playerAlive && !G.pause && !G.levelChanging && !G.activePanelChange;

  const radians = Math.PI / 180;
  // _x/_y are camera-relative coordinates. dx/dy are *world* units per
  // simulation tick, so a scrolling camera does not fool the prediction.
  function predict(x, y, speed, arena = false) {
    const p = G.player,
      a = p.action;
    const height = clamp(-(p.collisionMain?.y ?? -52) * 0.51, 17, 39);
    const px = p._x,
      py = p._y - height;
    const ticks = clamp((Math.hypot(px - x, py - y) / speed) * 0.56 + 6, 7, 19);
    const dt = Math.min(ticks, 12);
    const fall =
      dt * ((a.dy || 0) + (dt * 1300) / 7200) * (arena ? 1.13 : 1.42);
    return {
      x: clamp(
        px + clamp((a.dx || 0) * ticks, -76, 76),
        arena ? 50 : 14,
        arena ? 550 : 586,
      ),
      y: clamp(
        py + (a.onground ? 0 : clamp(fall, -48, 56)),
        32,
        arena ? 320 : 376,
      ),
    };
  }
  function aim(plan, ox, oy) {
    if (plan.locked) return;
    const goal = predict(ox, oy, plan.speed, plan.boss);
    let dx = goal.x - ox;
    if (plan.boss) dx = plan.dir * Math.max(22, dx * plan.dir);
    plan.angle = -Math.atan2(goal.y - oy, dx) / radians;
    plan.locked = G.TIMER >= plan.lockAt;
  }
  // Use the same data for the prediction lines and the native bullets.
  // Native angle 0 travels right, +90 travels up and speed is per tick.
  function volley(plan, clip, x, y) {
    const shots = G.game.mzBulletsEnemy,
      first = shots.length;
    G.game.createBulletEnemy(
      clip,
      x,
      y,
      plan.speed,
      G.SHOOT_NORMAL,
      plan.boss ? 1 : 3,
      plan.angle - plan.spread / 2,
      plan.spread,
      plan.count,
      plan.range,
      plan.boss ? 0.78 : 1,
    );
    if (plan.boss)
      for (let i = first; i < shots.length; i++) shots[i].duelShot = true;
  }

  // Native projectile pivots trail the collider by up to 48 pixels. Trace
  // from the muzzle to the leading edge, including the very first frame, so
  // short-range and high-speed shots cannot reach a target behind a wall.
  function shotReach(x, y, dx, dy, distance) {
    return (
      distance *
      WorldPhysics.cast(
        WorldPhysics.campaign(G),
        x,
        y,
        x + dx * distance,
        y + dy * distance,
      )
    );
  }
  const bulletUpdate = P.clsBulletEnemy.prototype.update;
  P.clsBulletEnemy.prototype.update = function () {
    if (this.state === G.ST_KILL) return;
    if (this.mType === G.SHOOT_NORMAL) {
      if (this.wallDistance == null) {
        const theta = -this.mAngleDir * radians;
        const dx = Math.cos(theta),
          dy = Math.sin(theta);
        const tip = -this.collision.y * this.mScale;
        const range =
          this.mLimit / Math.max(Math.abs(dx), Math.abs(dy)) +
          tip +
          this.mSpeed;
        this.wallDistance = shotReach(this.mX, this.mY, dx, dy, range) - tip;
      }
      if (
        Math.hypot(this.mGpx.x - this.mX, this.mGpx.y - this.mY) +
          this.mSpeed >=
        this.wallDistance
      )
        return this.free();
    }
    return bulletUpdate.call(this);
  };

  // Keep the original mutation, actor collisions and scripted defeats. Only
  // the active duel is timed here, using the game's pause-aware clock.
  const DUEL = -7300;
  const patterns = {
    hamster: [
      ["charge", "acid"],
      ["pack", "charge", "acid"],
      ["burst", "charge", "pack", "charge"],
    ],
    bat: [
      ["fan", "swoop"],
      ["dive", "fan", "swoop"],
      ["rush", "dive", "fan", "swoop"],
    ],
  };
  const names = {
    charge: "CHARGE",
    acid: "ACID",
    burst: "ACID BURST",
    pack: "SWARM",
    fan: "VOLLEY",
    swoop: "SWOOP",
    dive: "DIVE",
    rush: "LOW STRIKE",
  };
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function stage(m, name, ms) {
    m.stage = name;
    m.since = G.TIMER;
    m.duration = ms;
  }
  function turn(actor, dir) {
    if (dir < 0) actor.orderStandLeft();
    else actor.orderStandRight();
  }
  function pose(g, name, ms) {
    // The original SHOOT event starts a delayed stream that outlasts its
    // cast. Play the same rig directly and launch only on the duel clock.
    g._currentAnim = "CAST";
    g._dbBoss.play(name);
    const clip = g._dbBoss.animation.lastAnimationState;
    if (clip?.totalTime > 0)
      clip.timeScale = clamp((clip.totalTime * 1000) / ms, 0.35, 12);
  }
  function prepare(a, m) {
    const actor = a.mActor,
      g = a.mGpx;
    const tier = phase(actor);
    if (tier !== m.tier) {
      m.tier = tier;
      m.index = 0;
    }
    const cycle = patterns[m.species][tier - 1];
    // Counter repeated use of the upper platform or far edge. Keep the
    // normal rotation between counters and avoid consecutive repeats.
    let attack = cycle[m.index++ % cycle.length];
    const high = G.player._y < 260,
      far = Math.abs(g.getX() - G.player._x) > 318;
    if (m.index > 1 && tier > 1 && G.TIMER >= (m.counterAt || 0)) {
      const counter =
        m.species === "bat"
          ? far
            ? "dive"
            : null
          : high
            ? tier === 3
              ? "burst"
              : "acid"
            : null;
      if (
        counter &&
        m.attack !== counter &&
        counter !== attack &&
        cycle[m.index % cycle.length] !== counter
      ) {
        attack = counter;
        m.counterAt = G.TIMER + 8500;
      }
    }
    m.attack = attack;
    const bat = m.species === "bat";
    const x = (m.x = g.getX()),
      y = (m.y = g.getY());
    m.target = clamp(predict(x, y, 6, true).x, 82, 518);
    m.endX = x > 300 ? 92 : 508;
    m.ranged = ["acid", "burst", "fan"].includes(attack);
    m.dir = (m.ranged || attack === "dive" ? G.player._x : m.endX) < x ? -1 : 1;
    turn(actor, m.dir);
    actor.disableCollision(false);
    stage(m, "warn", 1040 - tier * 100 + (attack === "dive" ? 100 : 0));
    m.travel = 1240 - 135 * tier;
    m.shots = 0;
    m.lockAt = G.TIMER + Math.min(290, m.duration - 490);
    m.locked = false;
    if (m.ranged) {
      m.ox = x + m.dir * (bat ? 9 : 61);
      m.oy = y + (bat ? 45 : -4);
      m.boss = true;
      m.speed = (bat ? 5.55 : 4.5) + tier * 0.43;
      m.range = 610;
      m.spread = bat ? (tier === 3 ? 76 : 48) : tier === 1 ? 0 : 24;
      m.count = bat ? (tier === 3 ? 5 : 3) : tier === 1 ? 1 : 3;
      m.travel = attack === "burst" ? 825 : 460;
      aim(m, m.ox, m.oy);
      pose(g, "SHOOT", m.duration + m.travel);
    } else if (attack === "pack") {
      m.travel = tier === 3 ? 970 : 700;
      pose(g, "RELEASE", m.duration + m.travel);
    } else if (attack === "charge") {
      pose(g, "ALERT", m.duration);
    } else if (attack === "dive") {
      // The dive column freezes well before the descent.
      m.travel = 940 - 45 * tier;
    } else if (attack === "swoop") {
      m.travel += 180;
    }
  }
  function fire(m) {
    volley(
      m,
      m.species === "bat" ? "mc_bullet_boss2" : "mc_enemy_worm02_bullet",
      m.ox,
      m.oy,
    );
    P.SoundMixer.play("Tenacious-snd-hamster-acid-2007-02-02", 0.28);
  }
  function commit(a, m) {
    const actor = a.mActor;
    actor.disableCollision(true);
    stage(m, "attack", m.travel);
    if (m.ranged) {
      fire(m);
      // The return volley covers the gaps between the first three shots.
      // No retargeting here, and both rays stay on screen until release.
      if (m.attack === "burst") {
        m.count = 2;
        m.spread = 12;
      }
    } else if (m.attack === "pack")
      P.SoundMixer.play("Tenacious-snd-hamster-call-2007-1-24", 0.3);
    else if (m.attack === "charge")
      m.dir < 0 ? actor.orderLeft() : actor.orderRight();
    else if (m.attack === "dive") actor.orderAttackCenter();
    else m.dir < 0 ? actor.orderAttackLeft() : actor.orderAttackRight();
  }
  function altitude(m, u) {
    return (
      m.y +
      (m.attack === "swoop"
        ? 179 * Math.sin(Math.PI * u)
        : 174 * smooth(Math.min(u, 1 - u) / 0.23))
    );
  }
  // Arena decks intentionally allow bosses to fly through. Keep their
  // animated silhouettes inside the room and the hamster's feet on the floor.
  function moveBoss(g, m, x, y) {
    const bat = m.species === "bat";
    const feet = bat ? 69 : 76,
      body = { x, y: y + feet, vx: x - g.getX(), vy: y - g.getY() };
    WorldPhysics.resolve(
      body,
      g.getX(),
      g.getY() + feet,
      WorldPhysics.campaign(G),
      {
        half: 82,
        height: bat ? 119 : 111,
        left: 82,
        right: 518,
        top: 0,
        oneWay: false,
      },
    );
    g.setPosition(body.x, body.y - feet);
  }
  function strike(a, m, u) {
    const g = a.mGpx;
    const x = m.x + (m.endX - m.x) * u;
    switch (m.attack) {
      case "charge":
        moveBoss(g, m, x, m.y);
        break;
      case "swoop":
      case "rush":
        moveBoss(g, m, x, altitude(m, u));
        break;
      case "dive":
        moveBoss(g, m, m.target, m.y + 185 * Math.sin(Math.PI * u));
        break;
      case "pack":
        if (m.shots < m.tier && G.TIMER - m.since >= m.shots * 335) {
          a.onReleaseRats();
          // The legacy spawn point used the animated boss' bounds, which
          // put the runners below the floor in some poses. Anchor their feet.
          const rat = a.mHamsterSet.getObject(a.mHamsterSet.getCount() - 1);
          rat.mGpx.setPosition(m.x - m.dir * 24, m.y + 76 - 80.85);
          rat.mGpx.setVelocity(m.dir * (28 + 2 * m.tier), 0);
          m.shots++;
        }
        break;
      case "burst":
        if (!m.shots && u >= 0.58) {
          fire(m);
          m.shots++;
        }
        break;
    }
  }
  function duel(a, m) {
    const g = a.mGpx,
      actor = a.mActor;
    let u = clamp((G.TIMER - m.since) / m.duration, 0, 1);
    if (m.stage === "warn") {
      if (m.ranged) aim(m, m.ox, m.oy);
      if (m.attack === "dive") {
        if (!m.locked) {
          m.target = clamp(predict(m.x, m.y, 6, true).x, 82, 518);
          m.locked = G.TIMER >= m.lockAt;
        }
        moveBoss(g, m, m.x + (m.target - m.x) * smooth(u / 0.79), m.y);
      }
      if (u < 1) return;
      commit(a, m);
      u = 0;
    }
    if (m.stage === "attack") {
      strike(a, m, u);
      if (u < 1) return;
      turn(actor, G.player._x < g.getX() ? -1 : 1);
      actor.disableCollision(false);
      stage(m, "open", 1290 - m.tier * 130);
    } else if (u >= 1) prepare(a, m);
  }
  function installDuel(Action, factory, species, hp) {
    const game = P.clsGame.prototype,
      create = game[factory];
    const update = Action.prototype.update,
      hit = Action.prototype.onHit;
    game[factory] = function () {
      create.call(this);
      G.boss.setInitHealth(hp);
    };
    Action.prototype.update = function () {
      if (this.mActor.health > 0) {
        if (this.mState === Action.ST_02) {
          // Do not let the native patrol start if the mutation completes
          // during a player transformation or as the room is restarting.
          if (!active()) return;
          const m = brain(this);
          m.species = species;
          this.mState = DUEL;
          this.mGpx.setVelocity(0, 0);
          const spawnY = species === "bat" ? 100 : 277;
          this.mGpx.setPosition(503, spawnY);
          moveBoss(this.mGpx, m, 503, spawnY);
          prepare(this, m);
        } else if (this.mState === DUEL && active()) duel(this, brain(this));
      }
      // The native update still handles contact damage, the hamster pack,
      // and the complete intro and defeat sequences.
      update.call(this);
    };
    Action.prototype.onHit = function (damage) {
      brain(this).hurtAt = G.TIMER;
      if (this.mActor.health <= 0) {
        const g = this.mGpx;
        this.mActor.disableCollision(true);
        if (this.mHamsterSet) G.clearSimSet(this.mHamsterSet);
        const shots = G.game.mzBulletsEnemy;
        for (let i = shots.length - 1; i >= 0; i--) {
          if (!shots[i].duelShot) continue;
          shots[i].free();
          shots.splice(i, 1);
        }
        // The collectible inherits the defeat position. Keep it reachable,
        // with enough vertical room for the bat's scripted final fall.
        g.setPosition(
          clamp(g.getX(), 82, 518),
          species === "bat"
            ? clamp(g.getY(), 85, 235)
            : Math.min(g.getY(), 275.5),
        );
      }
      hit.call(this, damage);
    };
  }
  installDuel(H, "createBoss_01", "hamster", 48);
  installDuel(B, "createBoss_02", "bat", 54);
  // Project enemy positions into the 600 x 400 game viewport.
  const pos = (e) => ({
    x: e.mGpx.x + e.mParent.x + G.world._x,
    y: e.mGpx.y + e.mParent.y + G.world._y,
  });
  const able = (e) =>
    active() &&
    e.state !== G.ST_KILL &&
    e.currentFrame !== "HIT" &&
    e.currentFrame !== "DIE";
  const inView = (x, y) => x >= 8 && x <= 592 && y >= 10 && y <= 392;
  const fireSlots = new WeakMap();
  // Stagger simultaneous attackers. Slots expire with the owning map.
  function reserve() {
    if (G.TIMER < (fireSlots.get(G.world) || 0)) return false;
    fireSlots.set(G.world, G.TIMER + 680);
    return true;
  }
  function startVolley(e, m, fly, dist) {
    const count = fly && dist > 176 ? 3 : 1;
    warn(m, fly ? 670 : 635, "aim", {
      speed: fly ? 4.85 : 3.85,
      range: 420,
      count,
      tip: fly ? 36 : 42,
      spread: count === 1 ? 0 : 24,
      oy: fly ? -22 : -6,
      lockAt: G.TIMER + (fly ? 220 : 180),
    });
    const { x, y } = pos(e);
    aim(m.cue, x, y + m.cue.oy);
    e.direction(G.player._x < x ? G.DIR_LEFT : G.DIR_RIGHT);
  }
  function windup(e, m) {
    const plan = m.cue,
      { x, y } = pos(e);
    if (!inView(x, y)) {
      m.cue = null;
      return false;
    }
    if (!plan.locked) {
      aim(plan, x, y + plan.oy);
      e.direction(
        Math.cos(plan.angle * radians) < 0 ? G.DIR_LEFT : G.DIR_RIGHT,
      );
    }
    if (G.TIMER < plan.end) {
      P.clsEnemy.prototype.update.call(e);
      return true;
    }
    P.clsEnemy.prototype.shoot.call(e);
    volley(
      plan,
      e.mClip + "_bullet",
      e.mGpx.x + e.mParent.x,
      e.mGpx.y + e.mParent.y + plan.oy,
    );
    m.cue = null;
    return false;
  }

  // Sprite pivots differ between native classes. Bodies are in map coordinates,
  // with their origins at the feet, never relative to the scrolling camera.
  const bodies = {
    hamsters02: { half: 43, height: 53, feet: 0, walks: true },
    worm02: { half: 36, height: 46, feet: 26, walks: true },
    bat01: { half: 48, height: 98, feet: 20 },
    bat02: { half: 48, height: 98, feet: 20 },
    bird03: { half: 48, height: 109, feet: 27 },
    fish04: { half: 31, height: 78, feet: 39 },
    fish05: { half: 39, height: 78, feet: 39 },
  };

  // A patrol must stay on the connected stretch of floor under its spawn.
  // Original patrol endpoints can be inside a wall or beyond a cliff. Limit
  // the windup itself so the rush marker agrees with the distance travelled.
  function patrolBounds(e, b, x, y, rects) {
    let floor = null;
    for (const r of rects) {
      if (r.thin || r.x > x || r.r < x || Math.abs(r.y - y) > 24) continue;
      if (!floor || Math.abs(r.y - y) < Math.abs(floor.y - y)) floor = r;
    }
    if (!floor) return;
    const ox = e.mParent.x;
    y = floor.y;
    let lo = floor.x,
      hi = floor.r,
      changed;
    do {
      changed = false;
      for (const r of rects) {
        if (r.thin || Math.abs(r.y - y) > 1 || r.r < lo - 2 || r.x > hi + 2)
          continue;
        if (r.x < lo || r.r > hi) {
          lo = Math.min(lo, r.x);
          hi = Math.max(hi, r.r);
          changed = true;
        }
      }
    } while (changed);
    for (const r of rects) {
      if (r.thin || r.y >= y || r.y + r.h <= y - b.height) continue;
      if (r.r <= x) lo = Math.max(lo, r.r);
      if (r.x >= x) hi = Math.min(hi, r.x);
    }
    const margin = Math.min(b.half, (hi - lo) / 2);
    e.limit_min = Math.max(e.limit_min, lo + margin - ox);
    e.limit_max = Math.min(e.limit_max, hi - margin - ox);
    e.mGpx.y = y - b.feet - e.mParent.y;
    e.mGpx.x = clamp(e.mGpx.x, e.limit_min, e.limit_max);
  }

  function place(e, m) {
    if (m.body) return;
    const b = (m.body = bodies[e.mClip.slice(9)]);
    const x = e.mParent.x + e.mGpx.x,
      y = e.mParent.y + e.mGpx.y + b.feet;
    spriteMinds.set(e.mGpx, m);
    m.blinkOffset = ((x * 17 + y * 11) % 297) / 100;
    if (b.walks) patrolBounds(e, b, x, y, WorldPhysics.campaign(G));
    m.x = e.mParent.x + e.mGpx.x;
    m.y = e.mParent.y + e.mGpx.y + b.feet;
    constrain(e, m);
  }

  function constrain(e, m) {
    const b = m.body,
      g = e.mGpx,
      ox = e.mParent.x,
      oy = e.mParent.y;
    const oldX = m.x,
      oldY = m.y;
    m.x = g.x + ox;
    m.y = g.y + oy + b.feet;
    // Flight curves use absolute positions. After contact, approach the
    // curve gradually so an old blocked target cannot pull us through a corner.
    if (e instanceof P.clsEnemyAerial) {
      m.x = clamp(m.x, oldX - 10, oldX + 10);
      m.y = clamp(m.y, oldY - 12, oldY + 12);
    }
    m.vx = m.x - oldX;
    m.vy = m.y - oldY;
    const hit = WorldPhysics.resolve(m, oldX, oldY, WorldPhysics.campaign(G), {
      half: b.half,
      height: b.height,
      oneWay: false,
      left: Math.max(b.half, (e.limit_min ?? -Infinity) + ox),
      right: Math.min(G.world.width - b.half, (e.limit_max ?? Infinity) + ox),
      top: b.height,
    });
    g.x = m.x - ox;
    g.y = m.y - oy - b.feet;
    const side =
      hit.wall || (g.x <= e.limit_min ? -1 : g.x >= e.limit_max ? 1 : 0);
    if (e instanceof P.clsEnemyPirana) {
      if (hit.ceiling) e.mSpeedY = Math.max(0, e.mSpeedY);
      if (hit.floor) e.mlimit_max = Math.min(e.mlimit_max, g.y);
    } else if (e instanceof P.clsEnemyHorWait) {
      const W = P.clsEnemyHorWait;
      if (side * e.speed > 0) {
        e.state = e.speed > 0 ? W.ST_WAIT_RIGTH : W.ST_WAIT_LEFT;
        e.direction(e.speed > 0 ? G.DIR_LEFT : G.DIR_RIGHT);
        e.speed = 0;
      }
    } else if (
      e instanceof P.clsEnemyHorizontal ||
      e instanceof P.clsEnemyAquatic
    ) {
      if (side * e.speed > 0) {
        m.dest = null;
        e.speed = -side * (m.speed || Math.abs(e.speed));
        e.direction(side > 0 ? G.DIR_LEFT : G.DIR_RIGHT);
      }
    }
  }

  // Native walkers, fliers and piranhas all advance immediately before the
  // shared damage check. Correct their motion before that check sees them.
  const touch = P.clsEnemy.prototype.update;
  P.clsEnemy.prototype.update = function () {
    const m = minds.get(this);
    if (m?.body && !(this instanceof P.clsEnemyAquatic)) constrain(this, m);
    return touch.call(this);
  };

  // Keep the native elliptical patrol and its animations. Only the rest
  // at each perch is tactical: take a shot or move when too close.
  const A = P.clsEnemyAerial,
    fly = A.prototype.update;
  A.prototype.update = function () {
    if (G.pause) return;
    const m = brain(this);
    place(this, m);
    if (!able(this)) {
      m.cue = null;
      return;
    }
    if (this.state !== A.ST_1 && this.state !== A.ST_6) return fly.call(this);
    const { x, y } = pos(this);
    const dist = Math.hypot(G.player._x - x, G.player._y - 22 - y);
    if (
      !m.cue &&
      G.TIMER - this.mTime >= 275 &&
      inView(x, y) &&
      dist > 72 &&
      dist < 376 &&
      reserve()
    ) {
      startVolley(this, m, true, dist);
    }
    if (m.cue) {
      if (windup(this, m)) return;
    } else {
      P.clsEnemy.prototype.update.call(this);
      if (
        this.state === G.ST_KILL ||
        G.TIMER - this.mTime < (dist < 72 ? 370 : 1320)
      )
        return;
    }
    this.state = this.state === A.ST_1 ? A.ST_3 : A.ST_8;
    this.mTime = G.TIMER - (this.currentFrame === "SHOOT" ? 1960 : 2760);
  };

  // Ground runners brake at their patrol boundary and have a distinct
  // recovery. Never reverse at full speed when reaching a cliff.
  const run = P.clsEnemyHorizontal.prototype.update;
  P.clsEnemyHorizontal.prototype.update = function () {
    if (G.pause) return;
    const m = brain(this);
    place(this, m);
    if (!m.speed) m.speed = Math.abs(this.speed);
    if (!able(this) || !m.speed) {
      m.cue = null;
      m.dest = null;
      if (m.speed) this.speed = (Math.sign(this.speed) || 1) * m.speed;
      return run.call(this);
    }
    const { x, y } = pos(this);
    const dx = G.player._x - x,
      dir = Math.sign(dx);
    const room =
      dir > 0 ? this.limit_max - this.mGpx.x : this.mGpx.x - this.limit_min;
    if (
      !m.cue &&
      G.TIMER >= (m.ready || 0) &&
      inView(x, y) &&
      room > 68 &&
      Math.abs(dx) > 76 &&
      Math.abs(dx) < (G.player.action.dx * dir < 0 ? 202 : 170) &&
      Math.abs(G.player._y - y) < 50
    ) {
      const distance = clamp(Math.abs(predict(x, y, 4).x - x) + 18, 68, 130);
      m.dir = dir;
      m.step = m.speed * 1.95;
      m.dest = this.mGpx.x + dir * Math.min(room, distance);
      this.direction(dir > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
      warn(m, 445, "rush", { dir, length: Math.abs(m.dest - this.mGpx.x) });
      m.ready = G.TIMER + 2370;
    }
    if ((m.cue && G.TIMER < m.cue.end) || G.TIMER < m.rest) {
      this.activeAnimation(m.cue ? "ALERT" : "STAND");
      return P.clsEnemy.prototype.update.call(this);
    }
    if (m.cue) {
      m.cue = null;
      this.speed = m.dir * m.step;
    }
    if (m.dest != null) {
      const gap = (m.dest - this.mGpx.x) * m.dir;
      if (gap <= m.step) {
        this.mGpx.x = m.dest;
        this.speed = m.dir * m.speed;
        m.dest = null;
        m.rest = G.TIMER + 295;
        this.activeAnimation("STAND");
        return P.clsEnemy.prototype.update.call(this);
      }
    }
    run.call(this);
  };

  // The original acid attack waits for a sprite callback and only fires
  // horizontally. Keep ALERT/SHOOT, but let the same timed cue drive aim.
  const worm = P.clsEnemyHorWait.prototype;
  const patrol = worm.update;
  worm.update = function () {
    if (G.pause) return;
    const m = brain(this);
    place(this, m);
    this.mShooting = false;
    this.initTimeShoot = 1;
    if (!able(this)) {
      m.cue = null;
      return patrol.call(this);
    }
    if (m.cue) return windup(this, m);
    const { x, y } = pos(this);
    const dx = G.player._x - x,
      dy = G.player._y - y;
    const visible = inView(x, y) && Math.abs(dx) < 338 && Math.abs(dy) < 154;
    if (!visible) m.since = 0;
    else if (!m.since) m.since = G.TIMER;
    if (
      visible &&
      Math.abs(dx) > 61 &&
      G.TIMER - m.since > 310 &&
      G.TIMER >= (m.ready || 0) &&
      reserve()
    ) {
      startVolley(this, m, false, Math.abs(dx));
      m.ready = G.TIMER + clamp(this.time_shoot * 10, 2050, 2720);
      this.attack();
      return;
    }
    this.time_wait = visible ? 60 : 160;
    if (
      this.speed &&
      this.currentFrame !== "SHOOT" &&
      this.currentFrame !== "ALERT"
    )
      this.direction(this.speed > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
    return patrol.call(this);
  };
  const fish = P.clsEnemyAquatic.prototype;
  const swim = fish.update;
  fish.update = function () {
    if (G.pause || this.state === G.ST_KILL) return;
    const m = brain(this);
    place(this, m);
    // Swimmers are the only actors to move *after* the native damage check.
    swim.call(this);
    constrain(this, m);
  };
  const leap = fish.jump;
  fish.jump = function () {
    const { x, y } = pos(this),
      dx = predict(x, y, 5).x - x;
    if (
      !inView(x, y) ||
      Math.abs(dx) > 2 * this.ma + 92 ||
      G.player._y - y > 58 ||
      y - G.player._y > this.mb + 88
    )
      return null;
    const dir = Math.sign(dx),
      room =
        dir > 0 ? this.limit_max - this.mGpx.x : this.mGpx.x - this.limit_min;
    if (dir && room > 2 * this.ma) {
      this.speed = dir * Math.abs(this.speed);
      this.direction(dir > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
    }
    const side = leap.call(this);
    if (side)
      warn(brain(this), 1000, "leap", { dir: side === "right" ? 1 : -1 });
    return side;
  };
  const pirana = P.clsEnemyPirana.prototype,
    snap = pirana.attack;
  pirana.attack = function () {
    place(this, brain(this));
    if (
      !this.mTimeAlert &&
      G.TIMER - this.mTime >= P.clsEnemyPirana.TIME_JUMP * 1000
    ) {
      warn(brain(this), 1000, "rise");
    }
    snap.call(this);
    // This legacy attack wrote degrees to Pixi's radians property.
    if (this.mJump) this.mGpx.angle = this.mSpeedY < 0 ? 90 : -90;
  };
  const canvas = document.getElementById("fx"),
    ctx = canvas.getContext("2d");
  const label = document.querySelector("#boss span");
  label.style.whiteSpace = "nowrap";
  const TAU = 2 * Math.PI;
  function badge(x, y, t) {
    ctx.save();
    ctx.translate(x, Math.max(15, y));
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TAU);
    ctx.fillStyle = "#28150f";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#ffe5bc";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 8, -Math.PI / 2, TAU * t - Math.PI / 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ff7e38";
    ctx.stroke();
    ctx.fillStyle = "#fff9cc";
    ctx.fillRect(-1.25, -5, 2.5, 6.2);
    ctx.fillRect(-1.25, 3, 2.5, 2.5);
    ctx.restore();
  }
  function path(x, y, angle, length, t, wide) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (wide) {
      const band = ctx.createLinearGradient(0, -19, 0, 19);
      band.addColorStop(0, "#ff601300");
      band.addColorStop(0.5, "#ff44003d");
      band.addColorStop(1, "#ff601300");
      ctx.fillStyle = band;
      ctx.fillRect(0, -19, length, 38);
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.setLineDash([4, 7]);
    ctx.lineDashOffset = -t * 22;
    ctx.strokeStyle = "#411a07aa";
    ctx.lineWidth = 2.7;
    ctx.stroke();
    ctx.strokeStyle = "#ffcf82";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.setLineDash([]);
    // Batch the arrowheads so a five-shot spread stays light on mobile.
    ctx.beginPath();
    for (let i = 13 + t * 17; i < length - 6; i += wide ? 58 : 44) {
      const h = wide ? 5 : 3;
      ctx.moveTo(i, -h);
      ctx.lineTo(i + h, 0);
      ctx.lineTo(i, h);
    }
    ctx.strokeStyle = "#481809";
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.strokeStyle = "#ff9c49";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  function rays(plan, x, y, u) {
    ctx.save();
    if (!plan.locked) ctx.globalAlpha = 0.52;
    for (let i = 0; i < plan.count; i++) {
      const angle =
        plan.angle -
        plan.spread / 2 +
        (i * plan.spread) / Math.max(1, plan.count - 1);
      const rad = -angle * radians;
      const dx = Math.cos(rad),
        dy = Math.sin(rad);
      const tip = plan.boss
        ? (plan.species === "bat" ? 31 : 42) * 0.78
        : plan.tip;
      // The engine expires shots at a square range and boss shots also
      // detonate at y=320. Sprite pivots sit a few pixels behind the tip.
      const reach = Math.min(
        plan.range / Math.max(Math.abs(dx), Math.abs(dy)),
        plan.boss && dy > 0 ? (P.clsBulletEnemy.LIMIT_Y - y) / dy : Infinity,
      );
      const length = shotReach(
        x - G.world._x,
        y - G.world._y,
        dx,
        dy,
        reach + tip,
      );
      path(x, y, rad, length, u, false);
    }
    ctx.restore();
    badge(x, y - 31, u);
  }
  function draw(m, enemy) {
    const cue = m?.cue;
    if (!cue || G.TIMER > cue.end) return;
    const t = clamp((G.TIMER - cue.start) / (cue.end - cue.start), 0, 1);
    const { x, y } = pos(enemy);
    const { dir, kind } = cue;
    if (kind === "aim") return rays(cue, x, y + cue.oy, t);
    if (kind === "leap") {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -t * 20;
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (Math.PI * i) / 36;
        ctx.lineTo(
          x + dir * enemy.ma * (1 - Math.cos(a)),
          y - enemy.mb * Math.sin(a),
        );
      }
      ctx.strokeStyle = "#451d0c";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = "#ffc875";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      badge(x + dir * enemy.ma, y - enemy.mb, t);
    } else if (kind === "rise") {
      path(x, y, -Math.PI / 2, 191, t, true);
      badge(x, y - 191, t);
    } else {
      path(x, y - 29, dir > 0 ? 0 : Math.PI, cue.length, t, true);
      badge(x, y - 61, t);
    }
  }
  function signal(m) {
    if (!m?.stage) return;
    const u = clamp((G.TIMER - m.since) / m.duration, 0, 1);
    const open = m.stage === "open";
    if (m.stage === "warn") {
      if (m.ranged) {
        rays(m, m.ox, m.oy, u);
      } else if (m.attack === "dive") {
        path(m.target, 100, Math.PI / 2, 224, u, true);
        badge(m.target, 324, u);
      } else if (m.attack === "swoop" || m.attack === "rush") {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -u * 20;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const v = i / 48;
          ctx.lineTo(m.x + (m.endX - m.x) * v, altitude(m, v) + 28);
        }
        ctx.strokeStyle = "#451d0c";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.strokeStyle = "#ffc875";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        badge((m.x + m.endX) / 2, 302, u);
      } else {
        const pack = m.attack === "pack";
        const start = m.x + m.dir * (pack ? -24 : 55);
        const y = pack ? 320 : 295;
        const end = pack ? (m.dir > 0 ? 600 : 0) : m.endX;
        path(start, y, m.dir < 0 ? Math.PI : 0, Math.abs(end - start), u, true);
        badge(start, y, u);
      }
    } else if (m.stage === "attack" && m.attack === "burst" && !m.shots) {
      rays(m, m.ox, m.oy, u / 0.58);
    }
    // A short, fixed-height cue leaves the character and landing area clear.
    const color = open ? "#aaff73" : m.stage === "warn" ? "#ffce7b" : "#ff9772";
    const text = open ? "ATTACK!" : names[m.attack];
    ctx.save();
    ctx.font = "11px Cond, Arial, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    const w = Math.ceil(ctx.measureText(text).width / 2) + 10;
    ctx.translate(300, 62);
    ctx.beginPath();
    ctx.moveTo(-w + 5, -9);
    ctx.lineTo(w, -9);
    ctx.lineTo(w - 5, 9);
    ctx.lineTo(-w, 9);
    ctx.closePath();
    ctx.fillStyle = "#071919ee";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, 0, -0.5);
    ctx.fillRect(-w + 4, 6, (2 * w - 11) * (open ? 1 - u : u), 1.5);
    ctx.restore();
  }
  function tick(game, fxEnabled = true) {
    const boss = game.boss;
    if (game.level === 2 || game.level === 5) {
      const title =
        (game.level === 2 ? "MEGA-HAMSTER" : "MUTANT BAT") +
        "  ·  " +
        ["", "I", "II", "III"][boss ? phase(boss) : 1];
      if (label.textContent !== title) label.textContent = title;
    }
    ctx.save();
    try {
      const ratio = canvas.width / 600;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!fxEnabled) ctx.clearRect(0, 0, 600, 400);
      if (!active() || !game.world) return;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (boss && boss.health > 0) signal(minds.get(boss.action));
      for (const cell of game.world.screenClips || [])
        for (const e of cell?._emenys || [])
          if (e && able(e)) draw(minds.get(e), e);
    } finally {
      ctx.restore();
    }
  }
  function recovering(boss) {
    return !!boss && minds.get(boss.action)?.stage === "open";
  }
  // Publish only what the renderer needs. Keep the look direction tied to
  // the committed shot once the player has dodged out of its firing line.
  function expression(sprite) {
    const m = spriteMinds.get(sprite);
    if (!m || !G.player) return null;
    const cue = m.cue,
      dir = Math.sign(sprite.scale.x);
    const dx = G.player._x - G.world._x - m.x;
    const dy = G.player._y - 25 - G.world._y - (m.y - m.body.height / 2);
    const angle = cue?.locked ? -cue.angle * radians : Math.atan2(dy, dx);
    return {
      x: dir * Math.cos(angle),
      y: Math.sin(angle),
      offset: m.blinkOffset,
      focus: cue
        ? clamp(((G.TIMER - cue.start) / (cue.end - cue.start)) * 1.8, 0, 1)
        : m.dest != null
          ? 1
          : 0,
    };
  }
  function bossExpression() {
    const m = minds.get(G.boss?.action);
    if (!m || !m.stage) return null;
    return {
      focus:
        m.stage === "attack"
          ? 1
          : m.stage === "warn"
            ? smooth((G.TIMER - m.since) / m.duration)
            : 0,
      hurt: m.hurtAt == null ? 0 : Math.max(0, 1 - (G.TIMER - m.hurtAt) / 250),
    };
  }
  function warning(ref) {
    const m = minds.get(ref) || minds.get(ref?.action);
    return (
      !!m &&
      (!!m.cue || m.stage === "warn" || m.stage === "attack" || m.dest != null)
    );
  }
  return { tick, recovering, expression, bossExpression, warning };
})(TProject);
