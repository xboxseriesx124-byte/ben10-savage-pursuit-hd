// Isolated Canvas2D player for the original banner armatures in Frontier.
// Read-only: no clock registration, animation events, audio, or Phaser sprites.
window.Heroes = (() => {
  "use strict";
  const rad = Math.PI / 180,
    tau = Math.PI * 2;
  let rig, fps;
  // The legacy DragonBones export stores each animated bone in global space.
  // Bake its entry pivot into its position, leaving display pivots independent.
  function key(entry, binding, start) {
    const m = entry.transform;
    if (!m || entry.hide || !binding) return { start };
    const a = m.skY * rad,
      b = m.skX * rad;
    const x = m.x + Math.cos(a) * m.scX * m.pX - Math.sin(b) * m.scY * m.pY;
    const y = m.y + Math.sin(a) * m.scX * m.pX + Math.cos(b) * m.scY * m.pY;
    const value = [
      x,
      y,
      a,
      b,
      m.scX,
      m.scY,
      (entry.colorTransform?.aM ?? 100) / 100,
    ];
    return {
      start,
      value,
      binding,
      n: entry.duration,
      turns: entry.tweenRotate || 0,
    };
  }
  function angleDelta(x) {
    return x - tau * Math.round(x / tau);
  }
  function tangent(a, b) {
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  }
  // Monotone interpolation between keys, with a hard cut when the cel changes.
  function lane(track, bindings, loop) {
    let cursor = 0;
    const keys = track.frame.map((frame) => {
      const k = key(frame, bindings[frame.displayIndex ?? 0], cursor);
      cursor += frame.duration;
      return k;
    });
    const frames = [];
    for (let i = 0; i < keys.length; i++) {
      const f = keys[i],
        g = keys[i + 1] || (loop && keys[0]);
      if (!f.value) continue;
      for (let j = f.start; j < f.start + f.n; j++) frames[j] = f;
      if (!g || g.binding !== f.binding || g === f) continue;
      const v = f.value,
        b = g.value;
      if (v[4] * b[4] <= 0 || v[5] * b[5] <= 0) continue;
      f.step = v.map((x, k) => {
        const delta = b[k] - x;
        if (k !== 2 && k !== 3) return delta;
        return (
          angleDelta(delta) +
          (f.turns ? tau * (f.turns - Math.sign(f.turns)) : 0)
        );
      });
    }
    for (let i = 0; i < keys.length; i++) {
      const f = keys[i],
        p = keys[i - 1] || (loop && keys[keys.length - 1]),
        g = keys[i + 1] || (loop && keys[0]);
      if (!f.step) continue;
      f.left = [];
      f.right = [];
      for (let k = 0; k < 7; k++) {
        const d = f.step[k];
        f.left[k] = p.step ? tangent((p.step[k] * f.n) / p.n, d) - d : 0;
        f.right[k] = g.step ? d - tangent(d, (g.step[k] * f.n) / g.n) : 0;
      }
    }
    return frames;
  }
  function load(game) {
    if (rig) return;
    const data = game.cache.getJSON("bannerdragonBonesData"),
      atlas = game.cache.getJSON("bannertextureData").SubTexture;
    const sheet = game.cache.getImage("bannertexture");
    const images = new Map(
      atlas.map(({ name, x, y, width, height }, id) => [
        name,
        { id, source: sheet, x, y, w: width, h: height },
      ]),
    );
    const ids = new Map(data.armature.map(({ name }, id) => [name, id]));
    function bind({ name, transform: t, type }) {
      const child = type === "armature" ? ids.get(name) : undefined;
      return {
        child,
        texture: images.get(name),
        x: t.x - (t.pX || 0),
        y: t.y - (t.pY || 0),
      };
    }
    fps = data.frameRate;
    rig = [];
    for (const id of [
      6, 7, 8, 9, 11, 13, 15, 17, 18, 20, 21, 22, 23, 24, 25, 27, 29, 31, 33,
      35, 37, 39, 41, 45, 47, 50, 58, 59, 60, 61, 62, 63,
    ]) {
      const arm = data.armature[id],
        clip = arm.animation[0];
      const tracks = new Map(clip.timeline.map((t) => [t.name, t]));
      const loop =
        [6, 7, 9, 11, 13, 20, 21, 22, 25, 27, 37, 39].includes(id) || id >= 58;
      const layers = arm.skin[0].slot.map((slot) =>
        lane(tracks.get(slot.parent), slot.display.map(bind), loop),
      );
      rig[id] = { duration: clip.duration, layers };
    }
  }
  const out = new Float64Array(7);
  function sample(f, time) {
    if (!f.step) return f.value;
    const u = (time - f.start) / f.n,
      a = u * (1 - u) * (1 - u),
      b = u * u * (1 - u);
    for (let k = 0; k < 7; k++)
      out[k] = f.value[k] + u * f.step[k] + a * f.left[k] + b * f.right[k];
    return out;
  }
  function play(ctx, clip, time) {
    const tick = Math.min(clip.duration - 1, Math.floor(time));
    for (const layer of clip.layers) {
      const f = layer[tick];
      if (!f) continue;
      const v = sample(f, time);
      if (v[6] <= 0) continue;
      const { child, texture, x, y } = f.binding;
      ctx.save();
      ctx.globalAlpha *= Math.min(v[6], 1);
      ctx.transform(
        Math.cos(v[2]) * v[4],
        Math.sin(v[2]) * v[4],
        -Math.sin(v[3]) * v[5],
        Math.cos(v[3]) * v[5],
        v[0],
        v[1],
      );
      if (child != null) {
        ctx.translate(x, y);
        play(ctx, rig[child], time % rig[child].duration);
      } else if (texture) {
        // Match the original aerial swipe to a ground-level hit.
        if (texture.id === 83) {
          ctx.translate(11, 31);
          ctx.scale(0.8, 0.56);
        } else if (texture.id === 84) {
          ctx.translate(14, -8);
          ctx.scale(0.84, 0.73);
        }
        const src = window.HDCharacters.part(texture.id) || texture;
        ctx.drawImage(
          src.source,
          src.x,
          src.y,
          src.w,
          src.h,
          x,
          y,
          texture.w,
          texture.h,
        );
      }
      ctx.restore();
    }
  }
  // Each pose is authored at a different size and origin. Anchor at the
  // planted foot, letting the gait and airborne keys move relative to it.
  // Values are clip id, center x, floor y, stage scale, and optional speed.
  const profiles = [
    null,
    {
      idle: [37, 0, 35, 0.92],
      move: [39, -21, 54, 0.95, 1.3],
      jump: [45, 1, 36, 0.91],
      fall: [47, 2, 42, 0.91],
      attack: [41, 0, 29, 0.95],
      hurt: [50, 0, 22, 0.96],
    },
    {
      idle: [25, -23, 77, 0.67],
      move: [27, 32, 12, 0.67],
      jump: [31, 0, 102, 0.55],
      fall: [33, 10, 81, 0.56],
      attack: [35, 4, 80, 0.53],
    },
    {
      idle: [20, -58, 70, 0.68],
      move: [21, -57, 70, 0.68, 1.36],
      jump: [23, -54, 70, 0.68],
      fall: [24, -54, 70, 0.68],
      attack: [22, -43, 59, 0.69],
    },
    {
      idle: [11, -54, 164, 0.66],
      move: [13, -81, 162, 0.71],
      jump: [17, -68, 147, 0.7],
      fall: [18, -69, 150, 0.7],
      attack: [15, -80, 159, 0.72],
    },
    {
      idle: [6, -3, -29, 0.68],
      move: [7, -1, -37, 0.72, 1.35],
      jump: [9, -6, -33, 0.7],
      fall: [9, -6, -33, 0.7],
      attack: [8, -2, -30, 0.72],
    },
  ];
  // The old two-frame spin aliases against high-refresh screens. Keep the
  // three original shell layers rotating at a continuous world-space rate.
  function roll(ctx, phase) {
    ctx.translate(-43, 20);
    ctx.rotate(phase * tau * 1.45);
    const blur = Math.sin(phase * Math.PI);
    for (const layer of rig[22].layers) {
      const texture = layer[0].binding.texture;
      const img = window.HDCharacters.part(texture.id) || texture;
      ctx.save();
      if (texture.id === 54) ctx.globalAlpha *= 0.82 * blur;
      if (texture.id === 55) ctx.translate(-2, 1);
      ctx.drawImage(
        img.source,
        img.x,
        img.y,
        img.w,
        img.h,
        -texture.w / 2,
        -texture.h / 2,
        texture.w,
        texture.h,
      );
      ctx.restore();
    }
  }
  function draw(ctx, id, t, state, progress = 0) {
    const sets = profiles[id];
    if (!rig || !sets) return;
    const [index, x, y, s, speed = 1] = sets[state] || sets.idle,
      clip = rig[index];
    const q = Math.max(0, Math.min(1, progress));
    const looping =
      state === "move" || state === "idle" || (state === "hurt" && id !== 1);
    let time = looping
      ? (t * fps * speed) % clip.duration
      : q * (clip.duration - 1);
    if (index === 9) time = (t * fps) % 40;
    if (index === 15) time = 1 + q * (clip.duration - 2);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (state === "hurt" && id !== 1) {
      const k = Math.sin(q * Math.PI);
      ctx.translate(-4 * k, 0);
      ctx.transform(1, 0.025 * k, 0.135 * k, 1 - 0.097 * k, 0, 0);
    }
    ctx.scale(id === 5 ? -s : s, s);
    ctx.translate(-x, -y);
    if (index === 22) roll(ctx, q);
    else play(ctx, clip, time);
    ctx.restore();
  }
  return { load, draw };
})();
