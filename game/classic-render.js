/* Vector passes retain the original scene order, sprite pivots and display
   transforms. A per-render pool reuses canvases and GPU textures across scenes.
   The original timeline remains responsible for hits and completion events. */
window.ClassicRender = (() => {
  "use strict";
  const G = TProject.Global,
    pools = new Map(),
    frame = new Map(),
    clamp = (v) => Math.max(0, Math.min(1, v));
  const sheets = {
    bat01: [144, 152, 0.62],
    bat02: [144, 152, 0.62],
    bird03: [196, 172, 0.63],
    hamsters02: [115, 138, 0.76],
    worm02: [96, 112],
    fish04: [97, 98],
    fish05: [97, 98],
    runner: [136, 106, 0.55],
    vents: [152, 535],
    mine: [40, 23],
    spit: [39, 69],
    pulse: [49, 122],
    dart: [38, 63],
  };
  function begin() {
    frame.clear();
    for (const p of pools.values()) p.used = 0;
  }
  function surface(key, w, h, res) {
    let p = pools.get(key);
    if (!p) {
      p = { used: 0, slots: [] };
      pools.set(key, p);
    }
    const n = p.used++;
    let v = p.slots[n];
    if (!v) {
      const src = document.createElement("canvas");
      src.width = w * res;
      src.height = h * res;
      const ctx = src.getContext("2d"),
        base = new PIXI.BaseTexture(src, PIXI.scaleModes.LINEAR);
      base.resolution = res;
      const tex = new PIXI.Texture(base),
        sprite = new PIXI.Sprite(tex);
      v = p.slots[n] = { ctx, base, tex, sprite };
    }
    v.ctx.setTransform(res, 0, 0, res, 0, 0);
    v.ctx.clearRect(0, 0, w, h);
    return v;
  }
  function decode(n) {
    if (!n) return;
    if (n.startsWith("mc_enemy_")) {
      if (n.startsWith("mc_enemy_worm02_bullet")) return "spit";
      if (n.startsWith("mc_enemy_bird03_bullet")) return "dart";
      return n.slice(9, n.lastIndexOf("_"));
    }
    if (n.startsWith("mc_bullet_boss2_")) return "pulse";
    if (n.startsWith("mc_hamster_run_")) return "runner";
    if (n.startsWith("mc_mine_")) return "mine";
    if (n.startsWith("mc_toxic_gases_")) return "vents";
  }
  function texture(o) {
    if (
      ![
        "enemy_atlas_1",
        "object_atlas_1",
        "object_atlas_2",
        "bullet_atlas",
      ].includes(o.key)
    )
      return;
    const type = decode(o.frameName),
      dims = sheets[type];
    if (!dims) return;
    const { tx, ty } = o.worldTransform;
    if (
      tx < -135 ||
      tx > 735 ||
      ty < -170 ||
      ty > (type === "vents" ? 920 : 535)
    )
      return;
    const anim = o.animations?.currentAnim,
      state = anim?.name || "STAND";
    const n = Math.max(1, anim?._frames?.length || anim?.frameTotal || 1),
      i = anim?._frameIndex || 0;
    const q = clamp(i / (anim?.loop ? n : Math.max(1, n - 1)));
    // Enemies on the same animation frame may face different targets.
    const face = window.Tactics?.expression(o);
    const key = face ? o : [type, state, i, o.anchor.x, o.anchor.y].join("/");
    if (frame.has(key)) return frame.get(key);
    const [w, h] = dims,
      { ctx, base, tex } = surface(type, w, h, type === "vents" ? 2 : 3);
    const pivot = dims[2] ?? o.anchor.y;
    if (dims[2]) {
      const r = base.resolution;
      tex.trim = tex.trim || new PIXI.Rectangle(0, 0, w * r, h * r);
      tex.trim.y = (o.anchor.y - pivot) * h * r;
    }
    ctx.translate(w * o.anchor.x, h * pivot);
    ClassicWildlife.draw(ctx, type, Remaster.clock.now / 1000, state, q, face);
    base.dirty();
    frame.set(key, tex);
    return tex;
  }
  function pose(label) {
    if (label.includes("BOSS")) return "shoot";
    if (label.startsWith("SHOOT") || label.includes("PUNCH")) return "attack";
    if (label.startsWith("WALK") || label.startsWith("RUN")) return "move";
    if (label.startsWith("FALL")) return "fall";
    if (label.startsWith("JUMP")) return "jump";
    if (label.includes("HIT")) return "hurt";
    return (
      { CHANGE: "change", WIN: "win", WIN_SHORT: "pickup", DIE: "die" }[
        label
      ] || "idle"
    );
  }
  function proxy(v) {
    const name =
      v._visual?.armature?.name || v._visual?.armature?._armatureData?.name;
    const ben = G.player?._playerDBSprite === v && G.activePlayer === 1;
    const hamster = name === "_db/boss1/BOSS",
      bat = name === "_db/boss2/BOSS";
    if (!ben && !hamster && !bat) return;
    const clock = Remaster.clock.now / 1000;
    const label = v.currentLabel || v._currentLabel || "STAND";
    const a = v.animation.lastAnimationState;
    const q = clamp(a?.totalTime ? a.currentTime / a.totalTime : 0);
    const solo = G.pieceModulator?.mGpxBoss === v;
    const chase = G.bossReturn?._dbBossSpr === v;
    const parent = solo ? v : v.parent;
    const t = parent.worldTransform;
    if (!ben && (t.tx < -220 || t.tx > 820 || t.ty < -240 || t.ty > 650))
      return false;
    const dive = bat && label === "ATTACK2";
    const W = ben ? 156 : dive ? 212 : 320,
      H = ben ? 124 : dive ? 172 : 300;
    const { ctx, base, sprite } = surface(
      ben ? "heroRig" : dive ? "diveRig" : "bossRig",
      W,
      H,
      ben ? 4 : dive ? 7 : 3,
    );
    sprite.worldAlpha = v.worldAlpha;
    sprite.anchor.set(0.5, ben ? 0.82 : 0.5);
    const matrix = sprite.worldTransform;
    const inv = solo
      ? 1 / Math.abs(v.scale.x || 1)
      : bat && ["AGONIZE", "FALL", "DIE"].includes(label)
        ? 1 / Math.abs(parent.scale.x || 1)
        : 1;
    matrix.a = t.a * inv;
    matrix.b = t.b * inv;
    matrix.c = t.c * inv;
    matrix.d = t.d * inv;
    matrix.tx = t.tx;
    matrix.ty = t.ty;
    ctx.save();
    ctx.translate(W * 0.5, H * sprite.anchor.y);
    if (ben) {
      let mode = pose(label),
        progress = q;
      const dir = /_L$/.test(label)
        ? -1
        : /_R$/.test(label) || mode === "shoot"
          ? 1
          : G.player.action?.mDir === G.DIR_LEFT
            ? -1
            : 1;
      if (mode === "die")
        progress = Math.max(
          q,
          1 - (a?.totalTime ? Math.max(0, 0.6 - a.currentTime) / 0.6 : 1),
        );
      ctx.scale(1.025 * dir, 1.025);
      paintBen(ctx, clock, mode, progress);
    } else {
      const health = G.boss?.health,
        initial = G.boss?.initHealth;
      const phase =
        health > 0 && initial
          ? health / initial > 0.6667
            ? 1
            : health / initial > 0.3333
              ? 2
              : 3
          : 1;
      const back = chase || solo;
      const face = back ? null : window.Tactics?.bossExpression();
      if (hamster) {
        const y = back
          ? solo
            ? 52
            : G.actionEndEscene
              ? -49
              : -3
          : ["STAND_SMALL", "LEFT_SMALL", "MUTATE"].includes(label)
            ? 31
            : 76;
        ctx.translate(0, y);
        ctx.scale(back ? 1.1 : 1, back ? 1.1 : 1);
        paintHamster(ctx, clock, label, q, phase, face);
      } else {
        const y = back
          ? solo
            ? -53
            : -28
          : label === "ATTACK2"
            ? 0
            : label === "DIE"
              ? 20
              : 25;
        ctx.translate(0, y);
        if (back) ctx.scale(1.18, 1.18);
        paintBat(ctx, clock, label, q, phase, face);
      }
    }
    ctx.restore();
    base.dirty();
    return sprite;
  }
  const db = TProject.DBSprite.prototype;
  for (const method of ["_renderCanvas", "_renderWebGL"]) {
    const draw = db[method];
    db[method] = function (session) {
      if (
        !HDCharacters.enabled ||
        !this.visible ||
        this.alpha <= 0 ||
        !this.parent
      )
        return draw.apply(this, arguments);
      const actor = proxy(this);
      if (actor === false) return;
      if (!actor) return draw.apply(this, arguments);
      actor[method](session);
    };
  }
  return { begin, texture };
})();
