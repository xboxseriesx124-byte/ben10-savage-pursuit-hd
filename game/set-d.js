// Original four transformations • vector edition: Heatblast and Cannonbolt.
// Attach feet and hands to the moving shoulder/hip pivots in logical units.
window.paintSetD = (() => {
  "use strict";
  const ink = "#090f1d",
    navy = "#232640",
    gray = "#828fac",
    white = "#fbffff",
    shade = "#b3c3dd",
    shadow = "#7885ab",
    spark = "#fffedb",
    lemon = "#ffeb58",
    yellow = "#ffc317",
    ochre = "#c66a0a",
    orange = "#ff8617",
    red = "#d7331d",
    rock = "#9c191e",
    dark = "#5b1021";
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
  // Heatblast
  function magma(d, stroke = 1.1) {
    l(d, orange, stroke + 1.05);
    l(d, lemon, stroke + 0.4);
    l(d, spark, stroke * 0.74);
  }
  function fireLeg(side, m) {
    const near = side < 0,
      x = 3.4 * side,
      y = m.hip;
    let X = side * (10 + m.strike * 5),
      Y = -2.6,
      roll = 0;
    if (m.run) {
      const angle = m.phase + (near ? pi : 0),
        lift = Math.max(0, -sin(angle));
      X = mix(X, 19 * cos(angle) - 9 * lift * lift - 1, m.run);
      Y -= 13.4 * lift * m.run;
      roll = lift * 0.72 * m.run;
    }
    if (m.air) {
      X = side * mix(13, 8, m.fall) - 3;
      Y -= near ? mix(3, 6, m.fall) : mix(11, 13, m.fall);
      Y -= (near ? 5.4 : 3.7) * m.apex;
      X += 4 * m.apex;
      roll = (near ? 0.85 : 0.24) * (1 - 0.5 * m.fall);
    }
    const [kx, ky] = hinge(x, y, X, Y, 14.3, 15, 1);
    segment(x, y, kx, ky, 1, () => {
      p("M-3.5 -2Q1 -4 4 -.3L4.7 5L2.7 14L-2.5 15L-4.8 6Z", near ? red : rock);
      f("M-3.3 -1L.2 1L-1.2 4L-.5 10L1.6 14L-2 14L-4.3 6Z", near ? rock : dark);
      f("M1 -.5L3.5 .7L4 4L2.5 3Z", orange);
      magma("M-4 4L0 6L4.1 5M0 6L1.4 11L-2.3 14", 0.86);
    });
    segment(kx, ky, X, Y, 1, () => {
      p("M-3 -.6L.8 -2L3.2 -.5L3 6L2 14L-2.3 15L-3 9L-4 4Z", lemon);
      f(
        "M-3 0L0 -1L2.9 0L2.6 3L-.6 5L-3.4 3ZM-3.4 5L-.6 6L2.2 4.5L1.6 9L.3 10L-2.5 8Z",
        near ? red : rock,
      );
      f("M-3 0L-1 -.5L-.8 4L-3.4 3ZM-3 5L-1 6L-.4 9L-2.3 8Z", dark);
      f("M-2 9L1 11L2 9L1 14H-1Z", spark);
      l("M-3 4L-.8 5.5L2.6 3.8", white, 0.7);
    });
    at(X, Y, roll);
    p("M-2.7 -2L1.9 -2L3 -.2L7 1L7.5 2.6H-3.2Z", lemon, ink, 1);
    f("M-2 -1L1 -2L2 0L5 1L-2 1Z", spark);
    l("M-2 1.8L3.4 2M4.2 .6L5.6 1.6", orange, 0.79);
    pop();
  }
  function firePalm(open, m) {
    const k = 0.5 + 0.5 * sin(m.t * 18);
    at(0, 2, -0.09, 1 + 0.06 * k, 1 + 0.12 * k);
    if (open) {
      p(
        "M-3 -1L-5 1L-6 5L-4 7L-3 4L-2 3L-2.4 7L-1 9L.7 8L1.5 5L1.9 8L3.3 7L4.9 3L3.5 -.5Z",
        lemon,
        ink,
        0.93,
      );
      f("M-1 -1L2 -.5L3.1 3L.6 6L-.2 4L-2 6L-2.6 3Z", white);
      l("M-4.5 5L-3.4 2L-2.7 2M.8 5L.5 3M3 6L3.6 3", orange, 0.72);
    } else {
      p(
        "M-3 -2L2 -2L4.8 -.1L5 3L3.8 5L-2.3 5.7L-4.6 4L-4.4 .6Z",
        lemon,
        ink,
        0.98,
      );
      f("M-3 0L-.7 -1L2 0L3 2L-.8 3.7L-3 3Z", spark);
      f("M-4 2L-2 4L2 4L4 3L3.5 4.6L-2 5.3L-4 4Z", orange);
      l("M-3.7 .4L-1 .6L.5 2.1L-2 2.6M-.3 3L-.4 5M2 2L2.4 4.7", ochre, 0.62);
    }
    pop();
  }
  // The charge sits just beyond the fingertips, following the wrist.
  function kindle(m, strength) {
    if (strength < 0.02) return;
    const pulse = 1 + 0.12 * sin(32 * m.t);
    at(0, 9, 0.1 * sin(23 * m.t), strength, strength * pulse);
    e(0, 0, 9, 8, "#ff622941");
    p(
      "M-6 -3 Q-3 -1 -3 -10 Q-1 -9 1 -4 L3 -7 Q9 0 5 4 Q-1 11 -6 4 Q-9 2 -6 -3Z",
      orange,
      rock,
      0.6,
    );
    f("M-4 -2 L-1 0 L1 -5 Q6 3 0 5 Q-6 4 -4 -2", lemon);
    e(0, 2, 2.6, 2.7, spark);
    pop();
  }
  function fireArm(side, m) {
    const front = side === 1,
      sx = 8 * side + (front ? 0 : 4 * (m.split + m.heavy)),
      sy = -18;
    let X = front ? 15 : -16,
      Y = front ? -3 : 1.5;
    if (m.run) {
      X = mix(X, side * 8, m.run) - 18 * side * m.wave;
      Y = mix(Y, -9, m.run) + 6 * side * m.wave;
    }
    if (m.air) {
      X = side * (mix(13, 19, m.fall) + m.apex * 5);
      Y = mix(front ? -35 : -32, front ? -6 : -15, m.fall);
    }
    if (m.hit) {
      X = side * 13 - 2;
      Y = -10;
    }
    X = mix(X, front ? 30 : -21, m.strike) - m.wind * 5;
    Y = mix(Y, front ? -17 : -7, m.strike) + m.breathe * (front ? 1 : -0.85);
    // Alternate the outward lead, a high/low fan and a two-handed shove.
    const { split, heavy, nova } = m;
    let spread = 0;
    if (m.combo >= 2 && !front) {
      Y = mix(Y, -16, m.wind);
      X = mix(X, -16, m.wind);
    }
    if (m.special) {
      X = mix(X, side * 14, m.wind);
      Y = mix(Y, -3, m.wind);
      spread = smooth((m.q - 0.38) / 0.21);
      X = mix(X, side * (29 - 6 * spread), nova);
      Y = mix(Y, -22 - 12 * spread, nova);
    } else if (m.combo === 2) {
      X = mix(X, front ? 25 : 19, split);
      Y = mix(Y, front ? -22 : -5, split);
    } else if (m.combo === 3) {
      X = mix(X, front ? 23 : 17, heavy);
      Y = mix(Y, front ? -17 : -12, heavy);
    }
    const [ex, ey] = hinge(sx, sy, X, Y, 10.4, 12.4, -1);
    segment(sx, sy, ex, ey, 1, () => {
      p("M-3.5 0L1 -3L4 1L3.6 9L2 14L-2.1 15L-4 6Z", front ? rock : red);
      f("M-3 -.3L-1 3L-.5 9L2 13L-1 14L-3 8Z", front ? dark : rock);
      magma("M-3.4 6L-.8 7L3.5 5M-.8 7L1.8 13", 0.8);
    });
    segment(ex, ey, X, Y, 1, () => {
      p("M-3 -.5L1 -2.3L3.2 -.4L4.3 5L2.6 14H-3.1L-4.5 6Z", front ? rock : red);
      f("M-2.8 .6L.2 2L-.6 6L2 11L-2.9 12L-4 6Z", front ? dark : rock);
      f("M-3 11L-.8 10L2 11L3 8L2.4 14L-3.1 14Z", lemon);
      magma("M-3.5 4L-.2 5L3.6 4M-.2 5L1.4 10L-2.9 12", 0.95);
    });
    const cast = front || m.special || m.combo >= 2;
    let turn = Math.atan2(ex - X, Y - ey);
    if (cast && (m.combo || m.special)) {
      const aim = m.special
        ? -side * (1.7 + 0.64 * spread)
        : -pi / 2 + (front ? -0.16 : 0.17);
      turn += Math.atan2(sin(aim - turn), cos(aim - turn)) * m.strike;
    }
    at(X, Y, turn);
    firePalm(cast && m.strike > 0.45, m);
    if (cast && (m.combo || m.special)) {
      const power = m.special
        ? 1.19 * nova
        : (0.79 * m.wind + 0.67 * m.strike) * (m.combo === 3 ? 1.45 : 0.86);
      kindle(m, power);
    }
    pop();
    at(sx, sy, 0.26 * side);
    p("M-4 3L-5 -.8L-2.7 -4.5L1 -5L4 -3L5 2L1 4Z", front ? rock : red, ink, 1);
    f("M-3 -3L1 -4.3L3.6 -2.2L.2 -3L-4 0Z", orange);
    magma("M-4.4 1L0 2.8L4.2 .6", 0.8);
    pop();
  }
  function fireHead(m) {
    at(
      2,
      -24,
      -m.lean * 0.7 +
        0.04 * m.breathe +
        0.21 * m.gaze -
        0.37 * m.hurt +
        0.21 * m.landing,
    );
    const t = m.t,
      wave = Math.sin(12 * t),
      curl = Math.sin(19 * t + 0.9);
    // The three tongues curl at different rates around a fixed face.
    at(
      0,
      -5,
      0.075 * wave - 0.38 * m.run - 0.2 * m.strike + 0.18 * m.nova,
      1,
      0.79 +
        0.054 * curl +
        0.27 * m.strike +
        0.4 * m.nova +
        0.18 * m.heavy -
        0.22 * m.hurt -
        (m.weak ? 0.18 : 0),
    );
    // Glowing embers drift behind the leading flame.
    const ember = (m.t * 2.8) % 1;
    at(-9 - 2.5 * ember, -9 - 9 * ember, 0.12 - 0.5 * wave);
    c.globalAlpha *= Math.sin(pi * ember);
    f("M0 2Q-2 .6 .7 -2.9Q2 .4 0 2", orange);
    e(0, 0.6, 0.66, 0.86, lemon);
    pop();
    const plume = new Path2D();
    plume.moveTo(-4.5, 4);
    plume.bezierCurveTo(-14, -5, -6 + wave, -7, -9 + wave, -14 - curl);
    plume.quadraticCurveTo(-6, -13, -5, -10);
    plume.bezierCurveTo(-6, -16, 1 + 3 * wave, -16, -1 + 3 * wave, -21 - curl);
    plume.quadraticCurveTo(6 + 2 * wave, -17, 4, -12);
    plume.quadraticCurveTo(8 + curl, -13, 7 + curl, -16 - wave);
    plume.bezierCurveTo(11 + curl, -10, 7, -9, 9, -6);
    plume.quadraticCurveTo(10, 0, 4, 5);
    plume.closePath();
    p(plume, orange, "#712126", 1);
    f(
      "M-5 2Q-10 -3 -7 -9L-4 -7Q-4 -13 1 -17Q4 -15 1 -9L6 -12Q7 -6 5 -5L8 -6Q9 0 4 4Z",
      lemon,
    );
    at(0.2, -4, 0.21 * curl, 1, 1 + 0.13 * wave);
    f("M-5 2Q-6 -1 -4 -4L-3 -1L1 -10L1 -3L5 -5L4 1Z", spark);
    pop();
    pop();
    p(
      "M-5 1L-7 -3L-6 -9Q-5 -13 1 -12L6 -10L7 -5L6 .4L3 3L-.3 3Z",
      lemon,
      orange,
      0.73,
    );
    f("M-5 -3Q-6 -7 -3 -10L0 -12L6 -9L6 0L2 2L-2 1Z", spark);
    p(
      "M-4 -8L-2 -11L1 -9L4 -10L6 -9L6 -4L4 -1L3 -3H1L0 -1L-3 -3Z",
      red,
      dark,
      0.64,
    );
    f("M-4 -8L-2 -10L-2 -5L0 -2L-3 -3ZM2 -7L4 -9L4 -4L3 -3L1 -3Z", rock);
    const lid =
      (1 - 0.92 * m.squint) *
      (m.focus ? 0.67 + 0.35 * m.strike : m.weak ? 0.69 : 1);
    at(0, -5.7 + 0.56 * m.gaze, 0, 1, lid);
    c.translate(0, 5.7);
    p(
      "M-3 -7.8L1 -6L1.5 -4.2L-1 -4.5ZM3 -6L5.9 -7.5L5.2 -5L3.1 -4.4Z",
      white,
      lemon,
      0.72,
    );
    pop();
    if (lid < 0.29)
      l("M-2.49 -6.41L1.19 -5.21L-.78 -4.94M3.12 -5.26L5.29 -6.39", dark, 0.88);
    if (m.hurt > 0.25 || m.strike > 0.26) {
      p(
        "M-.72 .02L.92 -1.85L4.26 -1.62L4.72 .32L3.8 1.52L.97 1.24Z",
        rock,
        dark,
        0.77,
      );
      f(
        m.hit
          ? "M.1 .05L1 -1.22L3.78 -1.09L4 .19Z"
          : "M.38 .03L.76 .83L3.57 .94L4 .03L2.63 .38L1.29 -.56Z",
        lemon,
      );
    } else {
      p(
        "M-.25 -.97L.7 -1.9L3 -1.94L4.72 -.69L3.42 1.2L1.14 1.26Z",
        rock,
        dark,
        0.55,
      );
      l(
        m.focus || m.weak || m.landing > 0.2
          ? "M.54 -.05L1.56 -.77L3.68 -.43"
          : "M.45 -.86L1.67 .14L3.19 .01L3.99 -.54",
        lemon,
        0.51,
      );
    }
    pop();
  }
  function fire(m) {
    fireLeg(1, m);
    fireLeg(-1, m);
    at(0, m.hip, m.lean);
    fireArm(1, m);
    p(
      "M-8 2L-6 -7L-11 -15L-10 -20L-4 -23L4 -24L11 -20L11 -14L6 -7L6 1L2 4L-3 4Z",
      red,
      ink,
      1.35,
    );
    f("M-8 -19L-4 -17L-2 -12L-3 -8L2 -3L6 -5L6 1L1 4L-6 1L-5 -6Z", rock);
    f("M-6 -20L1 -22L4 -21L0 -20L-3 -18L-7 -18Z", orange);
    magma(
      "M-8.5 -19L-3 -18L1 -13L9 -13M1 -13L-.8 -9L-5.5 -8M-.8 -9L3 -5L6 -5M3 -5L1 -.3L-5 1M1 -.3L5 2",
      0.98,
    );
    p("M-4 -23L-2 -28L5 -27L7 -23L3 -20Z", lemon, ink, 0.8);
    fireHead(m);
    badge(4.7, -16.6, 3.38, -0.08);
    fireArm(-1, m);
    pop();
  }
  // Cannonbolt
  function shield(x, y, a, rx, ry) {
    at(x, y, a, rx / 10, ry / 10);
    e(0, 0, 11.6, 11.6, ink, ink, 1.25);
    e(0, -0.5, 10, 9.8, yellow);
    f("M-9 -4Q-6 5 4 4Q8 4 10 1Q7 11 -4 8.5Q-10 5 -9 -4Z", ochre);
    f("M-9 -1Q-8 -9 1 -9.5L-3 -8L-4 -6L-6 -6Z", lemon);
    l("M-7 -5.7Q-5.3 -8 -2 -8.6", spark, 1.05);
    l("M4 6L6 5", orange, 0.65);
    pop();
  }
  function nail(x, y, theta, size) {
    at(x, y, theta, size, size);
    p("M-2.4 -.2Q-.2 -2.4 2.1 -.5Q3 2 1.6 6.8Q-3 3 -2.4 -.2Z", gray, ink, 0.83);
    f("M-.9 0L1.7 -.4L1.7 6L-.4 2Z", navy);
    l("M-1.7 0L-.5 -.5", white, 0.5);
    pop();
  }
  function shellLeg(side, m) {
    const near = side === -1,
      x = side * 8,
      y = m.hip;
    let X = side * 12,
      Y = -3,
      roll = 0;
    if (m.run) {
      const phase = m.phase + (near ? pi : 0);
      const lift = Math.max(0, -sin(phase));
      X = mix(X, side * 6 + cos(phase) * 13 - 5 * lift, m.run);
      Y -= 6 * lift * m.run;
      roll = 0.39 * lift * m.run;
    }
    if (m.air) {
      X = side * (12 + 4 * m.fall) - 2 + m.apex * 2;
      Y -= (near ? 3 : 6) + 3 * m.apex - 2 * m.fall;
      roll = 0.21 * side;
    }
    if (m.hit) X += side * 3;
    X *= 1 - m.fold * 0.53;
    const [kx, ky] = hinge(x, y, X, Y, 8.5, 8.8, 1);
    segment(x, y, kx, ky, 1, () => {
      p("M-6 -5L6 -6Q8 4 6 10L5 15L-5 16L-7 8Z", ink);
      f("M-6 -3L-2 -4L1 3L2 11L-3 12L-6 8Z", navy);
    });
    segment(kx, ky, X, Y, 1, () => {
      p("M-5 -3L4 -4L6 6L5 15H-6Z", ink);
      f("M-5 -2L-2 1L-3 10L-5 12Z", navy);
    });
    at(X, Y, roll);
    p("M-5 -4L3 -4L7 -2L8 2L5 2.8H-6Z", ink);
    f("M-4 -3L4 -2L7 .6L0 -.5L-4 1Z", navy);
    for (let k = 0; k < 3; k++) nail(-1.2 + k * 3.5, 0.4, -0.64, 0.46);
    pop();
    shield(kx - 3, ky - 3, -0.44, 3.8, 6.3);
  }
  function paw() {
    p("M-6 -4L4 -5L6 -1L7 4L4 6L-4 6L-7 3Z", white, ink, 1);
    f("M-6 -3Q-2 3 6 2L5 5L-4 6L-6 3Z", shade);
    nail(-4, 4, 0.5, 1.03);
    nail(0.4, 5, 0.26, 1.08);
    nail(4.7, 3.6, 0.11, 0.9);
    nail(6, -0.5, -0.75, 0.96);
    l("M-5 2L-5 .7M0 3L0 2M4 2L4 1M5 0L3.5 -.8", shadow, 0.74);
  }
  function shellArm(side, m) {
    const far = side === 1,
      sx = side * 17,
      sy = -36;
    let X = side * 28 + (far ? 2 : 1),
      Y = far ? -6 : -4;
    if (m.run) {
      X = mix(X, side * 25, m.run) - side * 13 * m.wave;
      Y = mix(Y, -10, m.run) + 6 * side * m.wave;
    }
    if (m.air) {
      X = side * (mix(30, 35, m.fall) + 4 * m.apex);
      Y = mix(-25 + side * 1.5, far ? -17 : -9, m.fall);
    }
    if (m.hit) {
      X = side * 33 - 4;
      Y = -19;
    }
    Y += m.breathe * (far ? -0.6 : 1);
    // Open both arm plates before the charged spin. The body folds around
    // the shoulder joints as the feet draw in and the eyes shut.
    if (m.special || m.combo) {
      X = mix(X, side * (m.special ? 45 : m.combo === 2 ? 25 : 36), m.wind);
      Y = mix(Y, m.special ? -37 : m.combo === 2 ? -11 : -19, m.wind);
    }
    X = mix(X, side * 13, m.fold);
    Y = mix(Y, -19, m.fold);
    const [ex, ey] = hinge(sx, sy, X, Y, 16, 17, side);
    segment(sx, sy, ex, ey, 1, () => {
      p(
        "M-7 1Q-2 -7 7 -2Q10 5 6 12L5 16H-5L-8 7Z",
        far ? shade : white,
        ink,
        1.15,
      );
      f("M-7 2Q-4 8 5 9L4 15L-4 15L-7 9Z", far ? shadow : shade);
    });
    segment(ex, ey, X, Y, 1, () => {
      p(
        "M-6 -2Q-2 -4 6 -.5L8 9L6 15L-6 15L-8 5Z",
        far ? shade : white,
        ink,
        1.1,
      );
      f("M-7 1L-2 4L4 13L-6 14L-7 8Z", far ? shadow : shade);
      shield(-2.4, 5, -0.3, 6.1, 8.3);
    });
    at(X, Y, Math.atan2(ex - X, Y - ey) * 0.74, far ? -1 : 1, 1);
    paw();
    pop();
    shield(far ? sx : sx - 1.3, sy, -side * 0.65, 9.3, 11.4);
  }
  function shell(m) {
    shellLeg(1, m);
    shellLeg(-1, m);
    at(0, m.hip, m.lean, 1 + 0.11 * m.fold, 1 - 0.32 * m.fold);
    shellArm(1, m);
    p(
      "M-17 -41Q-11 -51 1 -49Q17 -50 22 -42L24 -32Q26 -18 18 -11L12 2Q-2 6 -13 2L-22 -14L-24 -26Z",
      ink,
      ink,
      1.6,
    );
    f("M-22 -24L-17 -32L-7 -28L-2 -19L-10 -7L-5 -2L-8 1L-16 -4Z", navy);
    f(
      "M-15 -37L-11 -43L0 -46L19 -41L22 -33L24 -23Q24 -15 16 -11L11 -5L8 -.5L4 -1L1 -5L-12 -12L-21 -27Z",
      white,
    );
    f(
      "M-17 -38Q-4 -28 4 -24L9 -22L13 -17L18 -13L13 -8L9 -1L5 -1L1 -5L-12 -12L-19 -25Z",
      shade,
    );
    f("M-12 -29Q-2 -22 4 -22L8 -16L4 -7L-8 -14Z", white);
    f(
      "M-18 -40Q-9 -48 1 -49Q17 -48 23 -42L24 -34L17 -38L10 -36L10 -22L5 -22L4 -36L-4 -38L-11 -30L-16 -31Z",
      ink,
    );
    f(
      "M-12 -42L-5 -46L.5 -46L7 -45L15 -46L20 -42L12 -43L7 -42L1 -43Z",
      "#49516c",
    );
    f("M4 -15H10L11 1L7 3L3 1Z", ink);
    l("M2 -37L7 -38L11 -37", gray, 0.82);
    // Bright narrow eyes set into the two cheek ridges.
    p("M-10 -36L-6 -36L-2 -33L-1 -29L-6 -30L-11 -34Z", ink, ink, 0.8);
    p("M15 -31L16 -35L21 -37L20 -32L18 -30Z", ink, ink, 0.75);
    const lid =
      (1 - 0.87 * Math.max(m.squint, m.fold)) *
      (m.focus ? 0.62 : m.weak ? 0.68 : 1);
    at(0, -32 + 0.75 * m.gaze, 0, 1, lid);
    c.translate(0, 32);
    f("M-8 -34L-3 -32L-2 -30L-6 -31ZM16 -31L17 -34L20 -35L18 -32Z", yellow);
    l("M-6 -33L-4 -32M17 -33L18 -34", spark, 0.77);
    pop();
    l("M-5 -30L-3 -29.6M15 -30L17 -29", shadow, 0.88);
    if (m.hit) {
      p("M-1 -19L3 -21H11L15 -17L11 -14H4Z", "#731636");
      f("M2 -20L6 -20L4 -17ZM8 -20L12 -20L11 -17Z", white);
    } else if (m.attack || m.landing > 0.3 || m.weak) {
      p("M-3 -16L0 -19L8 -21L14 -20L17 -16L11 -15L5 -16Z", white, ink, 1.69);
      l("M0 -17L7 -18.33L14 -18.46", shadow, 0.91);
    } else if (!m.focus) {
      l("M-3 -19Q4 -14 16 -18", ink, 2.2);
      l("M-4 -18L-2 -20", ink, 1.53);
    } else {
      p(
        "M-5 -16Q-.5 -21 3 -20L9 -19.5L14 -20L19 -16L13 -17L4 -17.6Z",
        ink,
        ink,
        0.69,
      );
      l("M-3 -17L-.5 -18.6", gray, 0.7);
    }
    badge(6, -43.4, 3.65, 0.06);
    shellArm(-1, m);
    pop();
  }
  function rolling(m, seal = 1) {
    const k = m.q,
      t = sin(pi * k);
    const hop = m.combo === 2,
      ram = m.combo === 3,
      burst = m.special;
    const load = burst ? Math.max(0, 1 - smooth((k - 0.36) / 0.09)) : 0;
    const drive = smooth((k - 0.16) / 0.15) * smooth((0.95 - k) / 0.2);
    const squash =
      load * 0.14 + (ram ? 0.11 * drive : hop ? -0.074 * drive : 0);
    const spin = k * (burst ? 6.8 : ram ? 4.6 : hop ? 4.9 : 3.55);
    const rise = ram || burst ? 1 : hop ? 0 : 5;
    at(
      0,
      -26.8 - rise * t + 26 * squash,
      0,
      1 + 0.024 * cos(k * pi * 6) + squash,
      1 - squash,
    );
    if (burst || ram || hop) {
      c.save();
      c.globalAlpha *= smooth((seal - 0.79) / 0.21);
      // A flash runs along the shell without protruding through the floor.
      c.beginPath();
      c.rect(-48, -48, 96, m.air ? 96 : 75);
      c.clip();
      at(0, 0, spin * pi);
      for (let i = 0; i < (burst ? 5 : hop ? 3 : 2); i++) {
        c.rotate(pi * (burst ? 0.4 : hop ? 2 / 3 : 1));
        const r = 28.2 + (burst ? 2.4 : 1) * sin(pi * k * 7);
        const streak = new Path2D();
        streak.arc(0, 0, r, -0.72, 0.34);
        l(streak, burst ? "#fff3b8" : ram ? orange : "#c6faff", 1.8);
        if (burst) {
          f("M30 -8 L38 -16 L33 -6 L40 -9 L30 6 L35 -4 L30 -1Z", lemon);
        }
      }
      pop();
      c.restore();
    }
    e(0, 0, 26.6, 26.6, ink, ink, 1.3);
    e(0, 0, 25.3, 25.3, yellow);
    at(0, 0, spin * pi);
    for (let i = 0; i < 5; i++) {
      at(0, 0, i * pi * 0.4);
      f("M-2 -25Q7 -14 1 -5L3 -4Q10 -13 2 -25Z", ochre);
      f("M-3 -25Q5 -15 .4 -5L2 -4Q9 -14 .2 -25Z", ink);
      f("M5 -23Q14 -22 19 -15L16 -16Q10 -18 5 -23Z", lemon);
      f("M4 -6L9 -12L6 -6ZM8 -19L13 -13L10 -14Z", "#f9a405");
      l("M8 -21L11 -20", spark, 0.74);
      pop();
    }
    pop();
    e(0, 0, 7.25, 7.25, ink);
    e(-0.45, -0.65, 5.65, 5.65, yellow);
    f("M-5 1Q1 5 5 0Q3 5 0 5Q-4 5 -5 1", ochre);
    l("M-4 -2Q-3 -4 .5 -4.7", spark, 0.86);
    f("M-25 3Q1 22 25 3Q21 22 2 26Q-23 25 -25 3Z", "#81262e44");
    l("M-20 -13Q-15 -21 -6 -23", "#fcfff9d5", 1.7);
    if (burst || ram || hop) {
      at(0, 0, -spin * pi * 0.6);
      e(0, 0, 6, 6, burst ? spark : ram ? orange : lemon);
      if (burst) badge(0, 0, 6.7);
      else if (hop) l("M-4 1L0 -3L4 1M-3 4L0 1L3 4", ink, 1.45);
      else p("M-6 -2H-2L-3 -6L5 0L-3 6L-2 2H-6Z", lemon, ink, 0.65);
      pop();
    }
    pop();
  }
  // Close the two armor plates over the retreating limbs, then reverse
  // the same joint action on release instead of cutting between silhouettes.
  function seal(m) {
    const closed = smooth((m.fold - 0.24) / 0.71);
    if (closed === 0) return shell(m);
    if (closed === 1) return rolling(m);
    const gap = 27 * (1 - closed);
    e(0, -26.3, 23 * closed, 22 * closed, ink);
    c.save();
    c.translate(0, -9 * closed);
    c.scale(1 - 0.36 * closed, 1 - 0.31 * closed);
    shell(m);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(-62, -80, 62 - gap, 90);
    c.rect(gap, -80, 62 - gap, 90);
    c.clip();
    rolling(m, closed);
    c.restore();
    // The leading edges stay attached to the outside of the torso.
    const ry = 20 * sin(pi * closed);
    if (ry > 3.4) {
      shield(-gap, -31, 0, 4.5 * sin(pi * closed), ry);
      shield(gap, -31, 0, 4.5 * sin(pi * closed), ry);
    }
  }
  return function paintSetD(ctx, id, t, state, progress = 0, motion) {
    if (id !== 3 && id !== 4) return;
    c = ctx;
    c.save();
    c.lineJoin = c.lineCap = "round";
    const fireman = id === 4,
      gait = state === "hurt" ? state : (motion?.state ?? state),
      run = gait === "move" ? smooth(motion?.speed ?? 1) : 0,
      attack = state === "attack",
      air = gait === "jump" || gait === "fall",
      fall =
        motion && air
          ? (gait === "fall" ? 0.4 : 0) +
            (gait === "fall" ? 0.6 : 0.4) * smooth(motion.airQ ?? 0)
          : +(gait === "fall");
    const hit = state === "hurt",
      q = Math.max(0, Math.min(1, progress));
    const breathe = sin(4.2 * t + id) * 0.7,
      phase = motion?.phase ?? t * (fireman ? 13.5 : 11.45);
    const special = attack && !!motion?.special,
      combo = attack && !special ? motion?.combo || 0 : 0,
      nova =
        special && fireman
          ? smooth((q - 0.19) / 0.21) * smooth((1 - q) / 0.31)
          : 0;
    const strike = special
      ? nova
      : attack && fireman
        ? smooth((q - 0.09) / 0.2) * (1 - smooth((q - 0.56) / 0.44))
        : 0;
    const wind = attack
      ? sin(pi * Math.min(1, q / (special ? 0.37 : 0.24)))
      : 0;
    const split = combo === 2 ? strike : 0,
      heavy = combo === 3 ? strike : 0;
    const curl = special
      ? 0.34
      : combo === 3
        ? 0.27
        : combo === 2
          ? 0.21
          : combo
            ? 0.173
            : 0.126;
    const fold =
      attack && !fireman ? smooth(q / curl) * smooth((1 - q) / 0.126) : 0;
    const hurt = hit ? sin(pi * q) : 0;
    const landing = motion?.landing ?? 0,
      apex = motion?.apex ?? 0;
    const hip =
      landing * (fireman ? 5 : 3.6) -
      apex * 1.65 +
      (fireman ? -27 : -16.5) +
      mix(breathe, cos(phase * 2) * 1.58, run) +
      wind * 2 +
      hurt * 2 +
      strike * 1.5 +
      heavy * 3 -
      split * 1.7 -
      nova * 3.7 +
      (special ? 2.3 * wind : 0);
    const lean =
      landing * 0.135 -
      apex * 0.12 +
      (fireman ? 0.09 : 0.035) +
      run * (fireman ? 0.32 * (1 - 0.84 * strike) : 0.14) +
      strike * 0.2 +
      0.13 * heavy -
      0.19 * split -
      0.34 * nova +
      (air ? 0.17 : 0) -
      wind * 0.24 -
      hurt * 0.36;
    const m = {
      id,
      combo,
      special,
      split,
      heavy,
      nova,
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
      run,
      attack,
      fall,
      air,
      hit,
      q,
      breathe,
      phase,
      wave: cos(phase) * run,
      strike,
      wind,
      fold,
      hurt,
      lean,
      hip,
    };
    if (fireman) fire(m);
    else if (combo || special) seal(m);
    else if (fold > 0.6) rolling(m);
    else shell(m);
    pop();
    c = null;
  };
})();
