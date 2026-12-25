// Frontier character rigs. Ground is y=0. Hands and feet are constrained
// in stage space, while the chest, head and shoulders share a local pivot.
window.paintSetA = (() => {
  "use strict";
  const ink = "#080d1c",
    navy = "#191e35",
    gray = "#7584a5",
    white = "#f9ffff",
    sea = "#087774",
    jade = "#21cfad",
    mint = "#92ffdc",
    spark = "#edfff8",
    ruby = "#a31034",
    red = "#e62940",
    scarlet = "#ff7053",
    wine = "#641238",
    cyan = "#0baadd",
    ice = "#7bfbff",
    blue = "#115590",
    lime = "#b7ff35",
    gold = "#fff164";
  const pi = Math.PI,
    { sin, cos, hypot } = Math;
  const shapes = new Map();
  let c;
  function shape(d) {
    let path = shapes.get(d);
    if (!path) {
      path = new Path2D(d);
      shapes.set(d, path);
    }
    return path;
  }
  function p(d, color, stroke = ink, w = 1.15) {
    const path = typeof d === "string" ? shape(d) : d;
    if (color) {
      c.fillStyle = color;
      c.fill(path);
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke(path);
    }
  }
  function f(d, color) {
    p(d, color, null);
  }
  function l(d, color = ink, w = 0.72) {
    p(d, null, color, w);
  }
  function e(x, y, a, b, color, stroke = null, w = 1) {
    const path = new Path2D();
    path.ellipse(x, y, a, b, 0, 0, pi * 2);
    p(path, color, stroke, w);
  }
  function at(x, y, a = 0, sx = 1, sy = 1) {
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  }
  function pop() {
    c.restore();
  }
  function badge(x, y, r, tilt = 0) {
    at(x, y, tilt, r / 4, r / 4);
    e(0, 0, 4.2, 4.2, gray, ink, 1.3);
    e(0, 0.2, 3.65, 3.65, ink);
    f("M-2.6 -2.4Q0 -4.3 2.6 -2.4L.46 0L2.6 2.5Q0 4.4 -2.6 2.5L-.46 0Z", white);
    l("M-3.5 -1.5Q-2.6 -3.6 -.5 -3.7", spark, 0.56);
    pop();
  }
  function segment(x, y, x2, y2, w, draw) {
    at(x, y, Math.atan2(x - x2, y2 - y), w, hypot(x2 - x, y2 - y) / 14);
    draw();
    pop();
  }
  // Analytic two-link solver. The bend sign keeps knees on the front of
  // the silhouette and elbows behind it throughout each footfall.
  function hinge(x, y, X, Y, a, b, sign) {
    const dx = X - x,
      dy = Y - y,
      d = hypot(dx, dy) || 0.001;
    const h = Math.min(
      d * 0.83,
      Math.max(d * 0.17, (a * a - b * b + d * d) / (2 * d)),
    );
    const r = Math.sqrt(Math.max(0, a * a - h * h)) * sign;
    return [x + (h * dx + r * dy) / d, y + (h * dy - r * dx) / d];
  }
  function smooth(x) {
    x = Math.min(Math.max(0, x), 1);
    return x * x * (3 - 2 * x);
  }
  const mix = (a, b, u) => a + (b - a) * u;
  // Hip height and trunk tilt at anticipation and contact. Each attack
  // settles back into the current gait, including during a jump.
  const stances = {
    6: [
      [2, -0.15, 1, 0.16],
      [7, 0.2, -1, -0.09],
      [3, -0.23, 2, 0.26],
      [-1, -0.17, 10, 0.53],
    ],
    7: [
      [5, 0.35, 5, 0.94],
      [5, 0.7, 13, 0.78],
      [7, 0.51, 6, 1.18],
      [10, 0.48, 4, 1.02],
    ],
    8: [
      [2, -0.18, 3, 0.21],
      [6, 0.26, -1, -0.12],
      [-2, -0.19, 7, 0.42],
      [-1, -0.09, 12, 0.55],
    ],
  };
  // Map contact points into the tilted shoulder frame so the hands can
  // still plant against the ground as the body follows through.
  function local(m, x, y) {
    const h = y - m.hip;
    return [
      x * cos(m.lean) + h * sin(m.lean),
      h * cos(m.lean) - x * sin(m.lean),
    ];
  }
  function combatPose(m, q, move) {
    if (!move || !stances[m.id][move - 1]) return;
    const special = move === 4,
      hit = special ? 0.4 : 0.27,
      ready = hit * (special ? 0.56 : 0.46),
      recover = m.id === 7 ? 0.72 : special ? 0.59 : move === 3 ? 0.47 : 0.38,
      cock = smooth(q / ready),
      rise = smooth((q - ready) / (hit - ready)),
      wind = cock * (1 - rise),
      drive = rise * smooth((1 - q) / (1 - recover)),
      arc = 4 * rise * (1 - rise);
    const [prep, angle, depth, tilt] = stances[m.id][move - 1];
    m.hip += prep * wind + depth * drive;
    m.lean = mix(m.lean, angle, wind);
    m.lean = mix(m.lean, tilt, drive);
    Object.assign(m, {
      move,
      wind,
      drive,
      arc,
      shot: drive,
      dash: m.id === 7 ? drive : 0,
      gleam: smooth(q / ready) * smooth((0.76 - q) / 0.26),
      q,
    });
  }
  // Blend each wrist from locomotion to windup, then contact. A curved
  // path keeps striking hands clear of the face and ribcage.
  function stroke(m, X, Y, start, finish, cx = 0, cy = 0) {
    const w = m.wind,
      d = m.drive;
    // Bow the path around the shoulder during the transition to locomotion.
    // Linear interpolation can drive the wrist through the shoulder and flip
    // the elbow when a running arm starts on the opposite side.
    const curve = 4 * (w + d) * (1 - w - d),
      side = Math.sign(start[0]);
    return [
      X * (1 - w - d) +
        start[0] * w +
        finish[0] * d +
        cx * m.arc +
        curve * side * 10,
      Y * (1 - w - d) +
        start[1] * w +
        finish[1] * d +
        cy * m.arc +
        curve * (m.id === 8 && m.move === 2 ? 11 : 7),
    ];
  }
  function wrist(m, sx, sy, X, Y, reach, clearance) {
    const dx = X - sx,
      dy = Y - sy;
    const scale = mix(
      1,
      Math.min(1, reach / (hypot(dx, dy) || 1)),
      smooth(4 * (m.wind + m.drive)),
    );
    X = sx + dx * scale;
    Y = sy + dy * scale;
    if (!m.air) {
      const spill =
        (m.hip + X * sin(m.lean) + Y * cos(m.lean) + clearance) *
        smooth(4 * (m.wind + m.drive));
      if (spill > 0) {
        X -= spill * sin(m.lean);
        Y -= spill * cos(m.lean);
      }
    }
    return [X, Y];
  }
  function thigh() {
    p("M-4 -2Q0 -5 4 -2Q7 3 3.5 11L3 15H-3L-5 6Z", navy);
    f("M-4 -1L-2 0L-2 8L2 13L-2 14L-5 4Z", ink);
    f("M2 -1Q7 2 3.1 10L3.5 5L1 2Z", "#424a65");
    l("M3 0L4 2.5", gray, 0.75);
  }
  function shin() {
    p("M-3 -1L2 -2Q6 2 3 9L2.3 15H-3.3L-4 4Z", ink);
    f("M-1 0L2 -1L3.7 3L2 10L-1 14L-2 7Z", navy);
    l("M2 0L3 3L2 6", gray, 0.67);
  }
  // Diamondhead
  function stoneBoot() {
    p("M-3 0L1.8 -2L4 1L6 3L3 15H-4L-6 4Z", jade);
    f("M-5.5 4L-1.4 6L-2 14L-3.6 14Z", sea);
    f("M-5 3L-2.7 0L2 -1L.6 3L4 1L-.7 6Z", mint);
    f("M4.9 4L1.6 6L.5 13L2.8 14Z", "#0d9c8c");
    l("M-5 4L-1 6L5 3", sea, 0.52);
  }
  function stoneForearm() {
    p("M-4 -1L-9 -5L-6 8L-4 14L3.6 15L6 4L3 0Z", jade);
    f("M-9 -5L-5 1L-3 11L-6 7Z", sea);
    f("M-4 0L2 0L4 4L1 5L-1 12L-1 4Z", mint);
    f("M-2 14L0 7L5 5L3.3 14Z", "#119587");
    l("M-7 -2L-2 4L3 3M0 7L4 5", sea, 0.62);
    l("M-3 1L1 1L2 2", spark, 0.74);
  }
  function diamondArm(side, m) {
    const far = side === 1,
      blade = m.move === 2 ? true : far && m.move !== 4,
      a = blade ? m.shot : 0;
    const sx = far ? 11 : -11,
      sy = -23;
    let X = far ? 21 : -19,
      Y = far ? -3 : -0.2;
    if (m.run) {
      X = mix(X, side * 9, m.run) - side * 21 * m.wave;
      Y = mix(Y, -11, m.run) + 6 * side * m.wave;
    }
    if (m.air) {
      X = side * 24 - 4;
      Y = far ? -26 + m.drop * 15 : -10 - m.drop * 12;
      Y -= m.apex * 6;
    }
    if (m.hit) {
      X = side * 16 - 5;
      Y = -11;
    }
    switch (m.move) {
      case 1:
        [X, Y] = far
          ? stroke(m, X, Y, [18, -15], [34, -17], 5, -4)
          : stroke(m, X, Y, [-26, -9], [-20, -18], -3);
        break;
      case 2:
        [X, Y] = far
          ? stroke(m, X, Y, [24, -31], [34, -12], 6, 4)
          : stroke(m, X, Y, [-17, -2], [13, -19], 11, 2);
        break;
      case 3:
        [X, Y] = far
          ? stroke(m, X, Y, [18, -7], local(m, 37, -35), 7, -4)
          : stroke(m, X, Y, [-25, -18], [7, -13], -8, 8);
        break;
      case 4:
        [X, Y] = stroke(
          m,
          X,
          Y,
          [side * 25, -38],
          local(m, far ? 38 : -8, -5),
          side * 12,
          -1,
        );
        break;
      default:
        X = mix(X, far ? 34 : -19, a) - m.wind * 5;
        Y = mix(Y, far ? -17 : -5, a) + 1.4 * m.breath;
        if (!far) {
          X -= m.shot * 4;
          Y -= m.shot * 6;
        }
    }
    if (m.move)
      [X, Y] = wrist(
        m,
        sx,
        sy,
        X,
        Y,
        m.move === 4 ? 40 : 28,
        m.move === 4 ? 5 : 7,
      );
    const [ex, ey] = hinge(sx, sy, X, Y, 11, 13, -1);
    segment(sx, sy, ex, ey, 1, () => {
      p("M-5 -1L2 -4L6 2L4 13L0 16L-4 13L-6 5Z", jade);
      f("M-5 4L-1 7L0 15L-4 12Z", sea);
      f("M3 0L5 3L3 10L2 5L-3 3Z", mint);
    });
    segment(ex, ey, X, Y, 1, stoneForearm);
    if (m.move === 4 && m.gleam > 0.02) {
      at(X, Y, m.q * 2, m.gleam, m.gleam);
      e(0, 0, 11, 11, "#3bfec341", mint, 0.94);
      for (let j = 0; j < 4; j++) {
        c.rotate(pi / 2);
        p("M-2 -9L0 -15L2 -9L0 -5Z", mint, sea, 0.72);
        f("M-1 -10L0 -14L0 -6Z", spark);
      }
      pop();
    }
    at(X, Y, Math.atan2(ex - X, Y - ey));
    if (m.move === 1 && far && m.gleam > 0) {
      for (const s of [-1, 1]) {
        at(s * 2.4, 0, -s * 0.48, m.gleam, m.gleam);
        p("M-2 0L-.8 10L2 5L2 -1Z", jade, ink, 0.83);
        f("M-1 1L-1 9L1 2Z", spark);
        pop();
      }
    }
    if (m.move === 3 && far && m.gleam > 0.08) {
      at(0, -6, 0, 1, m.gleam * (0.43 + 0.57 * m.drive));
      p("M-5 2L-8 -4L-5 14L0 36L6 9L5 0L1 -4Z", jade);
      f("M0 36L1 10L5 1L5 9Z", sea);
      f("M-6 -1L-4 12L0 33L-1 10Z", mint);
      l("M-4 1L-1 10L0 26", spark, 1.32);
      l("M-5 11L0 8L5 10", sea, 0.74);
      pop();
    } else if (a > 0.35) {
      at(0, -2, 0, 1, a);
      p("M-4 -2L.5 -5L4 -1L3 8L1 6L0 12L-4 7Z", jade);
      f("M-4 -1L.5 -4L0 11L-1 3L-3 6Z", mint);
      f("M1 -1L3 0L2 6L0 10Z", sea);
      l("M-2 -1L-.5 6", spark, 1.1);
      pop();
    } else {
      p("M-3 -1L2 -2L5 1L4 5L-2 6L-5 4Z", jade);
      f("M-4 4L2 2L4 4L-2 5Z", sea);
      l("M-2.5 1L-2 5M.2 0L1 5M3 1L3 3", sea, 0.8);
      l("M-3 1L-.6 0L2 .1", mint, 1.4);
    }
    pop();
    at(sx, sy, 0, side, 1);
    p("M-5 3L-4 -4L1 -7L6 -5L9 1L6 6L2 8Z", jade);
    f("M-4 -3L1 -6.5L6 -4L1 -3L-2 2L-4 2Z", mint);
    f("M1 4L8 1L6 5L2 7L-4 3Z", sea);
    l("M-4 2L1 4L8 1M1 4L0 -2", sea, 0.72);
    l("M-3 -3L1 -5.3L3 -5", spark, 1);
    pop();
  }
  function diamond(m) {
    for (const side of [1, -1]) {
      const flare = m.move === 4 ? m.gleam : 0;
      at(
        side * 8,
        -25,
        side * (0.44 + 0.23 * flare) + 0.08,
        side,
        1 + 0.51 * flare,
      );
      p("M-3 1L-2 -10L1 -23L4 -11L4 0Z", jade);
      f("M-2.5 0L-.4 -3L1 -22L-2 -10Z", mint);
      f("M.2 -2L2 -13L4 -10L3 1Z", sea);
      l("M-1 -10L.5 -17", spark, 0.75);
      pop();
    }
    diamondArm(1, m);
    p("M-8 2L-8 -8L-15 -22L-11 -28L-5 -30L8 -30L15 -23L13 -14L8 -9L7 2Z", navy);
    f(
      "M-8 -9L-4 -4L-.5 -7L8 -4L9 1L-8 1ZM-13 -20L-4 -16L5 -19L14 -18L12 -15L4 -16L-4 -13L-11 -15Z",
      ink,
    );
    f("M4 -28L11 -27L14 -22L13 -18L5 -20L8 -25Z", gray);
    f("M-7 -27L-2 -30L4 -26L-2 -23L-7 -24Z", "#3c4161");
    l("M-8 -11L-2 -9L4 -12L10 -9", ink, 1.6);
    p(
      "M8 -22L12 -30L12 -24L10 -20ZM-8 -23L-10 -32L-3 -25L-4 -21Z",
      jade,
      ink,
      0.8,
    );
    f("M-9 -30L-6 -23L-4 -24ZM9 -22L11 -27L10 -22Z", mint);
    at(
      3,
      -29,
      -m.lean * 0.75 +
        0.05 * m.breath +
        0.18 * m.gaze +
        0.12 * m.landing -
        0.35 * m.hurt,
    );
    p("M-7 2L-5 -6L-9 -13L8 -11L8 -6L10 -3L8 2L2 5Z", jade);
    f("M-8 -12L7 -11L3 -8L-4 -7L-5 0L-6 1L-4 -6Z", mint);
    f("M-6 2L-3 -7L1 -4L-1 0L3 4ZM8 -6L9 0L4 3L6 -3Z", sea);
    p("M-3 -7L7.8 -8L8.5 -5L3 -3L0 -3Z", ink, ink, 0.53);
    // The crystal visor closes around the central seam.
    const aperture =
      (m.focus ? 0.63 : m.weak ? 0.68 : 1.14) * (1 - 0.9 * m.squint);
    at(0, -5.15 + 0.28 * m.gaze, 0, 1, aperture);
    c.translate(0, 5.15);
    f(
      "M-.4 -6L4 -5.2L3 -4L1 -4ZM6 -5.5L7.8 -7L7.6 -5.1L6.3 -4.5Z",
      m.shot > 0.3 ? spark : gold,
    );
    pop();
    p("M0 -2L6 -3L9 -2L8 1L4 3L.3 1Z", mint, sea, 0.73);
    if (m.hurt > 0.3 || m.shot > 0.25) {
      p(
        "M.7 .65L2.1 -1.2L7 -1.65L8 -.4L6.8 1.2L2.5 1.5Z",
        m.hit ? white : ink,
        ink,
        0.74,
      );
      if (!m.hit) f("M1.9 -.1L2.45 -.97L6.6 -1.33L7.3 -.6Z", white);
    } else if (m.focus || m.weak || m.landing > 0.3)
      l("M1 .2L2 -1L7 -1L8 -.5", ink, 1);
    else l("M.9 -1L2 .45L7 0L8 -.8", ink, 0.91);
    l("M-5 -11.4L4 -10.7", spark, 0.93);
    pop();
    badge(3, -22, 3.55, -0.03);
    diamondArm(-1, m);
  }
  // Four Arms
  function muscle() {
    p("M-5 -1Q-1 -6 4 -3Q8 3 4 9L4 14L-3 16L-5 10Q-8 6 -5 -1Z", red);
    f("M-5 -1Q-2 5 4 7L0 8L3 13L-3 15L-6 7Z", ruby);
    f("M-5 9L0 14L-3 15Z", wine);
    f("M-1 -2Q6 -4 5 5L3 1Z", scarlet);
    l("M-5 6L-2 8L1 8", wine, 0.65);
  }
  function redForearm() {
    p(
      "M-3 -1L-5 -2L-5 1L-8 0L-6 4L-7 4L-4 12L-3 15L3.8 15L5 11Q10 4 4 -.5Z",
      red,
    );
    f("M-5 0L-3 4L-2 3L1 8L6 4L3 13L-3 14L-7 3L-4 4Z", ruby);
    f("M-6 4L-2 8L-.5 13L-3 14Z", wine);
    f("M-.5 0L3 -1L6 3L4 2L4 5L1 1Z", scarlet);
    l("M-5 3L-4 6M5 5L3 9", wine, 0.7);
    p("M-4.2 12L4.7 11.5L4 15L-4 15Z", ink);
  }
  function glove() {
    p("M-4 -2L3 -2L6 .5L5 5L1 7L-4 6L-6 4Z", ink);
    p("M-4 1L-2 .5L-.3 1L2 0L5 1L4 5L1 6L-3 5Z", red, ink, 0.78);
    f("M-4 2L0 4L5 2L4 5L.3 6L-3 5Z", ruby);
    l("M-1 2L-.7 5M2 1L2 5", ink, 0.76);
    p("M-4 -1L-1 -1L0 2L-4 3L-6 1Z", ruby, ink, 0.8);
    l("M-.5 1.6L3 1.2", scarlet, 0.8);
  }
  function fourArm(side, lower, m) {
    const far = side === 1,
      phase = lower ? m.second : m.first;
    let sx = side * (lower ? 11 : 15),
      sy = lower ? -15 : -28;
    let X = side * (lower ? 17 : 31),
      Y = lower ? 4 : -10;
    if (m.run) {
      X += side * (lower ? 5 : -9) * m.wave;
      Y += side * (lower ? -4 : 5) * m.wave;
    }
    if (!lower && far) Y -= 12;
    if (lower && far) {
      X += 5;
      Y -= 3;
    }
    if (m.air) {
      X = side * (lower ? 16 : 30);
      Y = lower ? -2 - 7 * m.drop : -39 + 22 * m.drop;
      X += side * 6 * m.apex;
    }
    if (m.hit) {
      X = side * (lower ? 19 : 30) - 6;
      Y -= lower ? 9 : 13;
    }
    if (m.move === 1) {
      if (far) {
        const d = lower
          ? smooth((m.q - 0.22) / 0.16) * smooth((1 - m.q) / 0.38)
          : m.drive * smooth((0.78 - m.q) / 0.43);
        [X, Y] = stroke(
          { ...m, drive: d },
          X,
          Y,
          lower ? [20, -12] : [24, -22],
          lower ? [38, -19] : [48, -33],
          3,
        );
      } else {
        [X, Y] = stroke(
          m,
          X,
          Y,
          lower ? [-23, 4] : [-34, -19],
          lower ? [-11, 1] : [-31, -17],
          -5,
        );
      }
    } else if (m.move === 2) {
      if (far) {
        [X, Y] = stroke(
          m,
          X,
          Y,
          lower ? [18, -6] : [27, -37],
          lower ? [25, 0] : [24, -42],
          6,
        );
      } else {
        const follow =
          smooth((m.q - 0.25) / 0.23) * smooth((0.87 - m.q) / 0.24);
        sx += m.drive * (lower ? 9 : 11);
        [X, Y] = stroke(
          m,
          X,
          Y,
          lower ? [-20, 4] : [-35, -11],
          lower ? [23, -7 - follow * 6] : [31, -25 - follow * 8],
          8,
          11,
        );
      }
    } else if (m.move === 3) {
      [X, Y] = lower
        ? stroke(m, X, Y, [side * 19, -16], [side * 26, -5], side * 3)
        : stroke(
            m,
            X,
            Y,
            [side * 20, -56],
            local(m, far ? 51 : 24, far ? -18 : -18),
            far ? 18 : 23,
            -4,
          );
    } else if (m.move === 4) {
      const hand = lower ? (far ? 22 : -1) : far ? 43 : -24;
      [X, Y] = stroke(
        m,
        X,
        Y,
        lower ? [side * 34, -27] : [side * 19, -58],
        local(m, hand, lower ? -4.5 : -6),
        side * (lower ? 8 : 17),
        -5,
      );
    } else {
      if (far) {
        X = mix(X, lower ? 41 : 51, phase) - 6 * m.wind;
        Y = mix(Y, lower ? -18 : -34, phase) - 3 * m.wind;
      } else {
        X -= m.wind * 3 + phase * 4;
        Y += m.wind * 3 - phase * (lower ? 10 : 6);
      }
      Y += m.breath * (lower ? 0.75 : 1.4);
    }
    const size = lower ? 0.84 : 1.07,
      len = 13.5 * size;
    if (m.move)
      [X, Y] = wrist(
        m,
        sx,
        sy,
        X,
        Y,
        (m.move === 4 ? 52 : 38) * size,
        m.move === 4 ? (lower ? 4.5 : 6) : 7,
      );
    const [ex, ey] = hinge(sx, sy, X, Y, len, 16 * size, far && lower ? 1 : -1);
    segment(sx, sy, ex, ey, size, muscle);
    segment(ex, ey, X, Y, size, redForearm);
    at(X, Y, Math.atan2(ex - X, Y - ey), size, size);
    if (m.move === 4 && m.gleam > 0.01) {
      at(0, 2, -m.q * 2, m.gleam, m.gleam);
      e(0, 0, 10.8, 10.8, "#ff4b2c45");
      l("M-9 0A9 9 0 0 1 6 -7M9 -2A9 9 0 0 1 -4 8", scarlet, 1.6);
      l("M-7.7 -1A8 8 0 0 1 2 -7M8 1A8 8 0 0 1 2 7.8", gold, 1);
      pop();
    }
    glove();
    if (m.move === 4 && m.gleam > 0.2) {
      at(0, 2, 0, m.gleam, m.gleam);
      l("M-4 1L-1 2L4 0", gold, 1.25);
      pop();
    }
    pop();
    if (!lower) {
      at(sx, sy, -side * 0.56, side, 1);
      p("M-6 2Q-6 -7 1 -7Q9 -5 8 2L7 5L-5 5Z", ink);
      p("M-6 1Q-6 -7 1 -7Q7 -6 8 2L-5 1Z", white, ink, 0.8);
      f("M-6 -2L-2 -5L-1 1H-6Z", "#bec6d8");
      if (!far) badge(1, -1.6, 3.6, 0.25);
      pop();
    }
  }
  function four(m) {
    fourArm(1, false, m);
    fourArm(1, true, m);
    p(
      "M-8 1L-11 -11L-15 -17L-18 -31L-11 -35L7 -36L16 -32L19 -24L14 -18L9 -10L8 1Z",
      white,
      ink,
      1.5,
    );
    f(
      "M-16 -25Q-9 -16 5 -20L15 -22L11 -16L6 -15L3 -18L-5 -15L-3 -13L-5 -10L-2 -9L-6 -5L-8 0L-11 -10L-16 -19Z",
      "#b5c1d7",
    );
    f(
      "M-17 -31L-11 -36L8 -37L16 -32L15 -30L11 -31L7 -29L6 -11L4 0L0 0L1 -15L1 -30L-6 -32L-12 -32Z",
      ink,
    );
    l("M-14 -24Q-6 -17 1 -19M6 -19Q15 -18 17 -24M-10 -13L-6 -12", navy, 0.8);
    p("M-7 -34L-4 -39L9 -38L13 -33L10 -31L2 -31Z", ruby);
    at(
      4,
      -39,
      -m.lean * 0.78 +
        0.035 * m.breath +
        0.19 * m.gaze -
        0.39 * m.hurt +
        0.13 * m.landing,
    );
    p("M-7 -3Q-7 -8 -1 -9L5 -8L8 -5L8 3L6 7L-3 6L-6 2Z", red, ink, 1.4);
    f("M-6 -4L-3 -6L-4 -1L-1 2L-1 6L-5 4Z", ruby);
    f("M-5 -7L1 -8L6 -7L7 -5L3 -6L-1 -5Z", scarlet);
    f("M0 -9L3 -8L4 -3L3 1L1 1L1 -6ZM1 4L4 4L4 7L1 7Z", ink);
    for (const x of [-1, 1]) {
      const lid =
        (1 - 0.9 * m.squint) *
        (m.shot > 0.12 ? 1.1 : m.focus || m.weak ? 0.7 : 1);
      at(2.7, -3.9 + 0.24 * m.gaze, 0, x * (x < 0 ? 1 : 0.82), 1);
      // Both rows shut in place. Their distance stays fixed through each blink.
      if (lid < 0.27) {
        l("M.82 1.1L4.91 .07M1.29 3.08L4.05 2.64", ink, 0.82);
        pop();
        continue;
      }
      for (const row of [0, 1]) {
        at(0, row ? 3.1 : 0.9, m.focus || m.shot > 0.12 ? -0.13 : 0.05, 1, lid);
        if (row) p("M1 .03L4.26 -1.04L3.96 .6L1.94 1.01Z", gold, ink, 0.8);
        else p("M.85 .17L5.15 -1.93L4.46 .64L1.95 1.34Z", gold, ink, 0.86);
        pop();
      }
      pop();
    }
    if (m.shot > 0.15 || (m.weak && !m.hit)) {
      at(0, 1, 0, 1, m.weak && !m.attack ? 0.48 : 0.56 + 0.56 * m.shot);
      p(
        "M-2 2Q-1.2 -.2 4 -.1L6.8 .24L7.2 3.76Q4.1 3.1 .35 4.05L-2 3.36Z",
        wine,
        ink,
        0.85,
      );
      f("M-.8 1.36L.46 .6L6.4 .33L6.48 1.16L1.57 1.73Z", white);
      f("M-.8 3.04Q.4 1.9 4.09 2.97L.14 3.57Z", scarlet);
      pop();
    } else if (m.hurt > 0.2 || m.landing > 0.4) {
      p("M-2 3.3L-.7 1.66L5.1 1.3L7 3.1L5 4L1 3.55Z", white, ink, 0.71);
      l("M-.8 2.79L5.26 2.59", ruby, 0.44);
    } else if (m.focus || m.wind > 0.1)
      p("M-1 2L6 1.5L7 3L-.5 3.7Z", white, ink, 0.9);
    else l("M-2 1.5Q.2 4.3 6.46 2.13", ink, 1.15);
    pop();
    fourArm(-1, true, m);
    fourArm(-1, false, m);
  }
  // XLR8. A strip with a moving centerline keeps the stripes perpendicular
  // to the tail even as the player rises, accelerates and brakes.
  function tail(m) {
    const sides = [[], []],
      power = mix(m.run * 0.72, 1, m.dash);
    const n = 36;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        width = 4.7 * Math.pow(1 - u, 0.78);
      const x = -2 - u * (45 + power * 20);
      const y =
        -1 +
        (1 - power) * sin(u * 4.8) * 9 +
        u * sin(m.t * 6 - u * 5) * 4 +
        (m.move === 2 ? -13 : m.move === 3 ? 8 : m.move === 4 ? -5 : 0) *
          m.dash *
          u *
          u -
        u * (m.air ? 9 : 1);
      const theta = Math.atan2(
        y - (i ? sides[0][i - 1].cy : 0),
        x - (i ? sides[0][i - 1].cx : 0),
      );
      for (let k = 0; k < 2; k++) {
        const s = k ? -width : width;
        sides[k].push({
          x: x - s * sin(theta),
          y: y + s * cos(theta),
          cx: x,
          cy: y,
        });
      }
    }
    function stripe(from, to, color, outline) {
      const d = new Path2D();
      for (let j = from; j <= to; j++) {
        const point = sides[0][j];
        d.lineTo(point.x, point.y);
      }
      for (let j = to; j >= from; j--) {
        const point = sides[1][j];
        d.lineTo(point.x, point.y);
      }
      d.closePath();
      p(d, color, outline, 1.15);
    }
    stripe(0, n, ink, ink);
    for (let start = 4; start < 32; start += 7) {
      const end = start + 3;
      stripe(start, end, cyan, null);
      const top = sides[0],
        bot = sides[1],
        lower = new Path2D();
      for (let j = start; j <= end; j++) lower.lineTo(bot[j].x, bot[j].y);
      for (let j = end; j >= start; j--)
        lower.lineTo(
          mix(top[j].x, bot[j].x, 0.68),
          mix(top[j].y, bot[j].y, 0.68),
        );
      p(lower, blue, null);
    }
    const shine = new Path2D();
    for (let i = 2; i < 30; i++)
      shine.lineTo(sides[0][i].x, sides[0][i].y + 0.55);
    p(shine, null, "#baf8ff98", 0.52);
  }
  function xArm(side, m) {
    const far = side === 1,
      sx = side * 6,
      sy = -17,
      w = side * m.wave;
    let X = far ? 19 : -15,
      Y = far ? -10 : 2;
    if (m.run) {
      X = mix(X, side * 6, m.run) - 20 * w;
      Y = mix(Y, -9, m.run) + 6 * w;
    }
    if (m.air) {
      X = far ? 22 : -19;
      Y = (far ? -26 : -6) + (far ? 17 : -12) * m.drop - 4 * m.apex;
    }
    if (m.hit) {
      X = side * 17 - 4;
      Y = -15;
    }
    if (m.move === 1) {
      [X, Y] = far
        ? stroke(m, X, Y, [15, -21], local(m, 33, -20), 6)
        : stroke(m, X, Y, [-19, -10], local(m, -14, -46), -7);
    } else if (m.move === 2) {
      [X, Y] = far
        ? stroke(m, X, Y, [6, 4], local(m, 33, -13), 3, 1)
        : stroke(m, X, Y, [-16, -6], [-29, -12], -5);
    } else if (m.move === 3) {
      [X, Y] = far
        ? stroke(m, X, Y, [16, -19], local(m, 39, -22), 8, -3)
        : stroke(m, X, Y, [-9, -8], local(m, 27, -16), 9, -1);
    } else if (m.move === 4) {
      const pump = 4 * cos(m.q * 22);
      [X, Y] = far
        ? stroke(m, X, Y, local(m, 25, -7), local(m, 35, -21 + pump), 5)
        : stroke(m, X, Y, [-27, -17], local(m, -11, -38 + pump), -6);
    } else {
      X = mix(X, far ? 1 : -24, m.dash);
      Y = mix(Y, far ? 4 : -10, m.dash) + m.breath;
    }
    if (m.move) [X, Y] = wrist(m, sx, sy, X, Y, 26, m.move === 2 ? 11 : 8);
    const [ex, ey] = hinge(sx, sy, X, Y, 10.4, 13, -1);
    segment(sx, sy, ex, ey, 0.76, () => {
      p("M-3 -1Q.5 -5 4 0L2.5 13L-2 15L-4 4Z", far ? blue : cyan);
      f("M-3 2L.2 6L-1 12L-2 10Z", blue);
      p("M-4 4L-3 -1Q0 -5 4 -1L4 5L1 6Z", ink);
    });
    segment(ex, ey, X, Y, 0.82, () => {
      p("M-2 1L-4 -4L2 0L3 6L1 14H-1.5L-3 6Z", cyan);
      f("M-3 -2L-.5 3L0 14L-1.4 12Z", blue);
      l("M1 2L2 4L1 9", ice, 0.78);
    });
    at(
      X,
      Y,
      Math.atan2(ex - X, Y - ey) - (m.move === 2 && far ? 0.39 * m.drive : 0),
    );
    if (m.move === 2 && far && m.drive > 0.04) {
      at(0, 3, 0, m.drive, m.drive);
      p("M-2 -2Q-8 7 -6 18L-3 5L1 19L2 4L7 14L4 -1Z", ice, blue, 0.84);
      l("M-3 1L-5 12M0 1L1 14M3 1L6 10", white, 0.73);
      pop();
    }
    p("M-1.4 -1H1L3 2L3 6L1 3L.3 8L-.7 4L-2 7L-2.4 3Z", ink, ink, 0.62);
    l("M0 0L1 1L1 3", gray, 0.54);
    pop();
  }
  function speed(m) {
    xArm(1, m);
    p("M-5 0L-6 -12L-9 -19L-5 -22L5 -23L10 -18L6 -9L5 0Z", ink);
    p("M-3 -20L3 -21L8 -18L6 -12L3 -9L2 -3L-.6 -7L-4 -12Z", white, navy, 0.65);
    f("M-4 -12L2 -9L2 -2L0 -5Z", "#96bdcb");
    f("M-6 -17L-2 -12L-4 -8Z", cyan);
    p("M0 -21L2 -28L6 -27L7 -20Z", cyan);
    at(
      5,
      -25,
      -m.lean * 0.42 -
        0.03 * m.breath +
        0.17 * m.gaze -
        0.33 * m.hurt +
        0.16 * m.landing,
    );
    p("M-3 2Q-8 -6 -21 -14Q-4 -16 5 -9L8 -6L9 1L6 5L3 6Z", ink);
    f("M-18 -13Q-8 -13 3 -7L-5 -7L-2 -3Z", "#444f71");
    f("M-15 -12L-7 -10L-3 -8Z", gray);
    p("M-4 -5Q0 -9 6 -7L8 -3L7 -2L10 .7L6 2L6 5L2 4L-2 .5Z", cyan, ink, 0.8);
    f("M-4 -4L-.5 -6L-.7 -2L3 1L2 4L-1 1Z", blue);
    l("M-1 -6L2 -6L6 -5", ice, 0.67);
    if (m.dash > 0.16 || m.run) {
      p("M-3 -6L7 -7L11 -2L10 .6L4 2L1 0Z", ink);
      at(
        0,
        -3.5 + 0.42 * m.gaze,
        0,
        1,
        (1 - 0.79 * m.squint) * (m.focus ? 0.75 : 1),
      );
      f("M1 -1.5L8 -1.5L9 .5L4 1.5Z", m.dash > 0.3 ? ice : lime);
      l("M4 -1L7 -1", white, 0.5);
      if (m.dash > 0.19) f("M-.8 -.45L9 -.1L6 .4L4 .39Z", white);
      if (m.move === 4 && m.dash > 0.04) {
        at(3, 0, -m.lean * 0.58, m.dash, m.dash);
        f("M-29 0L0 -2L10 0L0 2Z", "#84f7ffab");
        f("M-24 0L1 -.7L7 0L0 .9Z", white);
        pop();
      }
      pop();
    } else {
      const lid = (1 - 0.9 * m.squint) * (m.focus || m.weak ? 0.68 : 1);
      at(0, -3 + 0.47 * m.gaze, 0, 1, lid);
      p("M-.4 -1.6L5 -1L6 1L2 1.7Z", lime, ink, 0.8);
      e(4, 0.25, 0.56, 0.92, ink);
      pop();
      if (lid < 0.27) l("M1 -3.6L5.51 -2.15L2.1 -1.9", ink, 0.83);
      if (m.hurt > 0.25 || m.weak)
        p("M3.4 1L5 -.1L7 -.26L9 .44L6 1.4Z", m.hit ? white : ink, ink, 0.73);
      else l(m.focus ? "M4 .7L7 -.2L9 .3" : "M3 -.16Q5 1.44 9 .3", ink, 0.86);
    }
    p("M2 2L7 1L7 4L3 5Z", blue, ink, 0.8);
    pop();
    badge(2, -16, 2.75);
    xArm(-1, m);
  }
  function leg(side, m) {
    const { id } = m,
      x = (id === 7 ? 2 : id === 8 ? 6 : 5) * side,
      y = m.hip;
    let X = side * (id === 7 ? 13 : id === 8 ? 15 : 14),
      Y = id === 7 ? -5 : -3;
    if (m.run) {
      const phase = m.phase + (side < 0 ? pi : 0),
        d = id === 7 ? 25 : 19;
      const lift = Math.max(0, -sin(phase));
      X = mix(X, d * cos(phase) - 1 - (id === 7 ? 13 : 7) * lift * lift, m.run);
      Y -= (id === 7 ? 15 : 12) * lift ** 1.2 * m.run;
    }
    if (m.air) {
      X = side * (id === 7 ? 15 : 13) - 4;
      Y -= side > 0 ? 14 - 7 * m.drop : 6 + 2 * m.drop;
      Y -= (side > 0 ? 3.1 : 5.3) * m.apex;
      X += (side > 0 ? 3 : 5) * m.apex;
    }
    if (m.attack && !m.run && !m.air) {
      X += side * m.shot * 3;
    }
    if (id === 7) {
      if (m.move === 2) {
        X = mix(X, side > 0 ? 23 : -22, m.drive);
        Y = mix(Y, side > 0 ? -5 : -7, m.drive);
      } else if (m.move === 3) {
        X = mix(X, side > 0 ? -6 : -30, m.drive);
        Y = mix(Y, side > 0 ? -5 : -16, m.drive);
      } else if (m.move === 4) {
        const cycle = side * cos(m.q * 22);
        X = mix(X, cycle * 22 - 6, m.drive);
        Y = mix(Y, -5 - 15 * Math.max(0, side * sin(m.q * 22)), m.drive);
      } else {
        X = mix(X, side * 16 - 11, m.dash);
        Y -= m.dash * (side < 0 ? 7 : 0);
      }
    }
    const length = id === 7 ? (m.run ? 14.2 : 14.7) : id === 8 ? 16 : 14.6;
    const [kx, ky] = hinge(x, y, X, Y, length, length, 1);
    const width = id === 7 ? 0.65 : id === 8 ? 1.2 : 1;
    segment(x, y, kx, ky, width, thigh);
    segment(kx, ky, X, Y, width, id === 6 ? stoneBoot : shin);
    at(
      X,
      Y,
      (m.air ? side * 0.18 : 0) +
        (m.run ? 0.45 * m.run * Math.max(0, -side * sin(m.phase)) : 0),
    );
    if (id === 6) {
      p("M-4 -2L1 -2L3 0L8 1L8 3H-4Z", jade);
      f("M-4 1L5 2L7 3L-4 3Z", sea);
      l("M0 -1L3 .7L6 1", mint, 1);
    } else if (id === 8) {
      p("M-4 -2L1 -3L3 -1L7 -.6L10 1L9 3H-4Z", red);
      f("M-4 0L2 1L9 2L9 3H-4Z", ruby);
      l("M6 0L6 2M8 .5L8 2", wine, 0.64);
      l("M0 -1L5 0", scarlet, 0.77);
    } else {
      if (m.move === 4 && m.gleam > 0.02) {
        at(0, 0, m.q * 24, m.gleam, m.gleam);
        e(0, 0, 7, 7, "#7bfbff40", cyan, 1);
        l("M-5 0A5 5 0 0 1 4 -3M6 0A6 6 0 0 1 -1 6", ice, 1.8);
        pop();
      }
      e(0, 0.1, 4.3, 4.35, navy, ink, 1);
      at(0, 0.1, m.run || m.attack ? m.wheel : 0);
      e(0, 0, 2.2, 2.2, gray, ink, 0.8);
      l("M0 -2V0L1 1", white, 0.59);
      pop();
      p("M-5 1L-3 -3L-2 -6L2 -6L4 -2L6 2L3 .4Q0 -4 -3 1Z", cyan, ink, 0.86);
      f("M-2 -5H1L3 -2L0 -3Z", ice);
    }
    pop();
  }
  return function paintSetA(ctx, id, t, state, progress = 0, motion) {
    if (id < 6 || id > 8) return;
    c = ctx;
    c.save();
    c.lineJoin = c.lineCap = "round";
    const gait = state === "hurt" ? state : (motion?.state ?? state),
      run = gait === "move" ? smooth(motion?.speed ?? 1) : 0,
      attack = state === "attack",
      air = gait === "jump" || gait === "fall",
      hit = state === "hurt";
    const q = Math.max(0, Math.min(progress, 1));
    const pulse = (start, end, recovery) =>
      attack
        ? smooth((q - start) / (end - start)) *
          (1 - smooth((q - recovery) / (1 - recovery)))
        : 0;
    const move = attack && (motion?.special ? 4 : motion?.combo);
    const wind = attack && !move ? sin(pi * Math.min(1, q / 0.25)) : 0;
    const shot = move ? 0 : pulse(0.12, 0.32, 0.58),
      dash = move ? 0 : pulse(0.08, 0.27, 0.71);
    const phase = motion?.phase ?? t * (id === 7 ? 22 : id === 8 ? 11.3 : 13.1);
    const breath = sin(t * 4.3 + id) * 0.61;
    const hurt = hit ? sin(pi * q) : 0;
    const landing = motion?.landing ?? 0,
      apex = motion?.apex ?? 0;
    const hip =
      landing * 5.5 -
      apex * 1.65 +
      (id === 6 ? -27 : id === 7 ? -27 : -30) +
      mix(breath, 1.6 * cos(phase * 2), run) +
      wind * 3 +
      hurt * 3 +
      (id === 7 ? dash * 6 : shot * 2);
    const lean =
      landing * 0.135 -
      apex * 0.12 +
      (id === 7 ? 0.32 : 0.045) +
      run * (id === 7 ? 0.53 * (1 - dash) : 0.28 * (1 - shot * 0.8)) +
      (air ? 0.14 : 0) +
      (id === 7 ? dash * 0.78 : shot * 0.19) -
      0.2 * wind -
      0.35 * hurt;
    const m = {
      id,
      focus: !!motion?.alert,
      gaze: motion?.lookY || 0,
      weak: (motion?.hp ?? 100) <= 30,
      squint: Math.max(
        hurt,
        landing * 0.7,
        attack ? 0 : 1 - Math.abs((t % 3.8) - 3.45) * 12,
      ),
      landing,
      apex,
      t,
      hip,
      lean,
      breath,
      phase,
      run,
      attack,
      air,
      drop:
        motion && air
          ? (gait === "fall" ? 0.4 : 0) +
            (gait === "fall" ? 0.6 : 0.4) * smooth(motion.airQ ?? 0)
          : +(gait === "fall"),
      hit,
      hurt,
      wind,
      shot,
      dash,
      wave: cos(phase) * run,
      wheel: motion ? phase * 1.32 : t * 29,
      first: pulse(0.09, 0.28, 0.54),
      second: pulse(0.19, 0.4, 0.64),
    };
    combatPose(m, q, move);
    if (id === 7) {
      at(0, m.hip);
      tail(m);
      pop();
    }
    leg(1, m);
    leg(-1, m);
    at(0, m.hip, m.lean);
    e(0, -0.5, id === 7 ? 5.8 : 9, 5.5, navy, ink, 1.2);
    if (m.move === 2 && m.id !== 7 && q > 0.18 && q < 0.56) {
      const a = smooth((q - 0.18) / 0.1) * smooth((0.56 - q) / 0.2);
      at(0, -24, (0.32 - q) * 3);
      c.globalAlpha *= a;
      if (id === 6) {
        f("M8 34 Q29 23 31 -15 L34 -3 Q30 26 8 34Z", "#84f7ff9b");
        l("M12 30Q30 17 31 -9", mint, 1.1);
      } else {
        f("M8 40 Q46 28 39 -6 L43 3 Q44 32 8 40Z", "#ff8f536b");
        l("M9 40Q42 32 42 6", scarlet, 1.38);
      }
      pop();
    }
    if (id === 6) diamond(m);
    else if (id === 7) speed(m);
    else four(m);
    pop();
    pop();
    c = null;
  };
})();
