/* Articulated wildlife of the two original chapters.
   Draw in the local coordinates of each original collision rig, facing left.
   No input, physics or timers are updated by the drawing functions. */
window.ClassicWildlife = (() => {
  "use strict";
  const K = "#0c1021",
    D = "#231934",
    V = "#493456",
    W = "#fffcdf",
    Y = "#ffe065",
    A = "#ff942f",
    OR = "#ff5619",
    R = "#ff2445",
    wine = "#7b1732",
    sky = "#93edff",
    steel = "#52628a",
    { sin, cos, PI, min, max } = Math,
    tau = PI * 2;
  let c, anim, q, t, run, alert, dead, stun, lunge, beat;
  let face;
  const paths = new Map();
  function path(d, fill, line = K, w = 1.45) {
    let p = paths.get(d);
    if (!p) paths.set(d, (p = new Path2D(d)));
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function poly(fill, outline, w, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function oval(x, y, rx, ry, col, edge = null, w = 1) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    c.fillStyle = col;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function push(x = 0, y = 0, r = 0, s = 1, h = s) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, h);
  }
  const pop = () => c.restore();
  function glare(x, y, s = 1) {
    const focus = max(alert, lunge, face?.focus || 0);
    const blink = max(
      0,
      1 - Math.abs(((t + (face?.offset || 0)) % 3.61) - 0.3) * 12,
    );
    const lid = max(blink * (1 - focus), stun, dead > 0.12 ? 1 : 0);
    push(x, y, -0.08 - focus * 0.25, s);
    if (lid > 0.76) {
      path(
        stun || dead ? "M-4 -2L2 .5L-4 3" : "M-4 -.5Q0 3 4 -1",
        null,
        K,
        2.6,
      );
      path(
        stun || dead ? "M-4 -2L2 .5L-4 3" : "M-4 -.5Q0 3 4 -1",
        null,
        "#ffb054",
        1,
      );
    } else {
      push(0, 0, 0, 1, 1 - lid - focus * 0.2);
      path(
        "M-4.8 -2.2L4.6 -3Q4 3.6 0 3.6Q-4 3.5 -4.8 -2.2Z",
        focus > 0.5 ? "#ff9d27" : "#ffe6a6",
        K,
        1.2,
      );
      const u = (face?.x ?? -1) * 1.45,
        v = (face?.y || 0) * 0.8;
      oval(u, v + 0.3, 2.42, 2.55, R, wine, 0.78);
      oval(u, v + 0.3, 1.04 - focus * 0.35, 1.94, K);
      oval(u - 0.75, v - 0.6, 0.83, 0.78, W);
      pop();
      push(0, -2 + 1.9 * focus, -0.19 * focus);
      path("M-5 -2L3 -1L6 -3L4 .4L-4 .2Z", K, null);
      pop();
    }
    pop();
  }
  function tooth(x, y, size, flip = 1) {
    push(x, y, 0, size, size * flip);
    path("M-2 0L2 -1Q1 3 0 5L-2 0Z", W, K, 0.77);
    path("M.25 .1L1.5 -.4L0 3.8Z", "#8ca9c2", null);
    pop();
  }
  function batWing(blue, back) {
    const main = blue ? "#4edbdd" : "#ff8326",
      shade = blue ? "#248da9" : "#c33e17";
    const far = back ? -0.27 : 0,
      a = sin(beat + far),
      trail = cos(beat + far);
    push(
      back ? -8 : 0,
      -2,
      -0.06 + a * 1.14 + (back ? -0.29 : 0),
      back ? 0.9 : 1,
    );
    // Membrane between the moving digit tips. Undulate the tips behind
    // the shoulder so direction changes have a visible follow-through.
    const x = 48 - 4 * a,
      y = -12 + 9 * trail,
      y2 = 6 + 9 * trail,
      y3 = 22 + 7 * trail;
    c.beginPath();
    c.moveTo(-6, -1);
    c.quadraticCurveTo(7, -17, 21, -14);
    c.quadraticCurveTo(35, -19, x, y);
    c.quadraticCurveTo(35, y + 2, 39, y2);
    c.quadraticCurveTo(26, y2 - 2, 27, y3);
    c.quadraticCurveTo(18, 10, 8, 17);
    c.lineTo(-4, 3);
    c.closePath();
    c.fillStyle = back ? shade : main;
    c.fill();
    c.lineWidth = 1.8;
    c.strokeStyle = K;
    c.stroke();
    poly(
      back ? D : shade,
      null,
      0,
      -2,
      0,
      19,
      -12,
      x - 5,
      y - 1,
      21,
      -9,
      33,
      y2 - 3,
      14,
      -6,
      24,
      y3 - 6,
      5,
      5,
    );
    poly(
      blue ? "#c0ffff" : "#ffe279",
      null,
      0,
      0,
      -3,
      17,
      -12,
      29,
      -14,
      18,
      -10,
    );
    path(
      "M-4 1Q3 -11 18 -14L20 -17L23 -12Q7 -9 1 3Z",
      back ? D : shade,
      K,
      1.05,
    );
    for (const [X, Y] of [
      [39, y2],
      [27, y3],
      [9, 16],
    ]) {
      c.beginPath();
      c.moveTo(15, -10);
      c.quadraticCurveTo(X * 0.78, Y * 0.2 - 4, X, Y);
      c.lineWidth = 1.05;
      c.strokeStyle = K;
      c.stroke();
    }
    if (!back) tooth(20, -14, 0.6, -1);
    pop();
  }
  function bat(blue) {
    const base = blue ? "#39779c" : "#ad4321",
      lit = blue ? "#6adada" : "#f29a37";
    push(
      -3 - 4 * lunge,
      -19 + 4 * sin(beat - 0.6) + 3 * lunge,
      stun * 0.22 + dead * 3.46 - 0.35 * lunge,
    );
    batWing(blue, true);
    path("M-14 -5L-9 -12L3 -9L9 -4L14 9L9 8L10 14L-2 9L-10 10Z", base);
    path("M-5 1L8 1L6 6L13 10L6 8L4 12L-8 7Z", D, null);
    path("M-6 2L-3 12L-7 15L-5 9L-9 7M5 7L10 10L7 14L13 11", null, K, 1.8);
    batWing(blue, false);
    push(-11, -3 + sin(beat) * 0.94, 0.08 + 0.25 * lunge);
    path(
      "M-11 -2L-13 -13L-8 -9L-7 -15L-3 -12L-2 -17L2 -12L9 -16L7 -9L11 -6L9 -5L12 2L6 3L4 9L-5 10L-13 4Z",
      blue ? "#bf5326" : "#c96320",
    );
    path(
      "M-9 -7L-11 -11L-7 -8L-6 -13L-4 -8L-1 -14L0 -6L6 -11L5 -6L-5 -2Z",
      A,
      null,
    );
    path("M3 -6Q6 -13 15 -12L9 -1L4 0Z", base);
    path("M6 -5L12 -10L8 -3Z", lit, null);
    path("M-12 -3L-8 0L0 -3L7 -4L4 3L-2 4L-6 10L-13 6Z", K, null);
    glare(-5.5, -0.5, 0.96);
    path("M-15 3L-11 1L-8 3L-10 6L-14 6Z", D, K, 0.95);
    push(-9, 6, -(lunge + alert) * 0.23, 1, 0.69 + alert * 0.5 + lunge * 0.8);
    path("M-4 0L6 -1Q4 8 0 8Q-5 8 -4 0Z", K);
    path("M-2 6Q1 3 3 5L1 7Z", R, null);
    tooth(-3, 0, 1.08);
    tooth(3, -1, 1.21);
    pop();
    pop();
    pop();
  }
  function birdWing(back) {
    const a = sin(beat + (back ? -0.45 : 0));
    push(
      back ? -2 : 5,
      -5,
      0.07 + 1.11 * a + (back ? -0.57 : 0),
      back ? 0.87 : 1,
    );
    for (let i = 0; i < 6; i++) {
      push(
        8 + i * 1.55,
        -9 + i * 2.45,
        -0.25 + i * 0.225 + 0.15 * cos(beat - i * 0.25),
        1 - i * 0.067,
        1,
      );
      path(
        "M-3 -3C7 -9 29 -8 42 -3Q29 2 21 3L24 4Q10 8 -2 4Z",
        back ? "#38456b" : i % 2 ? "#879bbe" : "#647da4",
        K,
        1.5,
      );
      path("M1 1L38 -3Q15 5 0 4Z", back ? D : "#35436d", null);
      if (!back) path("M5 -3Q16 -7 36 -4L10 -1Z", "#c6e6ff", null);
      pop();
    }
    path(
      "M-7 1Q0 -17 19 -16L27 -13L21 -7L16 -5L18 1L10 0L12 6L4 5L-1 10Z",
      back ? "#b0301f" : "#f36423",
    );
    path("M-4 1Q2 -12 20 -14L12 -10L16 -8L5 -6L8 -4Z", back ? OR : Y, null);
    path(
      "M0 5L10 -2L9 1L15 -1L13 -4L24 -11L19 -4L16 -3L18 2L11 1L12 6Z",
      wine,
      null,
    );
    pop();
  }
  function bird() {
    push(
      -10 - lunge * 6,
      -15 + 4 * sin(beat - 0.63) - alert * 4,
      -0.08 + dead * 2.83 + stun * 0.45 - 0.31 * lunge,
    );
    birdWing(true);
    path("M2 1L31 -5L47 -1L27 4L38 9L15 11Z", steel);
    path("M24 1L39 -1L22 4L31 8L13 8Z", "#aac2d7", null);
    path("M-21 -3Q-4 -17 11 -7L25 3L15 8L18 11L0 14L-14 10Z", "#d44a1e");
    path("M-17 3L-6 6L-9 9L11 7L6 13L-5 17L-17 10Z", "#fca337");
    path("M3 10L-1 17L-5 16L-7 19M11 9L7 16L2 16L1 20", null, K, 2.5);
    birdWing(false);
    push(-16, -4 + sin(beat) * 1.15, 0.15 * lunge);
    path(
      "M-8 -6L8 -17L15 -19L11 -13L19 -13L11 -7L14 -6L9 1L15 3L10 5L11 9L-5 8L-13 4Z",
      OR,
    );
    path("M-13 1Q-4 -12 10 -16L2 -8L14 -11L1 -3Z", "#ffb330", null);
    path("M-11 -1L-3 -5L9 -7L0 -1L-4 7L-10 4Z", K, null);
    glare(-5, -1, 1.1);
    push(-11, 5, -0.47 * lunge - 0.22 * alert);
    path("M-3 -1L9 -1L5 5L-5 6Z", steel);
    if (lunge || alert) path("M-3 -1L6 -2L3 2L-5 3Z", R, null);
    pop();
    path("M-8 1L-3 4L-12 5L-15 12Q-23 5 -16 -2L-12 -4Z", "#b6d2e5");
    path("M-15 -1L-11 -2L-9 1L-16 1L-17 6Z", W, null);
    path("M-8 4L-13 5L-15 10L-14 3Z", steel, null);
    pop();
    pop();
  }
  function rodent(summoned) {
    const brown = summoned ? "#ae6035" : "#fb953a",
      cream = summoned ? "#efac5e" : "#ffe198",
      tan = summoned ? "#72352b" : "#b33e25",
      fur = summoned ? "#663128" : "#914327";
    const stride = run ? sin(beat) : 0,
      hop = run ? cos(beat * 2) * 1.94 : sin(t * 4);
    push(summoned ? -8 : -1, summoned ? 25 : -3, -dead * 1.6);
    function foot(front, far) {
      const a = beat + (front ? 0 : 2.4) + (far ? PI : 0),
        drift = run ? sin(a) : 0,
        lift = run ? max(0, cos(a)) * 7 : 0;
      push(
        (front ? -13 : 19) + (far ? -5 : 0) - 3 * stride,
        -14 + hop,
        0.86 * drift + (lunge && front ? 0.5 : 0),
      );
      path("M-5 -5L6 -3L8 4L3 12L-4 12L-1 5L-5 4Z", far ? V : fur);
      if (!far)
        path("M1 4L6 3L2 11L-3 11Z", summoned ? "#ffb5a1" : "#9ca6bc", null);
      push(0, 12 - lift, -0.74 * drift);
      path("M-1 -4L4 -2L3 2L-10 3L-9 0Z", far ? steel : "#c9d0dd", K, 1.32);
      path("M-9 0L-13 4L-7 2L-7 4L-2 2L-2 0L-6 1L-5 -1Z", K, null);
      pop();
      pop();
    }
    foot(true, true);
    foot(false, true);
    push(
      0,
      -23 + hop - 0.9 * alert,
      lunge * 0.49 + stun * 0.23,
      1 + 0.045 * stride,
      1 - 0.04 * stride,
    );
    path("M20 -2Q30 -15 34 -6L38 4Q29 0 27 6Z", tan);
    path(
      "M-24 1Q-24 -22 -3 -23Q26 -25 32 -4L31 8L26 6L26 13L19 9L13 12L7 15L3 13L-8 16L-17 12L-27 9Z",
      brown,
      K,
      1.85,
    );
    path("M-21 -8Q-8 -24 7 -21Q-12 -13 0 -3L-8 -7L-4 0L-16 -3Z", cream, null);
    path(
      "M-8 -20Q11 -25 23 -14L18 -15L28 -6Q16 -10 8 -7L11 -13L2 -11L4 -17L-4 -14Z",
      tan,
      null,
    );
    path("M3 -20Q14 -19 19 -15L8 -17L13 -13Z", summoned ? "#de8138" : Y, null);
    path(
      "M-19 0L-11 4L-12 0L-6 7L3 9L6 5L15 6L23 0L30 5L30 8L25 5L25 12L18 8L7 14L2 12L-8 15L-19 9Z",
      tan,
      null,
    );
    path("M5 7Q7 -10 22 -9Q30 -7 30 4L25 13L21 11L16 16L8 12Z", brown, K, 1.25);
    path("M6 7Q8 -9 20 -7Q11 -4 10 6L15 10L11 9L14 14Z", cream, null);
    push(-21, -1 + sin(t * 4.5), 0.09 + alert * 0.23 + lunge * 0.29);
    path(
      "M-10 -4L-5 -14L3 -17L11 -15L16 -7L12 -6L16 1L10 7L12 8L6 11L-4 10L-14 8Z",
      cream,
      K,
      1.68,
    );
    path(
      "M-6 -11L0 -17L-3 -21L7 -17L11 -11L5 -13L9 -5L2 -10L-10 -4Z",
      brown,
      K,
      1.17,
    );
    path("M6 -11Q5 -23 13 -18Q20 -12 13 -7L8 -4Z", fur);
    path("M9 -12Q10 -18 13 -15L15 -10L12 -8Z", "#ff907c", null);
    path("M-12 0L-5 -6L3 -8L4 -4L8 -5L4 2L0 3L5 8L-3 5L-6 8L-13 5Z", tan, null);
    glare(-4, -2.7, 1.25);
    push(
      -9,
      6,
      -0.13 - lunge * 0.53 - alert * 0.35,
      1,
      0.77 + alert * 0.4 + stun * 0.22,
    );
    path("M-4 -2L7 -3L10 4L3 10L-5 10L-7 7Z", fur, K, 1.68);
    path("M-5 0L6 -1L4 7L-6 8Z", wine, null);
    tooth(1, 8, 0.87, -1);
    tooth(-4, 9, 0.66, -1);
    pop();
    path("M-12 0L-4 3L3 8L-10 6L-15 9L-19 5L-16 1Z", cream);
    path("M-19 4L-16 2L-13 3L-14 7L-17 8Z", K, null);
    tooth(-11, 6, 1.55);
    tooth(-6, 6, 0.95);
    path("M5 1L10 0M5 3L12 4M4 6L9 8", null, K, 0.97);
    pop();
    pop();
    foot(true, false);
    foot(false, false);
    pop();
  }
  function worm() {
    push(0, 7, stun * 0.32);
    for (let i = 4; i >= 0; i--) {
      let s = 1 - i * 0.115,
        wave = sin(beat - i * 0.9);
      push(
        -10 + i * 8 + (run ? wave * 2 : 0),
        -i * 1.6 + 1.1 * wave - (4 - i) * 3.5 * lunge,
        i * 0.15 + lunge * 0.22,
        s,
      );
      path(
        "M-13 -4Q-11 -19 -2 -20L7 -20L5 -24L14 -18L17 -5L19 1L11 0L14 7L8 13L-10 12L-11 6L-15 5Z",
        steel,
      );
      path(
        "M-11 -9Q-8 -20 -1 -19L9 -18L13 -11L14 -3L9 -8L5 -6L0 -1L-10 -1Z",
        "#a2c5e6",
        null,
      );
      path("M-7 -11Q-3 -18 6 -16L-2 -12L-6 -7Z", "#dbf9ff", null);
      path("M-10 4L0 5L5 12L13 7L12 12L6 15L-8 14Z", D, null);
      push(4, 5, lunge * 0.28 - 0.24 * wave);
      path("M-4 -3Q8 -7 9 4L5 15L2 7L-4 9L-7 12L-7 5Z", "#e5b569");
      path("M-4 -1L4 -2L7 1L5 9L3 4L-6 6Z", W, null);
      pop();
      pop();
    }
    push(-19, -3 - lunge * 15, -0.1 + lunge * 0.44);
    path("M-5 -2L1 -8L7 -4L4 4L-5 8L-13 4Z", K);
    for (let i = 0; i < 4; i++) tooth(-12 + 4 * i, 6, 0.8 + i * 0.11, -1);
    path("M-12 -1Q-12 -17 2 -19Q15 -21 18 -2L7 -6L-1 1Z", "#bed2e9");
    path("M-5 -13Q3 -20 11 -14L1 -14L-5 -7Z", W, null);
    path("M-11 -2L-3 -9L6 -10L1 -1L-9 2Z", steel);
    glare(-4, -5.4, 1);
    tooth(-11, 0, 1.2);
    tooth(-4, -1, 1);
    tooth(3, -2, 1.18);
    if (alert || lunge) oval(-10, 2, 4 + 3 * alert, 4, Y, OR, 1.4);
    pop();
    pop();
  }
  function fish(gold) {
    const fin = gold ? "#ce2868" : "#58749f",
      base = gold ? "#ffbd33" : "#9dc2dc",
      edge = gold ? "#7d164e" : "#25406b",
      copper = gold ? "#f84928" : "#f4562c";
    push(0, sin(t * 5) * 1.1, dead * 1.75 + stun * 1.45 - alert * 0.25);
    push(12, 1, 0.18 * sin(beat), 0.92 + 0.21 * sin(beat), 1);
    path("M-5 0Q4 -11 22 -16L15 -4L21 -6L16 0L23 8L15 6L21 17L6 11Z", fin);
    path("M-1 2L19 -13L8 -2L17 -3L7 2L19 7L8 5L17 14Z", edge, null);
    pop();
    path("M-8 -10L-2 -21L12 -27L8 -21L21 -21L15 -14L24 -11L6 -8Z", fin);
    path("M-4 -12L4 -21L1 -14L14 -19L7 -12Z", gold ? "#ff7d93" : sky, null);
    path(
      "M-23 3Q-22 -13 -10 -16Q9 -21 19 -3L15 6Q7 18 -11 15L-20 10Z",
      base,
      K,
      1.75,
    );
    path(
      "M-10 -15L-4 -14L-2 -7L4 -4L1 -15L8 -13L16 -4L11 -3L7 6L1 6L-4 -3L-13 -1Z",
      copper,
      null,
    );
    path(
      "M-17 -6Q-12 -16 -5 -14L-3 -10L2 -9L-9 -8Z",
      gold ? "#ffee90" : W,
      null,
    );
    path("M-6 10L15 3L13 9L2 16L-10 12Z", edge, null);
    push(5, 2, 0.3 * sin(beat));
    path("M-3 -1Q6 1 11 12L5 10L5 15L-3 11Z", fin);
    path("M0 1L9 10L2 7L3 11Z", edge, null);
    pop();
    push(-12, 4, -alert * 0.23 - 0.11 * sin(beat));
    path("M-11 2L12 -2L10 8L3 13L-10 10L-13 7Z", copper);
    path("M-10 3L10 0L8 5L-12 7Z", wine, null);
    for (let i = 0; i < 4; i++)
      tooth(-10 + i * 5, 5 - i * 0.59, 1.53 - i * 0.16, -1);
    pop();
    path(
      "M-23 0L-21 -8L-13 -12L-10 -10L-7 -2L-3 2L-18 3L-24 5Z",
      base,
      K,
      1.24,
    );
    path("M-24 1L-19 -7L-17 0L-11 -1L-6 2L-20 3Z", copper, null);
    glare(-12, -6, 1.34);
    tooth(-18, 3, 0.92);
    tooth(-12, 3, 1.12);
    tooth(-6, 3, 0.97);
    pop();
  }
  function mine() {
    if (anim === "STAND") return;
    const a = anim === "ALERT_LOOP" ? 1 : q;
    push(0, 17, 0, 1, max(0.01, a));
    path("M-14 0L-12 -8L-5 -12L6 -12L12 -8L14 0Z", "#6e775b", K, 1.6);
    path("M-13 -2L-8 -7L-5 -2L7 -2L9 -8L13 -2Z", D, null);
    oval(0, -10, 6, 5, K);
    oval(0, -11, 4.2, 3.2, cos(t * 18) > 0 ? R : wine);
    oval(-1, -12, 1.5, 1, W);
    pop();
  }
  function vents() {
    const heat = anim === "ACTION";
    path(
      "M-55 -1L-39 -16L-44 -23L-19 -21L-6 -31L21 -20L39 -23L34 -16L50 -4L20 -3L14 1Z",
      "#433139",
      K,
      2,
    );
    for (let i = -3; i <= 3; i++) {
      push(i * 11, -9, -i * 0.15);
      poly(
        i % 2 ? "#a95b37" : "#76353a",
        K,
        1.3,
        -10,
        5,
        -6,
        -16,
        6,
        -18,
        10,
        6,
        2,
        10,
      );
      pop();
    }
    oval(-2, -27, 31, 8, K);
    oval(-2, -28, 29, 6, A);
    oval(1, -28, 22 + cos(beat) * 4, 4, OR);
    oval(-4, -29, 11, 2, Y);
    if (heat) {
      for (let j = 0; j < 3; j++) {
        const w = [21, 16, 9][j];
        c.beginPath();
        for (let i = 0; i < 25; i++)
          c.lineTo(-w + sin(i * 1.8 + beat) * 4, -24 - 20 * i);
        for (let i = 24; i >= 0; i--)
          c.lineTo(w + cos(i * 1.9 + beat) * 4, -24 - 20 * i);
        c.closePath();
        c.fillStyle = [R, A, W][j];
        c.fill();
      }
    } else
      for (let i = 0; i < 6; i++) {
        const j = (t * 2.7 + 0.166 * i) % 1,
          x = sin(i * 9) * 18,
          y = -27 - j * (8 + alert * 48);
        oval(x, y, (1 - j) * 6, (1 - j) * 4, i % 2 ? Y : OR);
      }
  }
  function bolt(type) {
    const boss = type === "pulse";
    push(0, boss ? -31 : type === "spit" ? -42 : -36, 0, boss ? 1.28 : 0.9);
    path(
      "M-6 3Q-11 -1 -4 -8L-2 -6L0 -10L7 -4L6 6L2 11L0 24L-3 12Z",
      boss ? "#de1f55" : "#71cd51",
      K,
      1.44,
    );
    path("M-4 -2L0 -6L5 -1L2 8L0 14L-4 6Z", boss ? "#ff8e38" : "#deff3b", null);
    oval(-1, -1, 2.7, 4 + sin(beat), W);
    pop();
  }
  const makers = {
    bat01: () => bat(false),
    bat02: () => bat(true),
    bird03: bird,
    hamsters02: () => rodent(false),
    worm02: worm,
    fish04: () => fish(false),
    fish05: () => fish(true),
    runner: () => rodent(true),
    mine,
    vents,
    pulse: () => bolt("pulse"),
    spit: () => bolt("spit"),
    dart: () => bolt("dart"),
  };
  function draw(ctx, type, time, state, progress, expression = null) {
    face = expression;
    c = ctx;
    anim = state;
    q = progress;
    t = time;
    run = anim === "WALK" || type === "runner";
    alert = max(
      anim === "ALERT" ? sin(PI * q * 0.93) : 0,
      (face?.focus || 0) * 0.72,
    );
    stun = anim === "HIT" ? sin(PI * q) : 0;
    dead = anim === "DIE" ? q : 0;
    lunge = anim === "SHOOT" ? sin(PI * q) ** 2 : 0;
    beat = run && type !== "runner" ? tau * q : t * 19;
    if (
      type === "runner" ||
      type === "bat01" ||
      type === "bat02" ||
      type === "bird03"
    )
      beat = t * (type === "runner" ? 17 : 14);
    c.save();
    c.lineCap = c.lineJoin = "round";
    if (dead > 0) {
      const s = max(0, 1 - (dead - 0.44) * 1.9);
      c.globalAlpha *= min(1, s * 2);
      c.translate(0, -12 * sin(dead * PI));
      c.scale(min(1, s), min(1, s));
    }
    if (stun > 0) c.translate(4 * stun, -3 * stun);
    makers[type]();
    if (stun > 0.32 || (dead > 0.18 && dead < 0.81)) {
      const r = dead ? dead * 37 : stun * 24;
      for (let i = 0; i < 6; i++)
        oval(
          cos(i * 1.05) * r,
          sin(i * 1.05) * r - 9,
          2,
          1.7,
          i % 2 ? Y : W,
          K,
          0.7,
        );
    }
    c.restore();
    c = null;
  }
  return { draw, types: Object.keys(makers) };
})();
