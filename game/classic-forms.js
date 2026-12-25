/* Campaign bridge. The legacy world still advances the enemies, hazards,
   stage progression and cinematics. Player motion and attacks run in Omni
   with the exact Operation Mutant form table and a 1/60 s simulation step. */
(() => {
  "use strict";
  const P = TProject,
    G = P.Global,
    input = PursuitControls,
    forms = Frontier.forms,
    dt = 1 / 60;
  const canvas = document.querySelector("#avatars"),
    c = canvas.getContext("2d");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const dir = (id) => (id === G.DIR_LEFT ? -1 : 1);
  let owner,
    hero,
    avatar,
    clock = 0,
    shots = [],
    dust = [],
    standing = null,
    track = new WeakMap();
  function reveal() {
    if (avatar?.game) avatar.visible = true;
    avatar = null;
  }
  function clear() {
    Wrist.reset();
    reveal();
    owner = hero = standing = null;
    clock = 0;
    shots = [];
    dust = [];
    track = new WeakMap();
    c.clearRect(0, 0, 600, 400);
    input.reset();
  }
  function attach(p) {
    reveal();
    shots = [];
    dust = [];
    clock = 0;
    standing = null;
    track = new WeakMap();
    owner = p;
    const a = p.action;
    hero = {
      form: 0,
      x: a.x,
      y: a.y,
      vx: 0,
      vy: 0,
      ground: !!a.onground,
      face: dir(a.mDir),
      hp: G.playerEnergyLife,
      inv: 0,
      cool: 0,
      rate: 1,
      swing: 0,
      change: 0,
      flash: 0,
      grace: 0,
      jump: 0,
      dash: 0,
      fly: 0,
      buffer: 0,
      stomps: 0,
    };
    G.infiniteTransformation = true;
  }
  function burst(x, y, color, n = 8, speed = 105) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        vel = (0.32 + Math.random()) * speed;
      dust.push({
        x,
        y,
        vx: Math.cos(a) * vel,
        vy: Math.sin(a) * vel - 46,
        color,
        age: 0,
        max: 0.17 + Math.random() * 0.28,
        r: 1.25 + Math.random() * 2.45,
      });
    }
  }
  function choose(index) {
    if (
      !forms[index] ||
      G.actionEndEscene ||
      G.pieceModulator ||
      !G.playerActiveChange ||
      G.playerTemp ||
      !G.playerAlive ||
      !G.mode_collision ||
      G.pause
    )
      return;
    if (owner !== G.player) attach(G.player);
    if (index === hero.form) return;
    const id = forms[index].id;
    // The eight additional forms share the ranged legacy collision rig.
    const rig = id > 5 ? G.PLAYER_HEATBLAST : id;
    if (rig !== G.activePlayer) {
      G.playerTemp = rig;
      G.player.activeActionPlayer();
    }
    Omni.cancelRoll(hero);
    hero.previous = hero.form;
    hero.form = index;
    hero.change = Omnitrix.active ? 0.075 : 0.27;
    hero.dash = hero.swing = 0;
    hero.cool = Omnitrix.active ? 0.04 : 0.13;
    hero.rate = 0.27;
    hero.lock = null;
    if (input.pressed("Space")) hero.buffer = 0.4;
    burst(hero.x, hero.y - 33, "#baff14", 22, 153);
    Frontier.sound(27, 0.27);
  }
  function collect() {
    P.BaseGame.instance.game.stage.updateTransform();
    const foes = [];
    function add(ref, box, type, hp) {
      if (!ref || !box?.parent || hp <= 0) return;
      const b = box.getBounds();
      if (
        b.width < 1 ||
        b.height < 1 ||
        b.x + b.width < 0 ||
        b.x > 600 ||
        b.y + b.height < 0 ||
        b.y > 400
      )
        return;
      const x = b.x + b.width * 0.5 - G.world._x,
        y = b.y + b.height - G.world._y;
      if (!Number.isFinite(x + y)) return;
      const e = track.get(ref) || { ref, type, x, y };
      e.aimX = clamp((x - e.x) * 60, -180, 180);
      e.aimY = clamp((y - e.y) * 60, -260, 260);
      Object.assign(e, {
        x,
        y,
        h: b.height,
        w: b.width,
        hp,
        isBoss: type === "boss",
      });
      track.set(ref, e);
      foes.push(e);
    }
    for (const cell of G.world.screenClips) {
      for (const e of cell._emenys) {
        if (e.state !== G.ST_KILL && e.numLife > 0 && e.currentFrame !== "DIE")
          add(e, e.collision, "minion", e.numLife);
      }
      for (const mine of cell._mineArray)
        if (mine.state !== G.ST_KILL && mine.mGpx?.parent) {
          if (forms[hero.form].id === 2 && !mine._showVisual) {
            mine.activeAnimation("ALERT");
            mine._showVisual = true;
          }
          add(mine, mine.collision, "mine", 1);
        }
    }
    const boss = G.boss;
    if (boss) {
      if (boss.isCollisionActive())
        add(boss, boss.gpx.collisionPunchBullet, "boss", boss.health);
      const pack = boss.action?.mHamsterSet;
      for (let i = 0; i < (pack?.getCount() || 0); i++) {
        const runner = pack.getObject(i);
        add(runner, runner?.mGpx?.collision, "runner", 1);
      }
    }
    return foes;
  }
  function strike(e, damage, color) {
    if (e.hp <= 0) return;
    const a = e.ref;
    if (e.type === "boss") {
      if (a !== G.boss || !a.isCollisionActive()) return;
      const before = a.health;
      a.processHit(G.DAMAGE_FIXED, Math.max(1, Math.round(damage * 0.62)), 0);
      e.hp = a.health;
      if (e.hp === before) return;
      Frontier.sound(10, 0.13);
    } else if (e.type === "runner") {
      const pack = G.boss?.action?.mHamsterSet;
      if (!pack) return;
      a.processHit(G.DAMAGE_TOTAL, 0, 0);
      pack.remove(a);
      a.free();
      e.hp = 0;
    } else if (e.type === "mine") {
      G.game.createEffect("mc_fx_mine_explosion", e.x, e.y);
      Frontier.sound(25, 0.21);
      a.free();
      e.hp = 0;
    } else {
      if (a.state === G.ST_KILL || a.numLife <= 0) return;
      a.hit(Math.max(1, Math.round(damage / 3)));
      e.hp = a.numLife;
    }
    burst(e.x, e.y - e.h * 0.49, color, e.isBoss ? 15 : 10);
  }
  function shoot(x, y, vx, vy, r, color, damage, enemy, type, life) {
    shots.push({
      x,
      y,
      vx,
      vy,
      r,
      color,
      damage,
      type,
      life,
      target: hero.lock,
    });
  }
  function projectiles(foes) {
    for (const s of shots) {
      s.life -= dt;
      // Mild tracking corrects a moving bat's elevation. Outer crystal shards
      // keep the fan instead of all converging on the same pixel.
      const a = s.target;
      if (
        a &&
        a.hp > 0 &&
        foes.includes(a) &&
        s.type !== "shard" &&
        s.type !== "wave"
      ) {
        const dx = a.x - s.x,
          dy = a.y - a.h * 0.46 - s.y,
          dist = Math.hypot(dx, dy),
          speed = Math.hypot(s.vx, s.vy);
        if (dist > 8 && dx * s.vx + dy * s.vy > 0) {
          const u = 0.13;
          s.vx += ((speed * dx) / dist - s.vx) * u;
          s.vy += ((speed * dy) / dist - s.vy) * u;
        }
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      for (const e of foes) {
        if (
          e.hp <= 0 ||
          Math.abs(e.x - s.x) > e.w * 0.5 + s.r ||
          s.y < e.y - e.h - s.r ||
          s.y > e.y + s.r
        )
          continue;
        strike(e, s.damage, s.color);
        s.life = 0;
        break;
      }
    }
    shots = shots.filter((s) => s.life > 0);
  }
  function platforms() {
    const list = [];
    for (const cell of G.world.screenClips) {
      if (!cell.mGpx) continue;
      for (const b of cell.hitTerrains || []) {
        if (!b?.parent) continue;
        const moving = cell._platforms.find((p) => p.mGpx === b);
        if (
          moving instanceof P.clsPlatformFall &&
          moving.state !== P.clsPlatformFall.ST_START
        )
          continue;
        const x = cell.mGpx.x + b.x,
          y = cell.mGpx.y + b.y;
        list.push({
          x,
          y,
          r: x + b.width,
          h: b.height,
          p: moving,
          thin: b.name === "NoHit" || b.height <= 30,
        });
      }
    }
    return list;
  }
  // Carry the rider once, on exactly the same simulation tick as the lift.
  for (const [name, k] of [
    ["moveHorizontal", "x"],
    ["moveVertical", "y"],
  ]) {
    P.clsPlatformObject.prototype[name] = function () {
      const mask = this.mGpxMask;
      if (mask[k] < this.limit_min || mask[k] > this.limit_max)
        this.speed *= -1;
      mask[k] += this.speed;
      this.mGpx[k] += this.speed;
      if (standing === this && owner === G.player && hero?.ground)
        hero[k] = G.player.action[k] += this.speed;
    };
  }
  function contacts(m, fromX, fromY, foes) {
    standing = null;
    const surfaces = platforms();
    if (m.y < 64) {
      m.vy = Math.max(0, m.vy);
      m.y = 64;
    }
    // The original high cliffs are solid. Thin ledges are one-way, like
    // Operation Mutant, so a jump from below never sticks in an elevator.
    for (const s of surfaces) {
      if (s.thin || m.y <= s.y + 5 || m.y >= s.y + s.h - 1 || fromY < s.y + 3)
        continue;
      if (fromX <= s.x - 7 && m.x > s.x - 7) m.x = s.x - 7;
      if (fromX >= s.r + 7 && m.x < s.r + 7) m.x = s.r + 7;
    }
    const wasGround = m.ground;
    m.ground = false;
    if (m.vy < 0) return;
    let at = Infinity;
    for (const s of surfaces) {
      if (
        m.x < s.x - 7 ||
        m.x > s.r + 7 ||
        fromY > s.y + (m.vy < 80 ? 10 : wasGround ? 4 : 1.5) ||
        m.y < s.y - (wasGround ? 3 : 0) ||
        s.y >= at
      )
        continue;
      standing = s.p;
      at = s.y;
    }
    if (m.vy > 50 && !wasGround) {
      for (const e of foes) {
        if (
          e.isBoss ||
          e.type === "mine" ||
          e.hp <= 0 ||
          Math.abs(m.x - e.x) > e.w * 0.46 + 9
        )
          continue;
        const head = e.y - e.h * 0.92;
        if (
          head > at + 3 ||
          fromY > head + Math.min(15, e.h * 0.44) ||
          m.y < head - 1
        )
          continue;
        m.y = head;
        m.vy = input.pressed("ArrowUp", "KeyK") ? -475 : -382;
        m.grace = m.jump = 0;
        m.inv = Math.max(0.21, m.inv);
        m.stomps++;
        standing = null;
        strike(e, 7, "#d4ff43");
        Frontier.sound(1, 0.18);
        burst(m.x, m.y, "#fffab2", 8);
        return;
      }
    }
    if (at !== Infinity) {
      if (m.vy > 385) burst(m.x, at, "#ffe192", 5, 50);
      m.y = at;
      m.vy = 0;
      m.ground = true;
    }
  }
  function step(p) {
    const a = p.action,
      m = hero;
    if (G.pause || G.levelChanging) return;
    if (G.activePlayer === 1 && m.form !== 0 && !G.playerTemp) m.form = 0;
    m.x = a.x;
    m.y = a.y;
    m.hp = G.playerEnergyLife;
    const oldX = m.x,
      oldY = m.y;
    clock += dt;
    const foes = collect();
    const arena = [2, 5].includes(G.level);
    Omni.move(m, dt, {
      foes,
      pressed: input.pressed,
      tap: input.tap,
      forms,
      sound: Frontier.sound,
      burst,
      shoot,
      strike,
      accent: "#baff14",
      shake: () => burst(m.x, m.y, "#fc8448", 12, 140),
      autoFire: Remaster.autoFire,
      left: p.x_limit_lf,
      right: p.x_limit_rg,
      vertical: arena ? 1.13 : 1.42,
    });
    input.consume();
    contacts(m, oldX, oldY, foes);
    Omni.animate(m, forms[m.form], oldX, dt);
    Wrist.step(m, dt, "story");
    projectiles(foes);
    if (m.hp > G.playerEnergyLife)
      G.game.updateEnergyLife(m.hp - G.playerEnergyLife);
    a.x = m.x;
    a.y = m.y;
    a.dx = m.vx / 60;
    a.dy = m.vy / 60;
    a.onground = m.ground;
    a.jumping = !m.ground;
    a.mDir = m.face > 0 ? G.DIR_RIGHT : G.DIR_LEFT;
    a.shooting = !!m.swing;
    a.mSpecial = !!m.dash;
    const walk = m.motion.state === "move",
      side = m.face > 0 ? "RIGHT" : "LEFT";
    a.state =
      G[
        "ST_PLAYER_" +
          (m.ground ? (walk ? "WALK" : "STAND") : "JUMP") +
          "_" +
          side
      ];
    const label =
      (m.ground ? (walk ? "WALK" : "STAND") : m.vy < 0 ? "JUMP" : "FALL") +
      (m.face > 0 ? "_R" : "_L");
    if (!G.playerTemp && p.currentAnimName !== label)
      p.changePlayerAnimation(label);
    a.moveWorld();
    for (const d of dust) {
      d.age += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 410 * dt;
    }
    dust = dust.filter((d) => d.age < d.max);
  }
  const update = P.clsPlayer.prototype.update;
  P.clsPlayer.prototype.update = function () {
    if (owner !== this) attach(this);
    if (!G.mode_collision || !G.playerAlive || G.actionEndEscene)
      return update.call(this);
    const a = this.action,
      legacy = a.checkState;
    a.checkState = () => step(this);
    try {
      return update.call(this);
    } finally {
      a.checkState = legacy;
    }
  };
  const hit = P.clsPlayer.prototype.hit;
  P.clsPlayer.prototype.hit = function (n) {
    if (owner !== this || !hero || !G.playerAlive) return hit.call(this, n);
    if (
      hero.dash ||
      hero.inv > 0 ||
      G.invincible ||
      !G.mode_collision ||
      G.levelChanging
    )
      return;
    hero.inv = 1.03;
    hero.flash = 0.25;
    hero.vy = -194;
    hero.vx = -hero.face * 145;
    hero.ground = false;
    hero.swing = hero.dash = 0;
    burst(hero.x, hero.y - 30, "#ff6447", 10);
    G.game.updateEnergyLife(n <= -60 ? n : G.boss ? -17 : -10);
    Frontier.sound(12, 0.2);
  };
  function tick(hd) {
    const p = G.player;
    if (!p?.action) return;
    if (owner !== p) attach(p);
    const z = hd && !TouchPad.enabled ? 3 : 2;
    if (canvas.width !== 600 * z) {
      canvas.width = 600 * z;
      canvas.height = 400 * z;
    }
    c.setTransform(z, 0, 0, z, 0, 0);
    c.clearRect(0, 0, 600, 400);
    if (
      !G.mode_collision ||
      !G.playerAlive ||
      G.actionEndEscene ||
      G.levelChanging ||
      !p.mGpx?.visible
    ) {
      reveal();
      return;
    }
    // A single playable rig is required for simultaneous upper and lower
    // body tracks. The classic graphics option still changes scenery and NPCs.
    avatar = p._playerDBSprite;
    avatar.visible = false;
    c.save();
    c.translate(G.world._x, G.world._y);
    Frontier.paintCampaign(c, hero, shots, clock, true);
    for (const d of dust) {
      c.globalAlpha = 1 - d.age / d.max;
      c.fillStyle = d.color;
      c.beginPath();
      c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  window.ClassicForms = {
    choose,
    quick() {
      if (Omnitrix.active && hero) choose(hero.previous ?? (hero.form ? 0 : 1));
    },
    clear,
    tick,
    supportedBy(p) {
      return owner === G.player && !!hero?.ground && standing === p;
    },
    get name() {
      return hero ? forms[hero.form].name.toUpperCase() : null;
    },
    get id() {
      return hero ? forms[hero.form].id : 1;
    },
    get form() {
      return hero?.form ?? 0;
    },
    get watchAvailable() {
      return !!(
        hero &&
        !G.actionEndEscene &&
        !G.pieceModulator &&
        G.playerActiveChange &&
        !G.playerTemp &&
        G.playerAlive &&
        G.mode_collision &&
        !G.pause &&
        !G.levelChanging
      );
    },
    get canRoll() {
      return !!(hero && hero.form === 0 && hero.ground);
    },
    get viewportPosition() {
      const p = G.player;
      return p ? { x: p._x / 600, y: p._y / 400 } : null;
    },
    get dodgeReady() {
      return Omni.dodgeReady(hero);
    },
    get ready() {
      return hero ? clamp(1 - hero.cool / hero.rate, 0, 1) : 1;
    },
    get projectileCount() {
      return shots.length;
    },
    get stomps() {
      return hero?.stomps || 0;
    },
    get target() {
      return hero?.lock?.type || null;
    },
  };
})();
