/* Tactical decisions are made once per windup. Existing collisions,
   animation callbacks, damage, score, death and campaign code stay in charge. */
window.Tactics = (function (P) {
  "use strict";
  const G = P.Global,
    H = P.clsActionBoss_01,
    B = P.clsActionBoss_02;
  const minds = new WeakMap();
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
    charge: "INVESTIDA", acid: "ÁCIDO", burst: "RAJADA ÁCIDA",
    pack: "NINHADA", fan: "DISPAROS", swoop: "VOO RASANTE",
    dive: "MERGULHO", rush: "ATAQUE BAIXO",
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
    const actor = a.mActor, g = a.mGpx;
    const tier = phase(actor);
    if (tier !== m.tier) {
      m.tier = tier;
      m.index = 0;
    }
    const cycle = patterns[m.species][tier - 1];
    const attack = m.attack = cycle[m.index++ % cycle.length];
    const bat = m.species === "bat";
    const x = m.x = g.getX(), y = m.y = g.getY();
    m.target = clamp(G.player._x, 82, 518);
    m.endX = x > 300 ? 92 : 508;
    m.ranged = ["acid", "burst", "fan"].includes(attack);
    m.dir = (m.ranged || attack === "dive" ? G.player._x : m.endX) < x ? -1 : 1;
    turn(actor, m.dir);
    actor.disableCollision(false);
    stage(m, "warn", 1040 - tier * 100 + (attack === "dive" ? 100 : 0));
    m.travel = 1240 - 135 * tier;
    m.shots = 0;
    if (m.ranged) {
      m.ox = x + m.dir * (bat ? 9 : 61);
      m.oy = y + (bat ? 45 : -4);
      const dx = m.dir * Math.max(35, (G.player._x - m.ox) * m.dir);
      const dy = Math.min(bat ? 180 : 39, G.player._y - 45 - m.oy);
      m.angle = Math.atan2(-dy, dx) * 180 / Math.PI;
      m.spread = bat ? (tier === 3 ? 66 : 44) : (tier === 1 ? 0 : 17);
      m.count = bat ? (tier === 3 ? 5 : 3) : (tier === 1 ? 1 : 3);
      m.travel = attack === "burst" ? 740 : 460;
      pose(g, "SHOOT", m.duration + m.travel);
    } else if (attack === "pack") {
      m.travel = tier === 3 ? 970 : 700;
      pose(g, "RELEASE", m.duration + m.travel);
    } else if (attack === "charge") {
      pose(g, "ALERT", m.duration);
    } else if (attack === "dive") {
      // Commit to the marked column early, leaving time to move away.
      m.travel = 940 - 45 * tier;
    } else if (attack === "swoop") {
      m.travel += 180;
    }
  }
  function fire(m) {
    const bat = m.species === "bat";
    const first = G.game.mzBulletsEnemy.length;
    G.game.createBulletEnemy(
      bat ? "mc_bullet_boss2" : "mc_enemy_worm02_bullet",
      m.ox, m.oy, (bat ? 5.6 : 4.5) + m.tier * 0.45,
      G.SHOOT_NORMAL, 1, m.angle - m.spread / 2, m.spread, m.count, 610, 0.78,
    );
    for (let i = first; i < G.game.mzBulletsEnemy.length; i++)
      G.game.mzBulletsEnemy[i].duelShot = true;
    P.SoundMixer.play("Tenacious-snd-hamster-acid-2007-02-02", 0.28);
  }
  function commit(a, m) {
    const actor = a.mActor;
    actor.disableCollision(true);
    stage(m, "attack", m.travel);
    if (m.ranged) fire(m);
    else if (m.attack === "pack")
      P.SoundMixer.play("Tenacious-snd-hamster-call-2007-1-24", 0.3);
    else if (m.attack === "charge")
      m.dir < 0 ? actor.orderLeft() : actor.orderRight();
    else if (m.attack === "dive") actor.orderAttackCenter();
    else m.dir < 0 ? actor.orderAttackLeft() : actor.orderAttackRight();
  }
  function altitude(m, u) {
    return m.y + (m.attack === "swoop"
      ? 179 * Math.sin(Math.PI * u)
      : 174 * smooth(Math.min(u, 1 - u) / 0.23));
  }
  function strike(a, m, u) {
    const g = a.mGpx;
    const x = m.x + (m.endX - m.x) * u;
    switch (m.attack) {
      case "charge":
        g.setPosition(x, m.y);
        break;
      case "swoop":
      case "rush":
        g.setPosition(x, altitude(m, u));
        break;
      case "dive":
        g.setPosition(m.target, m.y + 185 * Math.sin(Math.PI * u));
        break;
      case "pack":
        if (m.shots < m.tier && G.TIMER - m.since >= m.shots * 335) {
          a.onReleaseRats();
          // The legacy spawn point used the animated boss' bounds, which
          // put the runners below the floor in some poses. Anchor their feet.
          const rat = a.mHamsterSet.getObject(a.mHamsterSet.getCount() - 1);
          rat.mGpx.setPosition(m.x - m.dir * 24, 270);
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
    const g = a.mGpx, actor = a.mActor;
    let u = clamp((G.TIMER - m.since) / m.duration, 0, 1);
    if (m.stage === "warn") {
      if (m.attack === "dive")
        g.setPosition(m.x + (m.target - m.x) * smooth(u / 0.79), m.y);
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
    const game = P.clsGame.prototype, create = game[factory];
    const update = Action.prototype.update, hit = Action.prototype.onHit;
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
          this.mGpx.setPosition(503, species === "bat" ? 100 : 277);
          prepare(this, m);
        } else if (this.mState === DUEL && active()) duel(this, brain(this));
      }
      // The native update still handles contact damage, the hamster pack,
      // and the complete intro and defeat sequences.
      update.call(this);
    };
    Action.prototype.onHit = function (damage) {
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
        g.setPosition(clamp(g.getX(), 82, 518),
          species === "bat" ? clamp(g.getY(), 85, 235) : 277);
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
  // Flying enemies take one snapshot of a visible target. No blind shots
  // across map cells, and no tracking once the warning is visible.
  const A = P.clsEnemyAerial;
  const fly = A.prototype.update;
  A.prototype.update = function () {
    const m = brain(this);
    if (!able(this) || this.currentFrame === "SHOOT") {
      m.cue = null;
      return fly.call(this);
    }
    if (this.state === A.ST_1 || this.state === A.ST_6) {
      const { x, y } = pos(this),
        dx = G.player._x - x,
        dy = G.player._y - y;
      const inView =
        x > 14 && x < 586 && y > 18 && y < 370 && Math.hypot(dx, dy) < 330;
      const delay = this.state === A.ST_1 ? 2000 : 3000;
      if (
        !m.cue &&
        G.TIMER - this.mTime >= delay - 500 &&
        inView &&
        Math.hypot(dx, dy) > 75
      ) {
        this.direction(dx > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
        m.angle = (-Math.atan2(dy, dx) * 180) / Math.PI;
        warn(m, 500, "aim", { angle: m.angle, fan: 9 });
        this.mTime = G.TIMER - delay + 500;
      }
      if (!inView && m.cue) m.cue = null;
    }
    fly.call(this);
  };
  A.prototype.shoot = function () {
    const m = brain(this);
    if (!m.cue || G.TIMER < m.cue.end - 1) return;
    m.cue = null;
    P.clsEnemy.prototype.shoot.call(this);
    G.game.createBulletEnemy(
      this.mClip + "_bullet",
      this.mGpx.x + this.mParent.x,
      this.mGpx.y + this.mParent.y,
      5,
      G.SHOOT_NORMAL,
      3,
      m.angle - 9,
      18,
      3,
    );
  };
  // Ground runners briefly brace, then commit to a straight burst. They
  // recover at their original speed and cannot cross the patrol limits.
  const run = P.clsEnemyHorizontal.prototype.update;
  P.clsEnemyHorizontal.prototype.update = function () {
    const m = brain(this);
    if (!m.speed) m.speed = Math.abs(this.speed);
    if (!able(this) || !m.speed) {
      m.cue = null;
      m.until = 0;
      return run.call(this);
    }
    const { x, y } = pos(this),
      dx = G.player._x - x,
      dir = Math.sign(dx);
    const room =
      dir > 0 ? this.limit_max - this.mGpx.x : this.mGpx.x - this.limit_min;
    if (
      !m.cue &&
      G.TIMER >= (m.ready || 0) &&
      x > 20 &&
      x < 580 &&
      room > 90 &&
      Math.abs(dx) > 82 &&
      Math.abs(dx) < 165 &&
      Math.abs(G.player._y - y) < 48
    ) {
      m.dir = dir;
      this.direction(dir > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
      warn(m, 400, "rush", { dir });
      m.until = G.TIMER + 890;
      m.ready = G.TIMER + 2700;
    }
    if (m.cue && G.TIMER < m.cue.end) {
      this.activeAnimation("STAND");
      P.clsEnemy.prototype.update.call(this);
      return;
    }
    if (m.cue) {
      this.speed = m.dir * m.speed;
      m.cue = null;
    }
    this.speed =
      Math.sign(this.speed) * m.speed * (G.TIMER < m.until ? 1.7 : 1);
    run.call(this);
    if (this.mGpx.x < this.limit_min || this.mGpx.x > this.limit_max) {
      this.mGpx.x = clamp(this.mGpx.x, this.limit_min, this.limit_max);
      this.speed = this.mGpx.x === this.limit_min ? m.speed : -m.speed;
      this.direction(this.speed > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
      m.until = 0;
    }
  };
  const worm = P.clsEnemyHorWait.prototype;
  const bite = worm.attack;
  worm.attack = function () {
    const { x, y } = pos(this),
      dx = G.player._x - x;
    if (
      x < 12 ||
      x > 588 ||
      Math.abs(dx) > 310 ||
      Math.abs(G.player._y - y) > 68
    ) {
      this.mShooting = false;
      this.initTimeShoot = Math.max(1, this.time_shoot - 48);
      return;
    }
    this.direction(dx > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
    warn(brain(this), 570, "rush", { dir: Math.sign(dx) || 1 });
    bite.call(this);
  };
  const wormUpdate = worm.update;
  worm.update = function () {
    if (
      able(this) &&
      this.currentFrame !== "ALERT" &&
      this.currentFrame !== "SHOOT" &&
      this.speed
    )
      this.direction(this.speed > 0 ? G.DIR_RIGHT : G.DIR_LEFT);
    return wormUpdate.call(this);
  };
  const fish = P.clsEnemyAquatic.prototype;
  const leap = fish.jump;
  fish.jump = function () {
    const { x, y } = pos(this),
      dx = G.player._x - x;
    if (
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
    for (let i = 13 + t * 17; i < length - 6; i += wide ? 58 : 33) {
      const h = wide ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(i, -h);
      ctx.lineTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.strokeStyle = "#481809";
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.strokeStyle = "#ff9c49";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  function draw(m, enemy) {
    const cue = m?.cue;
    if (!cue || G.TIMER > cue.end) return;
    const t = clamp((G.TIMER - cue.start) / (cue.end - cue.start), 0, 1);
    const { x, y } = pos(enemy);
    const { dir, kind } = cue;
    if (kind === "aim") {
      path(x, y - 25, -cue.angle * Math.PI / 180, 58, t, false);
      badge(x, y - 57, t);
    } else {
      badge(x, y - 61, t);
      if (kind === "leap")
        path(x, y - 12, dir > 0 ? -1.1 : -Math.PI + 1.1, 48, t, false);
      else path(x + dir * 16, y - 23, dir > 0 ? 0 : Math.PI, 48, t, false);
    }
  }
  function signal(m) {
    if (!m?.stage) return;
    const u = clamp((G.TIMER - m.since) / m.duration, 0, 1);
    const open = m.stage === "open";
    if (m.stage === "warn") {
      if (m.ranged) {
        for (let i = 0; i < m.count; i++) {
          const angle = m.angle + m.spread * (i / Math.max(1, m.count - 1) - 0.5);
          const rad = -angle * Math.PI / 180;
          const length = Math.min(500, (321 - m.oy) / Math.max(0.01, Math.sin(rad)));
          path(m.ox, m.oy, rad, length, u, false);
        }
        badge(m.ox + m.dir * 27, m.oy - 20, u);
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
        const start = m.x + m.dir * 55;
        const y = m.attack === "pack" ? 325 : 295;
        path(start, y, m.dir < 0 ? Math.PI : 0, Math.abs(m.endX - start), u, true);
        badge(start, y, u);
      }
    }
    // A short, fixed-height cue leaves the character and landing area clear.
    const color = open ? "#aaff73" : m.stage === "warn" ? "#ffce7b" : "#ff9772";
    const text = open ? "ATAQUE!" : names[m.attack];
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
        (game.level === 2 ? "MEGA-HAMSTER" : "MORCEGO MUTANTE") +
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
  return { tick, recovering };
})(TProject);
