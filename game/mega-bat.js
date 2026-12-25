/* Mutant Bat. The wrist and individual wing fingers move on separate
   arcs so the membrane opens on the downstroke and folds on the return. */
(() => {
  "use strict";
  const { sin, cos, max, min, PI } = Math;
  const ink = "#140d20",
    purple = "#321329",
    wine = "#68142a",
    ruby = "#bc1924",
    scarlet = "#fa2c1f",
    flame = "#ff6324",
    gold = "#ffbb3b",
    light = "#fff19b",
    white = "#fffafa";
  const paths = new Map();
  const sat = (t) => min(1, max(0, t));
  const smooth = (t) => ((t = sat(t)), t * t * (3 - 2 * t));
  const ramp = (q, a, b) => smooth((q - a) / (b - a));
  const mix = (a, b, t) => a + (b - a) * t;
  const radial = (p, a, r) => [p[0] + cos(a) * r, p[1] + sin(a) * r];
  const between = (p, b, t) => [mix(p[0], b[0], t), mix(p[1], b[1], t)];
  const half = (p, b) => between(p, b, 0.5);
  function path(d) {
    if (typeof d !== "string") return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  window.paintBat = function (
    c,
    t = 0,
    anim = "STAND",
    q = 0,
    phase = 1,
    face = null,
  ) {
    const state = anim || "STAND";
    q = sat(Number.isFinite(q) ? q : 0);
    const tier = phase >= 3 ? 3 : phase >= 2 ? 2 : 1;
    const small = state === "LEFT_SMALL" || state === "STAND_SMALL";
    const mutate = state === "MUTATE",
      normalize = state === "NORMALIZE";
    const recover = state === "RECOVER",
      chase = state === "RETURN";
    const weak = state === "AGONIZE",
      fall = state === "FALL",
      dead = state === "DIE";
    const dive = state === "ATTACK2",
      rush = state === "ATTACK1",
      move = state === "WALK";
    const shoot = state === "SHOOT";
    const progress = mutate
      ? ramp(q, 0.48, 0.84)
      : normalize
        ? 1 - ramp(q, 0.34, 0.8)
        : small
          ? 0
          : 1;
    const tiny = progress < 0.5;
    const energy = recover ? ramp(q, 0.39, 0.86) : chase ? 1 : 0;
    const blazing = energy > 0.6 || dive || (!tiny && tier === 3 && !dead);
    const dying = dead
      ? ramp(q, 0.02, 0.23)
      : recover
        ? 1 - ramp(q, 0.22, 0.56)
        : 0;
    const flash = mutate
      ? sin(PI * ramp(q, 0.15, 0.94))
      : normalize
        ? sin(PI * ramp(q, 0.04, 0.98))
        : recover
          ? sin(PI * ramp(q, 0.19, 0.92))
          : 0;
    const wind = shoot ? sin(PI * ramp(q, 0, 0.255)) : 0;
    const spit = shoot ? ramp(q, 0.13, 0.26) * (1 - ramp(q, 0.39, 0.69)) : 0;
    // Time comes from the caller, so animation holds with the pause menu.
    const beat =
      t * (tiny ? 16.4 : rush ? 14 : move ? 12.4 : chase ? 13.2 : 11.5);
    const flap = sin(beat) * (1 - dying),
      trail = sin(beat - 0.55) * (1 - dying),
      lift = cos(beat) * (1 - dying);
    const low = weak || fall;
    const tilt = dead
      ? mix(-2.59, -1.41, dying)
      : fall
        ? -2.62 + 0.16 * flap
        : recover
          ? -1.41 * dying
          : dive
            ? 0
            : rush
              ? -1.38 + 0.04 * flap
              : move
                ? -1.14 + 0.14 * flap
                : weak
                  ? -0.42 + 0.27 * sin(t * 29)
                  : -wind * 0.21 + 0.14 * spit + 0.055 * trail;
    const bob =
      dead || recover
        ? dying * 26
        : fall
          ? 0
          : dive
            ? 0.6 * flap
            : weak
              ? 2.3 * sin(t * 31)
              : 2.9 * lift;
    const outline = tiny ? "#160f19" : ink;
    const ember = blazing ? "#ffda38" : tier === 2 ? flame : scarlet;
    const shade = tiny ? "#602f26" : wine,
      belly = tiny ? "#b05626" : "#7f1830";
    function paint(d, f, s = outline, w = 1.55) {
      const p = path(d);
      if (f) {
        c.fillStyle = f;
        c.fill(p);
      }
      if (s) {
        c.lineWidth = w;
        c.strokeStyle = s;
        c.stroke(p);
      }
    }
    const flat = (d, f) => paint(d, f, null);
    const line = (d, s, w = 1) => paint(d, null, s, w);
    function oval(x, y, rx, ry, f, s = null, w = 1) {
      const p = new Path2D();
      p.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
      paint(p, f, s, w);
    }
    function grad(x, y, a, b, ...colors) {
      const g = c.createLinearGradient(x, y, a, b);
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    function halo(x, y, r, base) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, base + "f2");
      g.addColorStop(0.4, base + "92");
      g.addColorStop(1, base + "00");
      oval(x, y, r, r, g);
    }
    function joint(x, y, a = 0, sx = 1, sy = sx) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(sx, sy);
    }
    function blaze(x, y, width, h, seed) {
      joint(x, y, 0, width, h);
      const p = new Path2D();
      p.moveTo(-1, 0);
      for (let i = 0; i < 6; i++) {
        const u = i / 3 - 1,
          z = seed + i * 5.2 + t * 16;
        const h = 0.42 + 0.35 * sin(z) + 0.26 * (1 - Math.abs(u));
        p.quadraticCurveTo(u + 0.19, -0.08, u + 0.13 + 0.11 * cos(z), -h);
        p.bezierCurveTo(u + 0.34, -h * 0.72, u + 0.17, -0.26, u + 0.333, -0.08);
      }
      p.quadraticCurveTo(0.05, 0.59, -1, 0);
      flat(p, grad(0, -1, 0, 0.08, "#ffe44c", "#ff9824", "#ff5621", "#c4202c"));
      c.scale(0.87, 0.56);
      flat(p, grad(0, -1, 0, 0, "#ffcb27", "#fffad3"));
      c.restore();
    }
    function aura() {
      if (!flash && !chase && !dive && !blazing) return;
      const strength = flash || (dive ? 0.76 : chase ? 0.72 : 0.22);
      c.save();
      c.globalAlpha *= strength;
      halo(0, 0, dive ? 66 : 79, "#ff6525");
      if (flash || chase) {
        const scale = flash ? 1 : 0.73;
        for (let i = 0; i < 11; i++) {
          const a = (i * 2 * PI) / 11 + 0.11 * sin(t * 10 + i),
            r = scale * (62 + 10 * sin(t * 13 + i * 4));
          joint(0, 0, a, r / 70, r / 70);
          const z = 6 * sin(t * 20 + i * 11);
          const p = new Path2D();
          p.moveTo(23, -0.5);
          p.lineTo(41, -6 + z);
          p.lineTo(48, 0 + z);
          p.lineTo(61, -5);
          p.lineTo(74, z - 1);
          p.lineTo(61, -1);
          p.lineTo(47, 4 + z);
          p.lineTo(40, 1 + z);
          p.closePath();
          paint(p, "#fff6cd", "#ff6328", 1.5);
          c.restore();
        }
        if (flash > 0.65) halo(0, 0, 61, "#fff4d1");
      }
      if (dive) {
        // Each lick is advected upward as the bat dives toward the camera.
        for (let i = -7; i <= 7; i++) {
          const z = t * 12 + i * 3.5,
            weight = 1 - Math.abs(i) / 8;
          joint(
            i * 5.6,
            -4 - (2 * Math.abs(i)) / 7 + 0.5 * flap,
            0.035 * i + 0.085 * sin(z),
          );
          blaze(0, 0, 8.1, 17 + weight * 22 + 5 * cos(z), i);
          c.restore();
        }
      }
      c.restore();
    }
    // Shoulder, wrist, thumb and four membrane rays. The outboard
    // phalanges lag the elbow, so the tip keeps moving through reversal.
    function wing(near) {
      const side = dive
        ? near
          ? 1
          : -1
        : near
          ? 1
          : rush || move || low || dead || dying > 0.2
            ? 1
            : -1;
      const far = !near && !dive;
      const sweep = rush || move;
      const amt = weak ? 0.74 : fall ? 0.58 : dead ? 0.18 : 1;
      const wBeat = beat + (far ? 0.22 : 0);
      const wave = sin(wBeat) * amt * (1 - dying);
      const curl = sin(wBeat - 0.74) * amt * (1 - dying);
      const base = dive
        ? -0.1 + 0.092 * wave
        : dying > 0.01
          ? mix(-0.6, 0.38, dying)
          : fall
            ? -0.88 + 0.38 * wave
            : sweep
              ? -0.32 + 0.42 * wave - (far ? 0.38 : 0)
              : -0.12 + 0.69 * wave + 0.39 * max(0, wave) ** 2;
      const shoulderX = dive ? 0 : near ? 4 : -7;
      const shoulderY = dive ? -3 : sweep ? -4 : far ? -6 : -4;
      const widen =
        (dive ? 0.81 : sweep ? 1.17 : 1) *
        (far ? (sweep ? 0.74 : 0.77) : 1) *
        (1 + wind * 0.13);
      const height = dive
        ? 0.67
        : dying > 0.01
          ? 1 - 0.77 * dying
          : far
            ? 0.93
            : 1;
      joint(shoulderX, shoulderY, base * side, side * widen, height);
      const elbow = [7.5 + 2 * wave, -4 - 1.7 * curl];
      const wrist = [15.6 + 1.5 * curl, -11.5 + 3 * wave];
      const root = [1, 10.5],
        lag = 0.21 * (curl - wave);
      const fingers = [
        radial(wrist, -0.31 + lag, 51),
        radial(wrist, 0.27 + lag * 0.53, 43),
        radial(wrist, 0.89 - 0.12 * curl, 34),
        radial(wrist, 1.44 - 0.11 * wave, 27),
        root,
      ];
      const outer = new Path2D();
      outer.moveTo(0, 0);
      outer.lineTo(...elbow);
      outer.quadraticCurveTo(wrist[0] - 4, wrist[1] - 1, ...wrist);
      const tip = fingers[0];
      const crest = [
        mix(wrist[0], tip[0], 0.4),
        mix(wrist[1], tip[1], 0.4) - 6,
      ];
      outer.quadraticCurveTo(...crest, ...tip);
      const scallop = [];
      for (let i = 0; i < 4; i++) {
        const mid = half(fingers[i], fingers[i + 1]),
          inset = between(mid, wrist, [0.39, 0.34, 0.27, 0.22][i]);
        scallop.push(inset);
        outer.quadraticCurveTo(...inset, ...fingers[i + 1]);
      }
      outer.closePath();
      const skin = tiny
        ? grad(22, 18, 38, -28, "#a54315", "#ed6817", "#ffa637")
        : blazing
          ? grad(14, 5, 60, -18, "#ffc424", "#fffbbe", "#ffcc4c", "#ff4823")
          : far
            ? grad(18, 6, 57, -24, "#fb6e25", "#ffb453", "#ff4a21", "#9e1930")
            : tier === 2
              ? grad(
                  18,
                  11,
                  58,
                  -26,
                  "#fc391b",
                  "#ff9c29",
                  "#fff18c",
                  "#ffa52f",
                  "#ff3624",
                )
              : grad(
                  18,
                  11,
                  58,
                  -26,
                  "#ee2525",
                  "#ff914e",
                  "#ffe5a0",
                  "#ff8d37",
                  "#f63717",
                );
      paint(outer, skin, outline, 2.15);
      c.save();
      c.clip(outer);
      for (let i = 0; i < 4; i++) {
        const a = fingers[i],
          b = fingers[i + 1],
          m = scallop[i];
        const shade = new Path2D();
        shade.moveTo(...wrist);
        shade.quadraticCurveTo(wrist[0] + 7, wrist[1] - 1, ...a);
        shade.quadraticCurveTo(...m, ...b);
        const p = between(a, b, 0.48);
        shade.quadraticCurveTo(...between(p, wrist, 0.68), ...wrist);
        flat(shade, far ? "#84112a5c" : "#b50e254a");
        const light = new Path2D();
        light.moveTo(...between(wrist, a, 0.25));
        light.lineTo(...between(wrist, a, 0.79));
        light.lineTo(...between(wrist, b, 0.5));
        light.closePath();
        flat(light, tiny ? "#ffe06427" : "#fff1b44f");
        if (!tiny && i < 3) {
          const rib = new Path2D(),
            branch = between(a, b, 0.37),
            back = between(a, b, 0.24);
          rib.moveTo(...between(wrist, a, 0.13));
          rib.quadraticCurveTo(
            ...between(wrist, a, 0.44),
            ...between(wrist, branch, 0.55),
          );
          rib.lineTo(...between(wrist, branch, 0.68));
          rib.moveTo(...between(wrist, branch, 0.55));
          rib.lineTo(...between(wrist, back, 0.68));
          line(rib, blazing ? "#fff7c7a3" : "#90203369", 0.58);
          const rim = new Path2D();
          rim.moveTo(...between(wrist, a, 0.86));
          rim.quadraticCurveTo(
            ...between(wrist, m, 0.85),
            ...between(wrist, b, 0.88),
          );
          line(rim, far ? "#f37e2988" : "#fff4aa82", 0.78);
        }
        const edge = new Path2D();
        edge.moveTo(...a);
        edge.quadraticCurveTo(...m, ...b);
        line(edge, blazing ? gold : flame, 2.25);
      }
      for (let i = 1; i <= 3; i++) {
        const v = fingers[i],
          m = half(v, wrist),
          strut = new Path2D();
        strut.moveTo(...wrist);
        strut.quadraticCurveTo(m[0] + 2, m[1] - 1.85, ...v);
        strut.lineTo(...v);
        strut.quadraticCurveTo(m[0] - 1, m[1] + 0.9, ...wrist);
        paint(strut, tiny ? "#844320" : wine, ink, 0.91);
        const gleam = new Path2D();
        gleam.moveTo(...between(wrist, v, 0.16));
        gleam.lineTo(...between(wrist, v, 0.85));
        line(gleam, blazing ? "#ffea69" : flame, 0.62);
      }
      c.restore();
      line(outer, ink, 1.35);
      const spar = new Path2D();
      spar.moveTo(0, 1);
      spar.lineTo(...elbow);
      spar.quadraticCurveTo(wrist[0] - 3, wrist[1] - 1, ...wrist);
      spar.quadraticCurveTo(...crest, ...tip);
      spar.quadraticCurveTo(
        crest[0] + 2,
        crest[1] + 2.6,
        wrist[0] + 1,
        wrist[1] + 3,
      );
      spar.lineTo(10, 1);
      spar.lineTo(3, 7);
      spar.closePath();
      paint(
        spar,
        grad(0, 0, 40, -19, shade, tiny ? "#954a19" : ruby, ember),
        ink,
        1.28,
      );
      const streak = new Path2D();
      streak.moveTo(wrist[0] - 1, wrist[1] + 0.9);
      streak.quadraticCurveTo(
        crest[0] + 2,
        crest[1] + 2,
        ...between(wrist, tip, 0.89),
      );
      line(streak, tiny ? gold : blazing ? light : flame, 0.87);
      joint(...wrist, -0.22 + 0.08 * curl);
      paint(
        "M-2.5 2 Q-2 -3 -6 -9 Q1 -7 2.7 -.1 L.8 3Z",
        grad(-5, -9, -1, 2, white, gold, ruby),
        ink,
        1.22,
      );
      flat("M-1 0 L1.3 -1 L.6 2.3Z", light);
      c.restore();
      if (blazing && !far && !dive && !dying) {
        joint(...wrist, -0.37);
        blaze(13, -1.3, 11, 7, 2);
        c.restore();
      }
      c.restore();
    }
    function claw(near) {
      const sign = near ? 1 : -1;
      const trailing = rush || move;
      const liftLeg = sin(beat - 0.46 + sign * 0.76) * (1 - dying);
      const thigh = mix(
        (trailing ? 0.08 : 0.42) - 0.09 * sign + 0.13 * liftLeg,
        0.85 + 0.1 * sign,
        dying,
      );
      const shin = mix(
        (trailing ? -0.37 : -0.52) - sign * 0.09 + 0.1 * trail,
        0.84 + 0.21 * sign,
        dying,
      );
      joint(
        4 + sign * 5.3,
        13 - 1.2 * sign,
        thigh,
        near ? 1 : 0.83,
        near ? 1 : 0.86,
      );
      paint(
        "M-5.5 -3 C-10 0 -9 8 -7 12 L-3 16 L3 15 C6.5 10 9 4 5 -1 L1.6 -4Z",
        grad(-8, 8, 7, 0, purple, shade, tiny ? "#b35523" : ruby),
        ink,
        1.52,
      );
      flat("M-6.7 2 Q-9 10 -3 14 L1 14 L-2 7 L1 4 L-3 5Z", ink);
      flat("M-1 1 Q4 -1 5.5 2 L3.5 7 L3 3.3Z", tiny ? "#ea8737" : flame);
      line("M-6.4 9 L-2 6.8 L4.7 8.7", tiny ? "#7e4023" : ember, 1.23);
      c.translate(-1, 12.4);
      c.rotate(shin - thigh);
      paint(
        "M-4 -3 L1 -4 Q6.5 .6 4.7 5.3 L2.6 12.9 L-2 13 L-4 8 L-6.5 5 L-4.6 3Z",
        belly,
        ink,
        1.48,
      );
      flat("M-2.2 2 L3 1 L1.3 8 L2 11 L-1.9 12 L-4 5Z", purple);
      line(
        "M-4 4 L-1 1.8 L4.5 2.2 M-2.5 10.2 L2 9.1",
        tiny ? "#c28249" : ember,
        1.21,
      );
      flat("M1.6 -3 L4 0 L2.5 .4 L-.4 -.8Z", tiny ? "#de9347" : flame);
      c.translate(0.35, 11.7);
      c.rotate(0.13 * liftLeg + 0.1 - 0.4 * dying);
      paint(
        "M-2 -1 Q-5 -.1 -5 3 L-4 4.4 L2 5 L3.8 3 L2.4 -.2",
        tiny ? "#553934" : ruby,
        ink,
        1.05,
      );
      for (let i = 0; i < 3; i++) {
        joint(-3.7 + i * 3.2, 2.7, i * 0.22 - 0.08, 0.82, 1 - i * 0.09);
        paint(
          "M-1.5 -.5 Q-4 3 -1.6 7 Q-1 4 1.5 2.2 L1.6 0Z",
          grad(-1, 0, -1, 7, tiny ? "#b5adb0" : flame, light, white),
          ink,
          1.04,
        );
        c.restore();
      }
      c.restore();
    }
    function torso() {
      paint(
        "M-12 -7 Q-7 -13 1 -15 L11 -13 L15 -4 Q15 6 11 11 L11.5 18 L6 22 L-3 19 L-5 12 Q-13 8 -14 .5Z",
        grad(-10, 6, 14, 0, purple, shade, belly, ember),
        ink,
        1.88,
      );
      flat(
        "M-11 -7 Q-2 -4 4 -8 L10 -5 L7 2 L9 6 L4 16 L8 20 L-.8 17 L-7 6Z",
        "#210d23",
      );
      flat("M10 -8 L13 -3 L11 4 L9.7 -1.8 L5 -2Z", tiny ? "#bb5f1e" : ruby);
      flat("M12 -6 L12.2 -3 L8.3 -1 L7.8 -4Z", flame);
      if (!tiny) {
        line(
          "M-9 6 Q-2 5 3 7 L10 3 M-5 11 L3 13.8 L10 9 M-2 17 L5 19 L10 15",
          ember,
          1.52,
        );
        line(
          "M-7 6 L-1 6.35 M-2 12.4 L3 14 M4 18.8 L8.5 16",
          blazing ? white : gold,
          0.61,
        );
        flat("M9 -15 L13 -25 L15 -14 L20 -16 L15 -5 L7 -4Z", ruby);
        line("M10 -12 L13 -22 L14 -13", ink, 1.1);
      }
      paint(
        "M2.3 -12 L10 -14 L15 -10 L14 -4 L10 -.5 L3 -3 L-1 -8Z",
        grad(3, -9, 13, -2, ember, shade, purple),
        ink,
        1.4,
      );
      flat(
        "M3.8 -9 L10 -12 L13.5 -9 L9 -10.3Z",
        tiny ? "#f79746" : blazing ? white : gold,
      );
    }
    function ear(far) {
      joint(
        far ? -7 : 5.9,
        -6,
        far ? -0.29 + 0.15 * trail : 0.3 + 0.11 * flap + 0.16 * spit,
        far ? -0.81 : 1,
        far ? 0.89 : 1,
      );
      paint(
        "M-4.3 .4 Q-4.5 -8 5.8 -23 C5.6 -13.5 9.4 -11.8 7.5 -6 L10 -8 Q9 -1 3.2 2.3Z",
        grad(-3, -16, 8, -4, tiny ? "#db772b" : ember, shade, purple),
        ink,
        1.7,
      );
      flat(
        "M-1 -3 Q-2.4 -8 4.5 -18 Q4 -11.8 6.3 -9 L4.3 -9.8 L5 -6 L2 -4Z",
        ink,
      );
      flat(
        "M1.6 -4.1 L2.8 -10 L4.9 -7.4 L3.8 -7.6 L4 -5.7Z",
        tiny ? "#bd6b50" : ruby,
      );
      line(
        "M-3 -4 Q-1.6 -10 3.7 -18",
        tiny ? "#ffc567" : blazing ? white : gold,
        0.9,
      );
      c.restore();
    }
    function head() {
      const open =
        dying > 0.4
          ? 0.06
          : weak
            ? 0.94
            : fall
              ? 0.42
              : max(
                  spit,
                  wind * 0.38,
                  chase ? 0.5 : 0,
                  rush ? 0.48 : 0.12 + 0.085 * trail,
                );
      const focus = face?.focus ?? max(wind, spit);
      const blink = (1 - focus) * max(0, 1 - Math.abs((t % 3.09) - 0.56) * 12);
      const eyes =
        dying > 0.6
          ? 0.045
          : weak
            ? 0.5
            : max(
                0.065,
                0.98 +
                  0.08 * flap -
                  focus * 0.24 -
                  0.94 * max(blink, face?.hurt || 0),
              );
      const burning = tiny ? "#ed8d28" : blazing ? "#ffcf38" : "#ff3927";
      if (!tiny && !dead && !fall && dying < 0.6)
        blaze(2, -8, 10.9, 10.6 + tier * 2.2, 5);
      ear(true);
      // Head, swept-back cheek ridges, ears and articulated lower jaw.
      paint(
        "M-14 -3 L-11 -7 L-12 -11 L-6 -8 L-2 -13 L.4 -9 L8 -12 L11 -7 L15 -7 L12 -3 L16 -2 L10 3 L13 4 L5 8 L2 12 L-8 10 L-15 5Z",
        grad(-12, -9, 5, 8, burning, tiny ? "#b66529" : ruby, shade),
        ink,
        1.8,
      );
      flat(
        "M-14 -3 L-10 -6 L-8 -5 L-2 -11 L-2 -8 L3 -9 L-4 -3 L-9 -1Z",
        tiny ? "#ffb94a" : "#ff7035",
      );
      flat("M13 -5 L9 -.2 L13 -.6 L8.3 3.6 L9 4.4 L4.7 6 L.9 3Z", purple);
      ear(false);
      joint(-7.6, 7.8, -0.03 - 0.47 * open);
      paint(
        "M-7 -3.6 Q-11 1.3 -8 5.1 L-4.5 7 L2 6.8 Q7 5.6 7 -3 L1 -1Z",
        grad(4, 1, -6, 6, wine, burning, flame),
        ink,
        1.45,
      );
      flat("M-8 4 Q-10 1 -8 -5 L4 -6 L5.4 .2 L2.8 3.8 L-2.9 5.1Z", ink);
      flat("M-7.8 3 Q-6.5 .2 -2.4 1 L.8 2.9 L-2.8 4.1Z", "#e5435e");
      paint("M-5 4.8 L-5.4 1.4 L-3 4 L.2 1.7 L.4 4", light, ink, 0.72);
      c.restore();
      // Dark mask around the recessed eyes, amber irises and a hot rim.
      flat(
        "M-14 -4 L-10 -1 L-5 -1 L3 -6 L9 -5 L4 4 L.4 4.6 L-4 9 L-13 5Z",
        ink,
      );
      joint(-10.7, 0.3, 0.19, 0.65, eyes);
      paint("M-3.7 -2.2 L2.5 .4 Q2.6 3 -2.1 2.3Z", light, flame, 0.8);
      c.restore();
      joint(-4.8, -0.25, -0.13 - 0.26 * focus, 1, eyes);
      paint(
        "M-5.6 -.5 L3.9 -2.7 Q4.5 1.9 -.6 2.8 L-4.5 2.4Z",
        grad(-1, -2, -1, 3, "#ffbd2e", "#fff997", white),
        ember,
        0.87,
      );
      oval(-1.7, 0.18, 1.18 - focus * 0.53, 2.12, ink);
      oval(-0.72, 0.07, 0.6, 0.47, white);
      c.restore();
      flat("M-10 -.2 Q-9 -3.6 -3 -4 L3 -7.6 L-.8 -3.4Z", burning);
      line("M-8 -2.3 L-3.8 -3.8 L-.6 -5.8", tiny ? gold : light, 0.84);
      flat(
        "M.4 2.4 L6.7 -2.7 L6.2 .6 L8.5 .6 L2.6 4.9 L2.3 8.1 L-2.7 9.8 L-1.3 4Z",
        burning,
      );
      line(
        "M.5 3.7 L3.5 2 L2.1 4.5 L2.3 6.2 L.9 7.5",
        tiny ? gold : light,
        0.82,
      );
      // Long white fangs stay attached to the upper jaw through the roar.
      paint(
        "M-15.9 4.8 L-13.8 5.6 L-14.3 11.8 Q-16 10.1 -15.9 4.8Z",
        white,
        ink,
        0.88,
      );
      paint(
        "M-9.9 6.2 L-5 4.7 C-5.8 8 -7.5 11.7 -10.1 13.4 Q-8.7 9.3 -9.9 6.2Z",
        grad(-8, 5, -8, 10, gold, white),
        ink,
        1,
      );
      paint("M-5.6 6 L-3.3 5 L-5.2 9Z", white, ink, 0.74);
      paint(
        "M-16 1.2 L-12.7 1.8 L-10.4 .8 L-7.4 4 L-5.3 4.3 L-7.4 6.3 L-12 5.8 L-15.4 6.7 L-17.2 4.4Z",
        grad(-13, 2, -13, 7, tiny ? "#bb8164" : "#ff7852", shade),
        ink,
        1.16,
      );
      flat(
        "M-16.3 2.8 L-14.3 3.4 L-14.9 5.2Z M-13.4 3.9 L-10.7 2.9 L-11.8 5.1Z",
        ink,
      );
      line("M-15.5 1.9 L-13 2.5 L-10.6 1.55", light, 0.69);
      if (spit > 0.02) {
        c.save();
        c.globalAlpha *= spit;
        halo(-16, 10, 17, "#ff9022");
        halo(-16, 10, 9, "#ffe282");
        oval(-16, 10, 3.9 * spit, 4.6 * spit, "#fffbd3");
        c.restore();
      }
    }
    // Before the transformation this is a compact, furred fruit bat,
    // with a short muzzle and feet hooked under its abdomen.
    function natural() {
      wing(false);
      joint(0, 1, 0.06 * trail);
      for (const s of [-1, 1]) {
        joint(6 + s * 6, 10 + s * 3, -0.57 + 0.2 * flap, 0.95, 1);
        paint(
          "M-5 -2 Q-6 6 -3 10 L-5 17 L-1 18 L1 9 L6 4 L5 -3Z",
          "#5a2b27",
          ink,
          1.8,
        );
        for (let j = 0; j < 3; j++) {
          joint(-4 + j * 2.5, 15, 0.17 * j);
          paint("M-1 0 Q-4 5 -.5 8 Q.1 4 1 2Z", white, ink, 1.03);
          c.restore();
        }
        c.restore();
      }
      paint(
        "M-16 -11 Q5 -20 15 -7 L20 3 L16 2 L15 11 L10 9 L8 17 L4 13 L-.6 17 L-5 11 L-11 13 L-11 5 L-17 6Z",
        grad(-8, -10, 15, 12, "#f3a444", "#99421e", "#512229"),
        ink,
        2.2,
      );
      flat(
        "M-13 -6 L-4 -1 L4 -4 L.5 3 L5 4 L-.2 5.2 L-.1 10 L-5 6 L-8 9 L-11 2Z",
        "#f5b869",
      );
      c.restore();
      wing(true);
      joint(-12, -7 + 0.9 * trail, 0.11 + 0.09 * flap, 1.23, 1.23);
      for (const z of [-1, 1]) {
        joint(z * 8, -6, z * 0.41, z, 1);
        paint(
          "M-5 2 Q-9 -8 6 -18 Q12 -3 4 4Z",
          grad(-4, 0, 6, -15, "#e7a853", "#884022"),
          ink,
          1.75,
        );
        flat("M-2 .4 Q-6 -4 4.7 -14 Q6 -6 3 -4 L5 -4 L.4 2Z", "#5a2830");
        c.restore();
      }
      paint(
        "M-14 3 L-17 -4 L-13 -3 L-12 -10 L-8 -8 L-7 -13 L-1 -9 L2 -13 L4 -10 L11 -9 L11 -3 L15 -1 L11 2 L13 6 L6 6 L1 10 L-11 9Z",
        grad(-11, -8, 9, 6, "#eb9638", "#b35a1c", "#833128"),
        ink,
        1.85,
      );
      flat(
        "M-14 -.1 L-9 -3 L-6 -.5 L-.4 -4 L5 -4 L2 2 L-2 4 L-6 12 L-12 7Z",
        "#4c2726",
      );
      oval(-10.7, 0.7, 1.6, 2.8, "#ffffcb", ink, 0.86);
      oval(-3.7, -0.6, 3.85, 4.2, "#fffbc7", ink, 1.35);
      oval(-5, -0.15, 1.97, 2.48, ink);
      oval(-4.3, -1.3, 0.66, 0.7, white);
      flat("M-5.6 -5.9 Q-1 -9.9 4 -6.5 L-.7 -6.8Z", "#ffd26d");
      paint(
        "M-15 3 Q-12 1 -9 3 Q-4 1 -.8 5 L-2 9 L-7 10 L-13 8Z",
        "#edaa6b",
        ink,
        1.27,
      );
      flat("M-14 3.6 L-7 3.6 L-9.5 6.9 L-12 6.1Z", ink);
      paint("M-8.6 8 L-4.4 7 Q-5 10.5 -8 12.6Z", white, ink, 0.95);
      c.restore();
    }
    function diveHead() {
      // The dive comes straight at the camera; both wings and both eye
      // sockets are visible and the legs tuck into the torso.
      paint(
        "M0 -15 Q19 -15 16 1 L11 9 L9 15 L0 20 L-9 15 L-11 9 L-16 1 Q-19 -15 0 -15Z",
        grad(0, -15, 0, 18, flame, ruby, purple),
        ink,
        2.4,
      );
      flat(
        "M-12 -6 L-8 -13 L-3 -11 L0 -14 L3 -11 L8 -13 L12 -6 L6 -2.1 L0 4 L-6 -2.1Z",
        grad(0, -14, 0, 2, "#ff6531", "#ca0c21", "#781431"),
      );
      flat("M-5 -12 L0 -9 L5 -12 L1 -6 L0 -3 L-1 -6Z", flame);
      line("M-3 -10 L0 -8.2 L3 -10", gold, 0.63);
      paint("M-9 5 L9 5 Q10 18 0 17 Q-10 18 -9 5Z", ink, ember, 1.2);
      flat(
        "M-6 14 Q0 8 6 14 Q0 18 -6 14Z",
        grad(0, 11, 0, 16, "#f06e73", "#b3224d"),
      );
      line("M-3.4 13.2 Q-.5 11.4 2.1 12.6", "#ffb392", 0.61);
      flat(
        "M-6.2 15.8 L-2.8 16.1 L-1 14.6 L0 16 L1 14.6 L2.8 16.1 L6.2 15.8 Q0 18.9 -6.2 15.8Z",
        light,
      );
      for (let sign of [-1, 1]) {
        joint(0, 0, 0, sign, 1);
        paint(
          "M5 -10 L13 -28 Q20 -13 17 -2 L22 -4 L15 5 L10 10 L7 7 L10 2Z",
          grad(7, -8, 17, -8, flame, wine, scarlet),
          ink,
          1.95,
        );
        flat("M7 -9 L13 -23 L14 -13 L16 -9 L12 -11 L14 -5 L9 -1Z", ink);
        flat("M12.8 -20 L16 -12 L13.3 -13.4 L12.2 -10.8Z", wine);
        line("M7.7 -10 L12.5 -25", gold, 0.66);
        flat("M0 -2 L12 -8 L15 -4 L10 4 L7 7 L2 2Z", ink);
        flat("M10 1.1 L16 -3 L12.4 3 L16.8 .4 L12 7 L8.9 11 L9 5Z", flame);
        line("M10.2 5.4 L13 3.2 L11 6.8", light, 0.72);
        paint(
          "M2 -.5 L11 -5 Q12 1 4.7 2Z",
          grad(3, -2, 10, 1, "#ffb133", "#fff8ae", white),
          gold,
          0.86,
        );
        flat("M4 -1.6 L7.5 -3.2 L5.8 1.3Z", ink);
        oval(6.8, -1.52, 0.62, 0.65, white);
        line("M9.8 -3.7 Q9.1 -1.1 8 0", white, 0.65);
        line("M.5 -3 L6 -6 L9 -10", light, 1.15);
        paint(
          "M4 5.2 L8.9 4 C8.4 9 7.6 12.1 5.5 14.5 C5.8 10.9 5.1 8.2 4 5.2Z",
          grad(4, 4, 6, 14, gold, white, white),
          ink,
          0.92,
        );
        flat("M7.65 6 Q7.7 8 6.18 11.8 L7 6.1Z", "#ffdb81");
        paint("M2 6 L4.7 6 L3.5 9.5Z", white, ink, 0.59);
        c.restore();
      }
      paint(
        "M-5 1 L0 2 L5 1 L4 6 L0 8 L-4 6Z",
        grad(0, 1, 0, 8, light, flame, ruby),
        ink,
        1.15,
      );
      flat("M-4 2 L-.9 3 L-1.5 5.7 L-3.3 5Z M4 2 L.9 3 L1.5 5.7 L3.3 5Z", ink);
      line("M0 3 L0 5.9", gold, 0.62);
    }
    const size = (0.54 + 0.46 * progress) * (1 + 0.08 * flash);
    joint(0, bob);
    c.lineJoin = c.lineCap = "round";
    aura();
    c.scale(size, size);
    if (dive) {
      for (let i = 0; i < 16; i++) {
        const age = (t * 2.3 + i * 0.3819) % 1;
        c.save();
        c.globalAlpha *= 1 - age;
        const angle = (i % 2 ? 1 : -1) * (0.15 + 0.14 * sin(i * 0.6));
        joint(
          (i % 2 ? 1 : -1) * (16 + i * 1.9 + 12 * age),
          -6 - age * (32 + 9 * sin(i * 2.8)),
          angle,
          1 - age * 0.55,
          1,
        );
        flat("M-1.3 0 L-.8 -3 L.4 -8 L1.4 -.8 L.7 .7Z", i % 3 ? gold : white);
        c.restore();
        c.restore();
      }
    }
    if (tiny) natural();
    else if (dive) {
      wing(false);
      wing(true);
      joint(0, -1, 0.04 * flap, 0.77 + 0.05 * lift);
      blaze(0, -9, 17, 32, 4);
      diveHead();
      c.restore();
    } else {
      wing(false);
      joint(0, 0, tilt);
      claw(false);
      torso();
      claw(true);
      c.restore();
      wing(true);
      joint(0, 0, tilt);
      const a =
        move || rush
          ? 0.97
          : fall
            ? 0.38
            : dead
              ? mix(0.38, 0.79, dying)
              : recover
                ? 0.79 * dying
                : 0;
      joint(
        -7.4 - 2 * spit + 1.7 * wind,
        -10.6 + 1.25 * trail + 1.6 * spit,
        a + 0.09 * flap - 0.14 * spit,
        tiny ? 1.13 : 1,
      );
      head();
      c.restore();
      c.restore();
    }
    if (flash > 0.2) {
      c.save();
      c.globalAlpha *= flash ** 5 * 0.83;
      halo(0, 0, 63, "#ffffeb");
      c.restore();
    }
    c.restore();
  };
})();
