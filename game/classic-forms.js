/* The classic campaign has time-limited transformations and scripted sequences
   that use specific DragonBones events. Reuse that schedule for the extra
   powers, with independent animation, locomotion, melee and projectile profiles. */
(() => {
  const P = TProject,
    G = P.Global,
    canvas = document.querySelector("#avatars"),
    c = canvas.getContext("2d");
  const shortcuts = {
    53: 5,
    54: 6,
    55: 7,
    56: 8,
    57: 9,
    101: 5,
    102: 6,
    103: 7,
    104: 8,
    105: 9,
    81: 10,
    69: 11,
    82: 12,
  };
  let slot = 0,
    owner,
    avatar,
    clock = 0,
    attackAt = -2,
    flash = 0,
    prior = 0,
    hurt = 0,
    previousLife = 100,
    flight = 0,
    phase = 0,
    held = false;
  const form = () =>
    G.activePlayer === G.PLAYER_HEATBLAST ? Frontier.forms[slot || 1] : null;
  const active = () => G.player === owner && form() && slot > 4;
  const clear = () => {
    if (avatar) avatar.alpha = 1;
    avatar = null;
    slot = 0;
    owner = null;
    prior = 0;
    flash = flight = phase = hurt = 0;
    held = false;
    c.clearRect(0, 0, 600, 400);
  };
  function choose(n) {
    if (slot !== n) {
      attackAt = -2;
      flash = 0.35;
    }
    slot = n;
    owner = G.player;
  }
  const original = P.clsGame.prototype.createBulletPlayer;
  // Use the original world's projectile contacts and boss damage callbacks.
  const projectiles = {
    6: [10, 485, 1, 3, 22, -37],
    7: [14, 132, 3, 1, 0, -34],
    8: [9, 127, 4, 1, 0, -35],
    9: [8, 400, 2, 1, 0, -20],
    10: [9, 420, 2, 2, 13, -44],
    11: [10, 90, 5, 1, 0, -34],
    12: [17, 590, 3, 1, 0, -54],
    13: [10, 175, 3, 1, 0, -32],
  };
  P.clsGame.prototype.createBulletPlayer = function (...a) {
    attackAt = clock;
    if (!active() || a[0] !== "mc_player_bullet")
      return original.apply(this, a);
    const f = form();
    const [speed, range, damage, count, spread, dy] = projectiles[f.id];
    const start = this.mzBullets.length;
    a[2] = G.player.action.y + dy;
    a[3] = speed;
    a[6] -= spread * 0.5;
    a[7] = spread;
    a[8] = count;
    a[9] = range;
    original.apply(this, a);
    for (let i = start; i < this.mzBullets.length; i++) {
      const b = this.mzBullets[i];
      b.extra = f;
      b.mDamage = damage;
      b.mGpx.alpha = 0;
    }
    if (f.id === 7 || f.id === 13) phase = f.id === 13 ? 0.26 : 0.15;
  };
  const hit = P.TactionPlayer.prototype.hit;
  P.TactionPlayer.prototype.hit = function (amount, ...rest) {
    if (active() && this === G.player.action) {
      if (phase > 0) return;
      const id = form().id;
      if ((id === 6 || id === 8) && (!amount || (amount < 0 && amount > -60)))
        amount = Math.ceil((amount || -21) * 0.72);
    }
    return hit.call(this, amount, ...rest);
  };
  const step = P.TactionPlayer.prototype.updatePosition;
  P.TactionPlayer.prototype.updatePosition = function () {
    if (active() && this === G.player.action && G.playerAlive && !G.pause) {
      const id = form().id;
      if (id === 10 || id === 13) {
        if (this.onground) flight = 39;
        else if (this.dy > 0 && held && flight > 0) {
          --flight;
          this.dy = Math.min(this.dy, id === 10 ? -1 : 0.65);
        }
      }
      if (phase > 0 && this.onground)
        this.dx = (this.mDir === G.DIR_LEFT ? -1 : 1) * (id === 7 ? 10 : 7);
    }
    return step.call(this);
  };
  function projectile(b) {
    if (!b.extra || b.state === G.ST_KILL || !b.mGpx) return;
    const { id, color } = b.extra;
    c.save();
    c.translate(b.mGpx.x + G.world._x, b.mGpx.y + G.world._y);
    c.rotate((-b.mAngleDir * Math.PI) / 180);
    c.lineJoin = "round";
    c.strokeStyle = "#081a21";
    c.lineWidth = 2;
    c.fillStyle = color;
    if (id === 9 || id === 10) {
      c.beginPath();
      c.arc(0, 0, 7, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = "#fffeef";
      c.beginPath();
      c.arc(1, -2, 2.5, 0, Math.PI * 2);
      c.fill();
    } else {
      const tail = id === 12 ? -52 : id === 6 ? -11 : -25;
      c.beginPath();
      c.moveTo(tail, 0);
      c.lineTo(-4, -5);
      c.lineTo(12, 0);
      c.lineTo(-4, 5);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(tail + 4, 0);
      c.lineTo(-3, -3.2);
      c.lineTo(8, 0);
      c.fillStyle = "white";
      c.fill();
    }
    c.restore();
  }
  function tick(hd) {
    const p = G.player,
      a = p?.action;
    if (!a || !G.world || !G.game) return;
    if (owner && owner !== p) clear();
    if (slot && G.activePlayer !== 4 && G.playerTemp !== 4) choose(0);
    if (!G.pause) {
      clock += 1 / 60;
      flash = Math.max(0, flash - 1 / 60);
      phase = Math.max(0, phase - 1 / 60);
      hurt = Math.max(0, hurt - 1 / 60);
    }
    if (avatar && avatar !== p._playerDBSprite) avatar = null;
    if (avatar) avatar.alpha = 1;
    if (G.playerEnergyLife < previousLife) hurt = 0.17;
    previousLife = G.playerEnergyLife;
    const z = hd ? 3 : 2;
    if (canvas.width !== 600 * z) {
      canvas.width = 600 * z;
      canvas.height = 400 * z;
    }
    c.setTransform(z, 0, 0, z, 0, 0);
    c.clearRect(0, 0, 600, 400);
    if (G.activePlayer === 4) {
      a.DX_MAX = active()
        ? { 6: 5, 7: 9, 8: 5, 9: 7, 10: 6, 11: 7, 12: 6, 13: 7 }[form().id]
        : 6;
      a.DX_MAX_JUMP = a.DX_MAX - 1;
    }
    for (const b of G.game.mzBullets || []) projectile(b);
    const id = form()?.id || G.activePlayer;
    if (
      (!hd && id < 6) ||
      !id ||
      id === 1 ||
      !p._playerDBSprite ||
      !G.playerAlive ||
      G.levelChanging ||
      !p.mGpx?.visible
    )
      return;
    if (id !== prior) {
      flash = 0.27;
      prior = id;
      attackAt = -2;
    }
    const anim = p.currentAnimName || "";
    const flying = !a.onground;
    const strike =
      !!a.shooting || !!a.mSpecial || /SHOOT|ATTACK|PUNCH|SPIN/.test(anim);
    if (strike && clock - attackAt > 0.49) attackAt = clock;
    const st =
      hurt > 0
        ? "hurt"
        : strike || clock - attackAt < 0.31
          ? "attack"
          : flying
            ? a.dy < 0
              ? "jump"
              : "fall"
            : Math.abs(a.dx) > 0.25
              ? "move"
              : "idle";
    let q =
      st === "hurt"
        ? 1 - hurt / 0.17
        : st === "attack"
          ? Math.min(1, (clock - attackAt) / 0.37)
          : st === "jump"
            ? 1 + a.dy / 17
            : st === "fall"
              ? a.dy / 12
              : 0;
    const dir = /_L$/.test(anim)
      ? -1
      : /_R$/.test(anim)
        ? 1
        : a.mDir === G.DIR_LEFT
          ? -1
          : 1;
    avatar = p._playerDBSprite;
    avatar.alpha = 0;
    c.save();
    c.translate(p._x, p._y);
    c.scale(dir * 1.23, 1.23);
    c.globalAlpha = (p.mGpx.alpha ?? 1) * (phase > 0 ? 0.49 : 1);
    Frontier.drawAlien(c, id, clock, st, Math.max(0, Math.min(1, q)));
    if (flash > 0) {
      c.strokeStyle = "#bcff26";
      c.lineWidth = 12 * flash;
      c.beginPath();
      c.arc(0, -31, 55 * (1 - flash / 0.36), 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }
  window.ClassicForms = {
    tick,
    clear,
    choose,
    shortcuts,
    get id() {
      return form()?.id || G.activePlayer;
    },
    get name() {
      return active() ? form().name.toUpperCase() : null;
    },
    jump(down) {
      held = down;
    },
  };
})();
