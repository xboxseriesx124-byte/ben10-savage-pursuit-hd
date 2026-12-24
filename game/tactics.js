/* Tactical decisions are made once per windup. Existing collision, movement,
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
  function wait(a, m, ms, kind, data) {
    a.mTimeRest = G.TIMER + ms;
    if (kind) warn(m, ms, kind, data);
  }
  const active = () =>
    G.playerAlive && !G.pause && !G.levelChanging && !G.activePanelChange;
  // Mega-Hamster chooses an opening based on distance. At close range he
  // calls the pack. At range he spits, with a limited follow-up in later phases.
  const hamster = H.prototype.update;
  H.prototype.update = function () {
    if (!active() || this.mActor.health <= 0) return hamster.call(this);
    const m = brain(this),
      s = this.mState,
      tier = phase(this.mActor);
    const x = this.mGpx.getX(),
      dir = x > 300 ? -1 : 1;
    const dist = Math.abs(G.player._x - x);
    if (m.state !== s) {
      m.state = s;
      m.cue = null;
      const rest = clamp(
        this.mVarTimeRest + (dist < 140 ? 160 : -60),
        620,
        1100,
      );
      if (s === H.ST_01) warn(m, 1150, "lane", { y: 286, dir: -1 });
      if ([H.ST_D1, H.ST_D2, H.ST_D3, H.ST_14].includes(s))
        wait(this, m, rest, "lane", { y: 286, dir });
      if (s === H.ST_04 || s === H.ST_09) {
        m.pack =
          (dist < 195 || (m.last === "acid" && dist < 315)) &&
          m.last !== "pack";
        m.last = m.pack ? "pack" : "acid";
        wait(this, m, rest, m.pack ? "pack" : "acid", { x, dir });
      }
      if (s === H.ST_06 || s === H.ST_11) {
        m.follow = tier > 1 && dist > 160 && !m.follow;
        wait(this, m, rest + 220, m.follow ? "pack" : "lane", {
          x,
          y: 286,
          dir,
        });
        if (!m.follow) {
          this.mState = s === H.ST_06 ? H.ST_D2 : H.ST_D3;
          m.state = this.mState;
        }
      }
    }
    // A decision only changes the next action at a safe idle boundary.
    if (
      (s === H.ST_04 || s === H.ST_09) &&
      m.pack &&
      G.TIMER >= this.mTimeRest
    ) {
      this.mState = s === H.ST_04 ? H.ST_07 : H.ST_12;
    }
    hamster.call(this);
  };
  // Bat: aim a spread, lock alternating fly-by heights, then dive where
  // the player was when the warning appeared. No homing after the tell.
  const bat = B.prototype.update;
  B.prototype.update = function () {
    if (!active() || this.mActor.health <= 0) return bat.call(this);
    const m = brain(this),
      s = this.mState,
      tier = phase(this.mActor);
    const x = this.mGpx.getX(),
      px = G.player._x,
      py = G.player._y;
    if (m.state !== s) {
      m.state = s;
      m.cue = null;
      const rest =
        1840 - (tier - 1) * 225 + (Math.abs(px - x) < 125 ? 140 : -100);
      if (s === B.ST_02 || s === B.ST_06) {
        // The arc passes deeper against a grounded player.
        this.mb = py > 260 ? 110 + 9 * (tier - 1) : 84;
        wait(this, m, rest);
      }
      if (s === B.ST_10) wait(this, m, rest);
      if (s === B.ST_04 || s === B.ST_08) {
        const dir = x < 300 ? 1 : -1;
        const tilt = clamp(
          (Math.atan2(py - 125, Math.max(35, (px - x) * dir)) * 180) / Math.PI,
          25,
          67,
        );
        m.angle = dir > 0 ? -tilt : 180 + tilt;
        m.fan = 26 - (tier - 1) * 2;
        wait(this, m, rest, "aim", { x, y: 100, angle: m.angle, fan: m.fan });
      }
      if (s === B.ST_05 || s === B.ST_09)
        warn(m, 450, "aim", { x, y: 100, angle: m.angle, fan: m.fan });
      if (s === B.ST_12 || s === B.ST_14) {
        const first = s === B.ST_12;
        m.y = first
          ? py < 220
            ? B.F2_Y
            : B.F3_Y
          : m.y === B.F3_Y
            ? B.F2_Y
            : B.F3_Y;
        wait(this, m, 820 - 80 * (tier - 1), "lane", {
          y: m.y + 28,
          dir: first ? -1 : 1,
        });
      }
      if (s === B.ST_16) {
        m.x = clamp(px, 95, 505);
        wait(this, m, 920 - 80 * (tier - 1), "dive", { x: m.x });
      }
    }
    bat.call(this);
    // Shift the two endpoints together while the actor is offscreen. The
    // game's linear trajectory retains its exact speed and travel distance.
    if (this.mState === B.ST_MOVE_LINEAL && this.mSubAction) {
      const move = this.mSubAction;
      if ((s === B.ST_13 || s === B.ST_15) && Number.isFinite(m.y)) {
        move.mIniY = move.mEndY = m.y;
        this.mGpx.setPosition(move.mIniX, m.y);
      }
      if (s === B.ST_17 && Number.isFinite(m.x)) {
        move.mIniX = move.mEndX = m.x;
        this.mGpx.setPosition(m.x, move.mIniY);
      }
    }
  };
  const shootBoss = P.clsBoss_02.prototype.shoot;
  P.clsBoss_02.prototype.shoot = function () {
    const m = minds.get(this.action);
    if (this.health <= 0) return;
    if (!Number.isFinite(m?.angle)) return shootBoss.call(this);
    G.game.createBulletEnemy(
      "mc_bullet_boss2",
      this.gpx.getX(),
      this.gpx.getY(),
      8,
      G.SHOOT_NORMAL,
      1,
      m.angle - m.fan,
      2 * m.fan,
      3,
      500,
      0.7,
    );
  };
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
    const { x, y } = enemy ? pos(enemy) : cue;
    const { dir, kind } = cue;
    if (kind === "lane") {
      path(dir > 0 ? 22 : 578, y, dir > 0 ? 0 : Math.PI, 556, t, true);
      badge(dir > 0 ? 24 : 576, y, t);
    } else if (kind === "dive") {
      path(x, 50, Math.PI / 2, 308, t, true);
      badge(x, 50, t);
    } else if (kind === "aim") {
      const a = (-cue.angle * Math.PI) / 180;
      const py = enemy ? y - 25 : y;
      if (!enemy)
        for (const offset of [-cue.fan, cue.fan])
          path(x, py, a + (offset * Math.PI) / 180, 100, t, false);
      path(x, py, a, enemy ? 58 : 133, t, false);
      badge(x, enemy ? y - 57 : y - 56, t);
    } else if (kind === "pack" || kind === "acid") {
      badge(x, 177, t);
      path(
        x + dir * 45,
        kind === "pack" ? 330 : 245,
        dir > 0 ? 0 : Math.PI,
        114,
        t,
        false,
      );
    } else {
      badge(x, y - 61, t);
      if (kind === "leap")
        path(x, y - 12, dir > 0 ? -1.1 : -Math.PI + 1.1, 48, t, false);
      else path(x + dir * 16, y - 23, dir > 0 ? 0 : Math.PI, 48, t, false);
    }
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
      if (boss && boss.health > 0) draw(minds.get(boss.action));
      for (const cell of game.world.screenClips || [])
        for (const e of cell?._emenys || [])
          if (e && able(e)) draw(minds.get(e), e);
    } finally {
      ctx.restore();
    }
  }
  return { tick };
})(TProject);
