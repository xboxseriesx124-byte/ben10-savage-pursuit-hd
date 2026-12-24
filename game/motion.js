/* Render the supplied skeleton keys at the existing 60 Hz simulation cadence. */
(function (DB, P) {
  "use strict";
  const curves = new WeakMap();
  const axes = ["x", "y", "skewX", "skewY", "scaleX", "scaleY"];
  function step(a, b, k) {
    const delta = b[axes[k]] - a[axes[k]];
    return k === 2 || k === 3 ? DB.Transform.normalizeRadian(delta) : delta;
  }
  // Harmonic tangents meet at each key. A reversal gets a flat tangent,
  // so fast limbs never overshoot the two poses that bound an interval.
  function tangent(a, b) {
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  }
  function fit(track, slots, loop, fps) {
    if (!track || !slots || track.frames.length < 2) return;
    const smooth = new Set();
    const first = track.frames[0];
    for (const frame of new Set(track.frames)) {
      curves.delete(frame);
      if (!(frame.duration > 0) || frame.curve || frame.tweenRotate) continue;
      const next = frame.next;
      if (!next || (!loop && next === first)) continue;
      const slot = slots.frames[Math.round(frame.position * fps)];
      if (
        !slot ||
        slot.displayIndex < 0 ||
        !slot.next ||
        slot.displayIndex !== slot.next.displayIndex
      )
        continue;
      const a = frame.transform,
        b = next.transform;
      if (
        a.scaleX * b.scaleX <= 0 ||
        a.scaleY * b.scaleY <= 0 ||
        Math.abs(step(a, b, 2)) > 2.25 ||
        Math.abs(step(a, b, 3)) > 2.25 ||
        Math.hypot(a.x - b.x, a.y - b.y) > 65
      )
        continue;
      // Old exports turn off tweening on the single-frame keys and the
      // Ben/Wildmutt stride cycles. Preserve authored stops and longer holds.
      if (
        frame.tweenEasing === DB.DragonBones.NO_TWEEN &&
        frame.duration * fps <= 3.01
      )
        frame.tweenEasing = 0;
      if (frame.tweenEasing === 0) smooth.add(frame);
    }
    for (const f of smooth) {
      const p = f.prev,
        n = f.next;
      const coeff = new Float32Array(12);
      for (let k = 0; k < axes.length; ++k) {
        const delta = step(f.transform, n.transform, k);
        if (!delta || (k >= 4 && !f.tweenScale)) continue;
        const before = smooth.has(p)
          ? (step(p.transform, f.transform, k) * f.duration) / p.duration
          : delta;
        const after = smooth.has(n)
          ? (step(n.transform, n.next.transform, k) * f.duration) / n.duration
          : delta;
        coeff[k] = tangent(before, delta) - delta;
        coeff[k + 6] = delta - tangent(delta, after);
      }
      curves.set(f, coeff);
    }
  }
  const parser = DB.ObjectDataParser.prototype;
  const parse = parser._parseArmature;
  parser._parseArmature = function (raw, scale) {
    const arm = parse.call(this, raw, scale);
    // Fit only nested character clips, after the old global-to-local pass.
    // Parent state machines, visibility, attachment changes and events stay discrete.
    if (
      arm.frameRate === 40 &&
      raw.animation &&
      raw.animation.length === 1 &&
      /mc_player_elements|mc_bosses|_db\/boss/.test(arm.name)
    ) {
      const clip = arm.animations[raw.animation[0].name];
      if (clip)
        for (const lane of raw.animation[0].timeline || [])
          if (lane.name !== "redpoint")
            fit(
              clip.getBoneTimeline(lane.name),
              clip.getSlotTimeline(lane.name),
              clip.playTimes === 0,
              arm.frameRate,
            );
    }
    return arm;
  };
  const bones = DB.BoneTimelineState.prototype;
  const update = bones._onUpdateFrame;
  bones._onUpdateFrame = function () {
    update.call(this);
    const t = this._tweenProgress;
    if (!(t > 0 && t < 1) || this._tweenEasing !== 0) return;
    const c = curves.get(this._currentFrame);
    if (!c) return;
    // Add the cubic correction to the engine's linear blend. The authored
    // endpoints, animation clock and state blending remain in DragonBones.
    const a = t * (1 - t) * (1 - t),
      b = t * t * (1 - t);
    const pose = this._transform;
    pose.x += a * c[0] + b * c[6];
    pose.y += a * c[1] + b * c[7];
    pose.skewX += a * c[2] + b * c[8];
    pose.skewY += a * c[3] + b * c[9];
    const origin = this._originalTransform,
      additive = this._animationState.additiveBlending;
    pose.scaleX += (a * c[4] + b * c[10]) * (additive ? 1 : origin.scaleX);
    pose.scaleY += (a * c[5] + b * c[11]) * (additive ? 1 : origin.scaleY);
  };
  // The aerial sprites hold each cel for three ticks. Interpolate the measured
  // body height and pitch around the shoulder. Both renderers see the same
  // pose, while children, hit tests and the sprite's own transform stay intact.
  function flight(y, pitch, x, base) {
    const sequence = [];
    for (let i = 0; i < 18; ++i) {
      const j = Math.floor(i / 3),
        k = (i % 3) - 1;
      const u = (j + 5) % 6,
        v = (j + 1) % 6;
      const dy =
        ((y[v] - y[u]) * k) / 6 + ((y[v] + y[u] - 2 * y[j]) * k * k) / 18;
      const angle = Math.max(
        -0.15,
        Math.min(0.15, ((pitch[v] - pitch[u]) * k * Math.PI) / 1080),
      );
      const c = Math.cos(angle),
        s = Math.sin(angle),
        py = y[j] - base;
      sequence.push({
        c,
        s,
        dx: x * (1 - c) + py * s,
        dy: dy + py * (1 - c) - x * s,
      });
    }
    return sequence;
  }
  const bat = flight(
    [66, 62, 59, 58, 59, 62],
    [-59, -44, 38, 57, 38, -44],
    -11,
    82,
  );
  const bird = flight(
    [111, 107, 100, 103, 107, 109],
    [-79, -48, 34, 57, 34, -48],
    -22,
    121,
  );
  function addFlight(sprite, offsets, renderer) {
    const draw = sprite[renderer];
    sprite[renderer] = function () {
      if (HDCharacters.enabled) return draw.apply(this, arguments);
      const anim = this.animations && this.animations.currentAnim;
      if (!anim || (anim.name !== "STAND" && anim.name !== "WALK"))
        return draw.apply(this, arguments);
      const pose = offsets[anim._frameIndex],
        m = this.worldTransform;
      if (!pose || !m) return draw.apply(this, arguments);
      const { a, b, c, d, tx, ty } = m;
      m.a = a * pose.c + c * pose.s;
      m.b = b * pose.c + d * pose.s;
      m.c = c * pose.c - a * pose.s;
      m.d = d * pose.c - b * pose.s;
      m.tx += a * pose.dx + c * pose.dy;
      m.ty += b * pose.dx + d * pose.dy;
      try {
        return draw.apply(this, arguments);
      } finally {
        m.a = a;
        m.b = b;
        m.c = c;
        m.d = d;
        m.tx = tx;
        m.ty = ty;
      }
    };
  }
  const enemies = P.clsActorEnemy.prototype;
  const change = enemies.changeAnimation;
  const installed = new WeakSet();
  enemies.changeAnimation = function (sprite) {
    if (
      sprite &&
      !installed.has(sprite) &&
      /^mc_enemy_(bat0[12]|bird03)$/.test(this.mClip)
    ) {
      const poses = this.mClip === "mc_enemy_bird03" ? bird : bat;
      addFlight(sprite, poses, "_renderWebGL");
      addFlight(sprite, poses, "_renderCanvas");
      installed.add(sprite);
    }
    return change.apply(this, arguments);
  };
})(dragonBones, TProject);
