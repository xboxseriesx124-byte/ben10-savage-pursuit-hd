// Mega-Hamster • side-view rig, its local origin on the floor.
// The body is a sprung pivot. The four paws track independent contacts.
window.paintHamster = (() => {
  "use strict";
  const ink = "#201322",
    clay = "#623037",
    plum = "#442337",
    umber = "#873c29",
    tan = "#bf632b",
    amber = "#e9953e",
    honey = "#ffc66a",
    cream = "#ffe4ac",
    bone = "#fff7d4",
    pink = "#ec9b82",
    rust = "#a05351",
    white = "#fff",
    slate = "#665368",
    coal = "#372d41",
    steel = "#b4a7b8",
    red = "#fa2c28",
    acid = "#bcff34";
  const PI = Math.PI,
    TAU = 2 * PI,
    { cos, sin, hypot, atan2 } = Math;
  const pathCache = new Map();
  let c;
  function path(d) {
    if (typeof d !== "string") return d;
    if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
    return pathCache.get(d);
  }
  function p(d, color, stroke = ink, w = 2.1) {
    const a = path(d);
    if (color) {
      c.fillStyle = color;
      c.fill(a);
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke(a);
    }
  }
  const f = (d, color) => p(d, color, null);
  const l = (d, col = ink, w = 1.18) => p(d, null, col, w);
  function e(x, y, rx, ry, col, b = null, w = 1.3) {
    const a = new Path2D();
    a.ellipse(x, y, rx, ry, 0, 0, TAU);
    p(a, col, b, w);
  }
  function at(x, y, r = 0, a = 1, b = 1) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (a !== 1 || b !== 1) c.scale(a, b);
  }
  function pop() {
    c.restore();
  }
  function glow(x, y, r, rgb, power) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + rgb + "," + power + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    e(x, y, r, r, g);
  }
  function span(x, y, X, Y, w, h) {
    at(x, y, atan2(x - X, Y - y), w, hypot(X - x, Y - y) / h);
  }
  function hinge(x, y, X, Y, a, b, sign) {
    const dx = X - x,
      dy = Y - y,
      d = hypot(dx, dy) || 0.001;
    const h = Math.max(
      0.18 * d,
      Math.min(0.83 * d, (a * a - b * b + d * d) / (2 * d)),
    );
    const k = sign * Math.sqrt(Math.max(0, a * a - h * h));
    return [x + (dx * h + dy * k) / d, y + (dy * h - dx * k) / d];
  }
  function smooth(a, b, v) {
    const z = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return z * z * (3 - 2 * z);
  }
  const mix = (a, b, t) => a + (b - a) * t;
  function pulse(a, b, c, d, t) {
    return smooth(a, b, t) * smooth(d, c, t);
  }
  function fang(x, y, size, angle, far) {
    at(x, y, angle, size, size);
    p("M-4 1Q-5 -13 3 -23Q1 -12 5 .7L2 4Z", far ? cream : bone, ink, 1.65);
    f("M-3 1Q-2 -12 1 -17Q-1 -5 4 0L1 3Z", far ? "#b28261" : "#dbb47e");
    l("M-2 -7Q-1 -14 1 -17", white, 1.45);
    l("M-2 -2L.5 -3M-1 0L1 -.4", rust, 0.73);
    pop();
  }
  function eye(x, y, r, m) {
    const dead = m.down > 0.83;
    if (dead) {
      l("M-23 0Q-18 4 -13 -2", ink, 2.5);
      l("M-21 3L-19 4", clay, 1);
      return;
    }
    const main = r > 4,
      focus = m.focus;
    const blink = (1 - focus) * pulse(0.08, 0.14, 0.17, 0.24, m.t % 3.46);
    const open = Math.max(
      0.08,
      1 - 0.94 * Math.max(blink, m.hurt) - 0.24 * focus,
    );
    at(x, y, -focus * 0.29, r / 6, (r / 6) * open);
    e(0, 0, 7.5, 7.3, plum, ink, 1.5);
    e(-0.5, -0.7, 5.8, 5.6, "#c9132b");
    e(-1, 0, 4.6, 4.4, red);
    glow(-1, 0, 10 + m.rage * 4, "255,53,19", 0.64 + 0.15 * m.flash);
    e(-2, 0.2, 2.8, 3, "#ffbd61");
    if (main) {
      e(-2.3, 0.3, 1.9 - 0.85 * focus, 2.85, plum);
      p("M-7 -4Q-1 -2 6 -6L8 -9L-2 -8Z", clay, ink, 1.3);
    }
    e(-2.5, -1.5, 1.8, 1.6, white);
    e(1.5, 1.8, 0.77, 0.72, cream);
    pop();
  }
  function jaw(m) {
    at(-8, 8, -0.07 - 0.54 * m.bite);
    p(
      "M-36 9Q-25 11 -15 2Q-6 -8 3 -5L2 7L-4 13L-2 16L-12 15L-10 19L-21 17L-19 20L-33 18L-40 13Z",
      honey,
    );
    f("M-38 12Q-13 16 0 0L-4 10L-12 13L-16 12L-21 15L-32 16Z", tan);
    p("M-41 11L-30 5L-12 1L-14 8L-25 13L-39 15Z", ink, ink, 1.4);
    f("M-34 10L-16 4L-18 8L-33 12Z", "#e55462");
    p("M-34 11L-34 5L-29 8L-27 4L-24 6L-22 4L-22 10L-26 12Z", bone, ink, 1.25);
    fang(-40, 10, 0.83, -0.42, true);
    fang(-23, 11, 0.95, 0.077, false);
    f("M-40 14L-33 16L-23 17L-30 18Z", cream);
    pop();
  }
  function head(m) {
    // The top jaw and the two lower tusks turn around different pivots.
    at(
      -31 - 6 * m.roar + 5 * m.recoil,
      -3 - 5 * m.roar + 12 * m.down,
      m.pitch + 0.03 * m.breath * (1 - m.down),
    );
    p("M-19 -11L-22 -24L-19 -21L-16 -28L-10 -11Z", honey);
    f("M-18 -22L-14 -13L-17 -12Z", rust);
    p("M-42 9Q-29 4 -10 -3L0 12Q-9 24 -23 22L-35 20Z", plum);
    if (m.bite > 0.05) {
      const angle = -0.07 - 0.54 * m.bite,
        inside = new Path2D();
      inside.moveTo(-43, 10);
      inside.lineTo(-8, 3);
      inside.lineTo(-8, 15);
      inside.lineTo(
        -8 - 31 * cos(angle) - 9 * sin(angle),
        8 - 31 * sin(angle) + 9 * cos(angle),
      );
      inside.closePath();
      p(inside, ink, ink, 1.1);
      at(-12, 12, angle);
      e(-9, 3, 8, 3, clay);
      pop();
    }
    if (m.spit > 0.01) {
      glow(-43, 16, 30, "167,255,15", m.spit * 0.92);
      e(-39, 14, 6 + 2 * m.flash, 4 + m.flash, acid, ink, 1.5);
      e(-41, 13, 3.3, 1.6, white);
    }
    p("M-45 10L-41 18L-38 14L-34 18L-28 9Z", bone, ink, 1.35);
    p(
      "M-47 10Q-48 5 -42 1L-29 -8L-19 -15L-8 -14L-1 -20L6 -17L10 -5L16 -2L11 0L15 6L8 6L8 13L4 11Q-2 19 -16 17L-14 14L-29 13L-41 10Z",
      amber,
    );
    f("M-46 9L-39 1L-28 -5L-17 -13L-6 -11L-16 -7L-27 -3L-33 5L-38 8Z", honey);
    f(
      "M-31 12L-28 4L-21 -4L-10 -8L0 -17L4 -6L-1 -1L7 1L5 5L12 6L6 9L3 7L-3 14L-13 16L-17 12Z",
      umber,
    );
    f(
      "M-27 12L-21 11L-13 8L-3 2L1 5L6 4L3 9L5 10L-7 17L-6 14L-15 19L-15 15L-23 17Z",
      cream,
    );
    f(
      "M-22 16L-15 15L-12 17L-1 10L-2 14L6 9L1 17L-6 20L-11 19L-15 22L-25 18Z",
      "#e5a862",
    );
    p("M-47 7L-43 5L-38 7L-39 11L-44 13L-48 10Z", clay, ink, 1.42);
    f("M-47 7L-43 6L-40 7L-44 8Z", pink);
    e(-44, 9.8, 1.2, 1.1, ink);
    l("M-32 5L-29 2L-29 -.5L-24 -4M-39 11L-32 13L-27 17", umber, 1.2);
    // Torn ears, red satellite eyes and the hard brow over the main lens.
    at(-5, -8, 0.055 * m.breath * (1 - m.down) + 0.22 * m.roar);
    p("M-8 1L0 -8L14 -17L17 -10L16 -5L12 -7L9 -4L13 -1L7 -1L4 6L-1 6Z", cream);
    f("M-4 1L2 -6L12 -13L7 -6L8 -1L4 -2L1 4Z", rust);
    f("M2 -3L9 -10L6 -4L3 -1Z", pink);
    l("M-2 4L1 3L2 1", umber, 0.92);
    pop();
    eye(-18, -2, 6.1, m);
    if (m.down < 0.83) {
      eye(-27, -4, 1.87, m);
      eye(-29.2, 1.6, 2.24, m);
      eye(-23, 6.4, 1.94, m);
    }
    p("M-29 -8L-21 -9L-7 -16L-12 -8L-22 -6Z", tan, ink, 1.5);
    l("M-26 -8L-20 -8L-11 -13", cream, 1.15);
    l("M-36 9L-51 3M-35 11L-52 9M-35 12L-48 15", plum, 0.82);
    if (m.rage > 1) {
      f("M-10 3L-6 -2L-5 1L-1 0L-4 5L-5 3Z", "#ff5e19");
      l("M-8 2L-6 1L-4 2", lemon, 0.82);
    }
    jaw(m);
    if (m.spit > 0.18) {
      at(-46, 17, 0, 1, 1);
      c.globalAlpha *= m.spit;
      glow(-2, 0, 16, "204,255,15", 0.73);
      f("M0 -1L-6 -4L-12 -2L-8 1L-5 3L-4 7L-1 4Z", acid);
      e(-4, -1.5, 2, 1.2, white);
      e(-8.5 - 2 * m.flash, 2.2, 1.35, 1.4, acid);
      e(-5, 5 + m.flash * 3, 1, 2.4, acid);
      pop();
    }
    pop();
  }
  const lemon = "#ffdf65";
  function claw(x, y, a, s) {
    at(x, y, a, s, s);
    p("M3 -2Q-3 -6 -8 3Q-3 .3 2 2Z", slate, ink, 1.36);
    f("M-7 2L-1 -1L2 1L-2 1Z", coal);
    l("M-5 -.4L-2 -2L.5 -2", steel, 1);
    pop();
  }
  function foot(x, y, a, back, far) {
    at(x, y, a, far ? 0.86 : 1, far ? 0.9 : 1);
    p(
      "M6 -4L3 1L-2 2L-3 1L-9 2L-14 0L-13 -5L-8 -7L-3 -5L1 -8Z",
      far ? rust : pink,
    );
    f("M-13 -1L-9 -4L2 -2L5 -4L1 .8L-3 0L-7 1Z", far ? clay : rust);
    l("M-10 -5L-6 -5L-4 -4M-2 -6L1 -7", cream, 1.05);
    claw(-12, -3, 0.3, 0.84);
    claw(-10, -0.6, 0.04, 0.99);
    claw(-4, 0.4, -0.32, 0.97);
    if (!back) claw(1, -1, -0.65, 0.64);
    pop();
  }
  function shin(x, y, X, Y, far) {
    span(x, y, X, Y, far ? 0.87 : 1, 25);
    p(
      "M-4 -1Q0 -5 4 -2L3 6L4.3 10L2.8 23L1 28L-3 25L-3 15L-5 11L-4 8Z",
      far ? rust : pink,
    );
    f("M-3 0L0 1L-1 11L1 16L0 25L-2.5 24L-2.4 11L-4 9Z", far ? clay : rust);
    f("M1 3L2 5L3.2 10L1 19L1.4 14L.1 10Z", far ? pink : cream);
    l("M-3 11L-.8 13M-1 15L-2 14", umber, 0.88);
    pop();
  }
  function vent(x, y, angle, s, m) {
    at(x, y, angle, s, s);
    p("M-7 0L-4 -2H6L3 2H-5Z", ink, ink, 1.2);
    if (m.rage > 0 || m.energy > 0.16) {
      f("M-5 1L-3 -1.4L4 -1.4L1 1Z", m.rage === 2 ? "#ff4928" : "#ff9236");
      l("M-2 -.5L2 -.5", lemon, 0.9);
    } else l("M-4 .5H2", "#9f5540", 1);
    pop();
  }
  function upper(x, y, X, Y, far, back, m) {
    span(x, y, X, Y, far ? 0.79 : back ? 1.05 : 1, 32);
    p(
      "M-13 6Q-13 -5 -3 -9Q9 -12 14 2L15 13L12 23L13 27L9 26L6 32L4 30L3 34L-3 30L-5 32Q-14 24 -13 6Z",
      far ? umber : tan,
    );
    f(
      "M-12 5Q-9 17 -5 17L-5 14L3 20L7 17L6 22L12 18L9 25L6 24L4 29L0 27L-3 30L-8 24Z",
      far ? clay : umber,
    );
    f(
      "M-9 15Q-7 23 -2 24L-2 21L5 26L2 31L-3 29L-5 30L-8 25Z",
      far ? plum : clay,
    );
    if (!far) {
      p("M-14 8Q-14 -5 -3 -9Q10 -11 14 3L13 10L5 17L-3 16L-5 18Z", amber);
      f("M-13 6L-8 10L-1 10L4 12L12 5L13 10L5 16L-2 15L-5 17Z", umber);
      f("M-12 5Q-11 -6 -2 -8Q5 -9 9 -4L4 -5L5 -3L-5 -3Z", honey);
      l("M-8 -3Q-4 -7 1 -6", cream, 1.6);
      l("M-10 7L-5 10L2 9L10 5", tan, 1.18);
      vent(2, 4, -0.29, 0.94, m);
      vent(0, -0.1, -0.29, 0.68, m);
      if (m.rage === 2) l("M-7 -6L-5 -2L-8 .5L-6 4", "#ffe493", 1.35);
      l("M-4 22L0 24L1 21M9 16L7 20", honey, 1);
    }
    pop();
  }
  function leg(back, far, m) {
    const cadence = m.gait + (far ? PI : 0) + (back ? 2.14 : 0);
    const lift = m.running ? Math.max(0, -sin(cadence)) : 0;
    // Contact travels backward under the body, with a faster lifted return.
    const stride = m.running ? -(back ? 20 : 22) * cos(cadence) : 0;
    const sx = back ? (far ? 23 : 32) : far ? -30 : -11,
      sy = back ? 1 : -4;
    const x = m.x + cos(m.tilt) * sx - sin(m.tilt) * sy;
    const y = m.y + sin(m.tilt) * sx + cos(m.tilt) * sy * m.squash;
    let X = (back ? (far ? 30 : 60) : far ? -61 : -20) + stride,
      Y = (far ? -11 : -5) - lift * 18;
    Y -= m.floating * (5 + 5 * sin(cadence));
    if (!back) {
      X -= m.roar * (far ? 1 : 19);
      Y -= (far ? 16 : 21) * m.roar;
    }
    X = mix(X, back ? (far ? 46 : 71) : far ? -58 : -43, m.down);
    Y = mix(Y, far ? -8 : -5, m.down);
    if (back) {
      const hX = X + 12 - lift * 4,
        hY = Y - 18 + 13 * m.down;
      const [kx, kBase] = hinge(x, y, hX, hY, 26, 21, -1);
      const ky = Math.min(-13, kBase);
      shin(kx, ky, hX, hY, far);
      shin(hX, hY, X, Y, far);
      upper(x, y, kx, ky, far, true, m);
    } else {
      const [ex, eBase] = hinge(x, y, X, Y, 33, 29, 1);
      const ey = Math.min(-10, eBase);
      shin(ex, ey, X, Y, far);
      upper(x, y, ex, ey, far, false, m);
    }
    foot(X, Y, -lift * 0.44 - 0.3 * m.roar * !back, back, far);
  }
  function body(m) {
    at(m.x, m.y, m.tilt, 1, m.squash);
    at(48, -4, 0.15 * m.breath * (1 - m.down) + 0.26 * m.roar);
    p("M-7 -5Q1 -22 18 -18L15 -13L20 -14L14 -9Q11 3 1 5Z", tan);
    f("M-4 -6Q4 -19 15 -17L7 -12L10 -13L2 -9Z", honey);
    pop();
    // Warm shoulder and rump panels straddle the original cream band.
    p(
      "M-43 -4Q-42 -30 -19 -40Q9 -55 31 -38Q51 -28 59 -4Q64 22 40 29Q16 40 -13 32L-32 28Q-47 20 -43 -4Z",
      tan,
      ink,
      2.7,
    );
    f(
      "M-41 5L-24 12L-16 17L-7 12L10 18L23 11L53 5L57 14Q47 32 16 33L-7 32L-30 27Z",
      umber,
    );
    f("M-34 19L-18 20L-3 26L10 25L23 20L40 23Q14 41 -19 29Z", clay);
    f(
      "M-39 -12Q-25 -44 3 -42L25 -38L46 -25L52 -14L44 -17L46 -11L29 -21L29 -15L8 -24L-14 -20L-21 -25Z",
      amber,
    );
    f("M25 -37Q45 -28 52 -14L42 -21L44 -18L36 -24L39 -22L26 -25Z", honey);
    p(
      "M-22 -38Q-1 -50 17 -43Q43 -25 35 -2L25 14L21 33Q8 38 -8 33Q9 14 5 -12Q3 -31 -22 -38Z",
      "#efaf62",
      ink,
      1.85,
    );
    f(
      "M-18 -38Q-1 -46 16 -42Q39 -27 34 -7L27 0L29 -7L25 -5L27 -15L20 -18L20 -13L6 -22Z",
      cream,
    );
    f("M-9 -40Q9 -44 16 -39L21 -33L15 -34L16 -32L6 -35Z", bone);
    f("M-6 33L0 22L11 23L25 13L20 32L8 35Z", "#c47b43");
    f("M-6 33L9 30L21 24L20 32L9 35Z", umber);
    l("M-40 -12Q-34 -31 -18 -35L-8 -31M30 -35L41 -26", honey, 2.15);
    // Layered dorsal scales grow into jagged spikes when enraged.
    if (m.rage > 0) {
      at(12, -39, 0.18, 1, m.rage === 2 ? 1 : 0.66);
      for (let j = 0; j < 3; j++) {
        at(j * 12, j * j * 1.5, j * 0.28, 1 - j * 0.11, 1 - j * 0.15);
        p("M-8 0Q-4 -8 7 -14L5 -8L6 1L3 4Z", umber, ink, 1.86);
        f("M-6 0L3 -10L.6 -4L3 -1Z", m.rage > 1 ? "#ff6743" : honey);
        l("M-3 -3L2 -9", cream, 0.9);
        pop();
      }
      pop();
    }
    p("M-40 -12Q-34 -31 -19 -37Q-2 -38 9 -22L10 -9L0 8L-24 16L-42 8Z", amber);
    f("M-39 -12L-31 -6L-18 -7L-4 -13L8 -22L9 -10L4 0L-7 7L-24 15L-40 6Z", tan);
    f("M-38 2L-20 -2L0 -12L9 -18L8 -9L-1 7L-25 15Z", umber);
    f(
      "M-33 -23Q-21 -40 -6 -32L-9 -31L-1 -26L-13 -27L-17 -25L-14 -27L-23 -26Z",
      honey,
    );
    l("M-31 -26L-23 -32L-15 -34", cream, 1.83);
    l("M-20 -16L-5 -20L1 -17M-14 -11L-7 -13L-3 -12", umber, 1.5);
    l("M30 6L33 2L36 3M39 -12L44 -7M42 -13L46 -10", umber, 1.35);
    if (m.rage > 0) {
      const color = m.rage === 2 ? "#ff5638" : orangeGlow;
      l(
        "M-14 -34L-9 -28L-11 -23L-3 -20L-4 -14M12 -42L17 -34L20 -35L24 -25",
        clay,
        3.1,
      );
      l(
        "M-14 -34L-9 -28L-11 -23L-3 -20L-4 -14M12 -42L17 -34L20 -35L24 -25",
        color,
        1.63,
      );
      if (m.rage === 2) {
        l("M-2 -9L6 -12L5 -19L12 -25M33 -25L39 -21L38 -17L46 -12", red, 2.4);
        l("M-2 -9L6 -12L5 -19L12 -25M33 -25L39 -21L38 -17L46 -12", lemon, 0.85);
        glow(2, -23, 33, "255,62,9", 0.18 + 0.13 * m.flash);
      }
    }
    pop();
  }
  const orangeGlow = "#ff9d2a";
  function small(m) {
    // A separate set of proportions and whiskers for the unmutated form.
    const k = m.running ? 1 : 0,
      w = m.gait * 1.29,
      base = -24 + 1.4 * m.breath + 2 * k * cos(w * 2);
    function limb(front, far) {
      const a = w + (far ? PI : 0) + (front ? 0 : 2.2),
        stretch = -cos(a) * k;
      const lift = 8 * k * Math.max(0, -sin(a));
      const x = front ? -14 : 15,
        y = base + 2,
        X = x + (far ? -8 : 2) + 12 * stretch,
        Y = (far ? -6 : -3) - lift;
      const [ex, ey] = hinge(x, y, X, Y, 13, 12, front ? 1 : -1);
      shin(ex, ey, X, Y, far);
      span(x, y, ex, ey, front ? 0.85 : 1.08, 15);
      p(
        "M-7 -2L-4 -5Q6 -9 8 4L7 12L6 11L4 16L-2 14L-4 15L-6 12Z",
        far ? umber : tan,
      );
      f("M-5 -1Q1 -6 4 -2L7 5L4 3L4 8L1 4L-4 7Z", amber);
      l("M-3 -2L0 -3L3 -1", cream, 1);
      pop();
      at(X, Y, 0, 0.48, 0.58);
      foot(0, 0, 0.08, !front, far);
      pop();
    }
    limb(false, true);
    limb(true, true);
    at(0, base, -m.breath * 0.03);
    e(31, -1, 6, 6, cream, ink, 1.75);
    p("M-30 -5Q-17 -25 9 -22Q29 -18 34 1Q32 16 19 17L2 15L-10 16L-27 13Z", tan);
    f("M-24 -8Q-5 -24 13 -18L23 -12L11 -13L14 -10L6 -12L-19 -7Z", honey);
    f("M-23 11L-7 2Q5 9 25 5L21 14L0 13L-10 15Z", cream);
    at(-19, -3, -m.breath * 0.05);
    e(-11, -10, 5, 6, amber, ink, 1.68);
    p("M-23 6L-15 -6L-6 -12L8 -9L11 0L9 9L4 12L-9 14L-22 11Z", amber);
    f("M-21 8L-17 4L-11 6L-7 4L1 0L6 1L10 -2L9 9L3 12L-14 13Z", cream);
    f("M-17 -2L-6 -10L-1 -7L-8 -5L-15 4Z", honey);
    e(5, -10, 6.2, 7.1, tan, ink, 1.67);
    e(5, -10, 3.7, 4.7, pink, clay, 1.17);
    e(-9, -2, 4.7, 4.2, ink);
    e(-9, -2, 3.5, 2.8, "#dd4529");
    e(-10, -3, 1.8, 1.2, white);
    l("M-14 -3L-9 -5L-5 -8", ink, 1.7);
    p("M-24 6L-18 5L-20 10L-23 10Z", pink, ink, 1.59);
    p("M-21 11L-15 11L-14 15L-17 14L-19 16Z", bone, ink, 1.43);
    l("M-18 7L-29 4M-17 9L-29 10", ink, 0.79);
    pop();
    pop();
    limb(false, false);
    limb(true, false);
  }
  function energy(m, front) {
    if (m.energy < 0.02) return;
    at(0, -52, 0, 1, 0.77);
    const t = m.t * 6;
    if (!front) {
      glow(0, 0, 119, "255,84,13", m.energy * 0.87);
      for (let i = 0; i < 2; i++) {
        const u = (m.t * 1.65 + 0.5 * i) % 1;
        at(0, 0, 0, 1, 0.93);
        c.globalAlpha *= m.energy * (1 - u) * 0.68;
        e(0, 0, 68 + 36 * u, 70 + 32 * u, null, "#ffc570", 3 * (1 - u));
        pop();
      }
    }
    for (let i = front ? 0 : 1; i < 10; i += 2) {
      const wave = 0.5 + 0.5 * sin(t * 1.86 + i * 14);
      at(0, 0, (i * TAU) / 10 + 0.2 * sin(t + i), 0.82 + 0.2 * wave, 1);
      c.globalAlpha *= m.energy * (0.58 + 0.42 * wave);
      const bolt = "M53 8L73 -4L69 4L83 1L98 -5L81 5L65 9L68 2Z";
      p(bolt, white, "#ff6c36", 1.1);
      pop();
    }
    pop();
  }
  function soundWaves(m) {
    if (m.call < 0.12) return;
    at(-83, -79, 0, 1, 1);
    for (let i = 0; i < 3; i++) {
      const u = (m.t * 3.3 + i / 3) % 1,
        r = 7 + u * 26;
      c.save();
      c.globalAlpha *= m.call * (1 - u);
      const a = new Path2D();
      a.arc(0, 0, r, PI - 0.71, PI + 0.83);
      p(a, null, clay, 3.6);
      p(a, null, lemon, 1.92);
      pop();
    }
    pop();
  }
  function mutant(m) {
    at(0, 0);
    if (m.floating) {
      c.translate(-2, -7 + 2.6 * sin(m.t * 4));
    }
    leg(true, true, m);
    leg(false, true, m);
    body(m);
    leg(true, false, m);
    at(m.x, m.y, m.tilt, 1, m.squash);
    head(m);
    pop();
    leg(false, false, m);
    soundWaves(m);
    pop();
  }
  return function paintHamster(ctx, t, anim, q = 0, phase = 1, face = null) {
    c = ctx;
    c.save();
    c.lineJoin = c.lineCap = "round";
    const rage = Math.max(0, Math.min(2, phase - 1)),
      breath = sin(t * (4.6 + rage)),
      flash = 0.5 + 0.5 * sin(t * 13);
    const back = anim === "RETURN",
      walk = anim === "WALK";
    const gait = t * (back ? 14.6 : 11.8 + rage * 2.25);
    const running = back || walk || anim === "LEFT_SMALL";
    const dying = anim === "DIE",
      recover = anim === "RECOVER";
    const morph = anim === "MUTATE" || anim === "NORMALIZE";
    const size = morph
      ? smooth(0.12, 0.87, anim === "MUTATE" ? q : 1 - q)
      : anim.endsWith("_SMALL")
        ? 0
        : 1;
    const alert = anim === "ALERT" || anim === "RELEASE",
      shot = anim === "SHOOT";
    const call = alert
      ? pulse(0.22, 0.44, 0.82, 0.99, q)
      : shot
        ? pulse(0.095, 0.154, 0.26, 0.335, q)
        : 0;
    const wind = shot
      ? pulse(0.335, 0.395, 0.42, 0.448, q)
      : alert
        ? pulse(0.08, 0.24, 0.32, 0.46, q)
        : 0;
    const spit = shot ? pulse(0.45, 0.64, 0.946, 0.992, q) : 0;
    const aim = shot ? pulse(0.415, 0.46, 0.965, 1, q) : 0;
    const recoil =
      anim === "HIT"
        ? pulse(0, 0.17, 0.32, 1, q)
        : dying
          ? pulse(0, 0.1, 0.18, 0.28, q)
          : 0;
    const down = dying
      ? smooth(0.22, 0.34, q)
      : recover
        ? 1 - smooth(0.5, 0.78, q)
        : 0;
    const roar = call + aim + (dying ? pulse(0.06, 0.16, 0.22, 0.29, q) : 0);
    const energyLevel = morph
      ? sin(PI * q)
      : recover
        ? pulse(0, 0.08, 0.39, 0.75, q) + pulse(0.75, 0.9, 0.94, 1, q)
        : dying
          ? pulse(0.58, 0.64, 0.89, 0.995, q)
          : back
            ? 0.54
            : 0;
    const hop = recover ? pulse(0.74, 0.89, 0.925, 1, q) * 29 : 0;
    const moving = running ? 1 : 0;
    const x = 10 + 7 * recoil + moving * 2 * cos(gait) - roar * 2;
    const y =
      -59 +
      breath * (1 - down) * 1.7 +
      moving * (3.1 * cos(2 * gait)) -
      roar * 7 +
      wind * 8 +
      down * 32;
    const squash =
      1 -
      0.31 * down +
      0.025 * (1 - down) * breath -
      0.11 * wind +
      0.024 * moving * cos(gait);
    const tilt =
      0.017 * (1 - down) * breath +
      moving * 0.052 * sin(gait) +
      roar * 0.21 -
      recoil * 0.17 +
      0.048 * down;
    const pitch =
      0.02 * (1 - down) * breath +
      moving * 0.075 * sin(gait + 0.8) +
      call * (0.24 + 0.055 * sin(t * 24)) +
      aim * (0.41 + 0.03 * sin(t * 26)) -
      wind * 0.18 +
      0.2 * recoil +
      0.14 * down;
    const bite =
      (0.08 +
        0.045 * breath +
        call * (0.78 + 0.17 * sin(31 * t)) +
        aim * (0.77 + 0.12 * sin(t * 26)) +
        recoil * 0.8 +
        (back ? 0.49 : 0)) *
      (1 - down);
    const m = {
      t,
      rage,
      focus: face?.focus ?? Math.max(call, aim),
      hurt: Math.max(recoil, face?.hurt || 0),
      breath,
      flash,
      running,
      gait,
      call,
      spit,
      roar,
      recoil,
      down,
      energy: energyLevel,
      x,
      y,
      squash,
      tilt,
      pitch,
      bite,
      floating: +back,
    };
    c.translate(0, -hop);
    energy(m, false);
    if (size < 0.48) {
      const s = 1 + size * 0.7;
      at(0, 0, 0, s, s);
      small(m);
      pop();
    } else {
      const s = 0.48 + 0.52 * size;
      at(0, 0, 0, s, s);
      mutant(m);
      pop();
    }
    energy(m, true);
    if (morph) {
      const power = pulse(0.14, 0.43, 0.54, 0.8, q);
      c.globalAlpha *= power;
      glow(0, -41, 112, "255,242,156", 1);
      e(0, -41, 60 * power, 42 * power, "#fff2c9ed");
    }
    pop();
    c = null;
  };
})();
