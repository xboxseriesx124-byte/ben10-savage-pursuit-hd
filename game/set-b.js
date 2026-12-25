// Original-series transformations. Right-facing side rigs used in the campaign.
// The disc, costume silhouettes and species traits follow the supplied guide.
(function () {
  "use strict";
  const K = "#0b0d19",
    black = "#181c2f",
    slate = "#34394f",
    gray = "#7e91a8",
    pale = "#bdcfdf",
    sheen = "#d8f0f9",
    W = "#fbffff",
    yellow = "#edff40",
    lime = "#adf932",
    leaf = "#779a28",
    stem = "#456427",
    fin = "#4ab338",
    sea = "#79cba1",
    cold = "#428a83",
    mint = "#c8ffca";
  const { PI, cos, sin, max, min, abs, hypot, atan2 } = Math;
  const paths = new Map();
  let gait, layered, shotEase, land, apex;
  function footLift(angle) {
    return max(0, (layered ? -1 : 1) * sin(angle));
  }
  let c, t, s, q, w, move, jump, fall, air, strike, wind, hurt, idle;
  let focused, weak, lookY;
  let combo, special, split, heavy, volley;
  const smooth = (x) => {
    const u = min(1, max(0, x));
    return u * u * (3 - 2 * u);
  };
  const mix = (a, b, u) => a + (b - a) * u;
  function beats(count, step, span) {
    let value = 0;
    for (let i = 0; i < count; i++) {
      const age = q - (0.4 + step * i);
      value = max(value, smooth(1 - abs(age) / span));
    }
    return value;
  }
  function path(d, f, b = K, n = w) {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (b) {
      c.strokeStyle = b;
      c.lineWidth = n;
      c.stroke(p);
    }
  }
  function fill(d, f) {
    path(d, f, null);
  }
  function line(d, b = K, n = w * 0.65) {
    path(d, null, b, n);
  }
  function oval(x, y, a, b, f, edge, n = w) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 2 * PI);
    c.fillStyle = f;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = n;
      c.stroke();
    }
  }
  function limb(x, y, u, v, r, f, edge = K, n = w) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = r + 2 * n;
      c.stroke();
    }
    c.strokeStyle = f;
    c.lineWidth = r;
    c.stroke();
  }
  function at(x, y, r = 0, a = 1, b = 1) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (a !== 1 || b !== 1) c.scale(a, b);
  }
  function link(x, y, u, v, length = 10, scale = 1) {
    at(x, y, atan2(v - y, u - x), hypot(u - x, v - y) / length, scale);
  }
  function pop() {
    c.restore();
  }
  function disc(x, y, r, aspect = 1, turn = 0) {
    at(x, y, turn, (aspect * r) / 10, r / 10);
    oval(0, 0, 10, 10, gray, K, 1.7);
    fill("M-9 0Q-8 -10 0 -9Q8 -9 9 -1L0 -5Z", sheen);
    oval(0, 0, 8.2, 8.2, K);
    fill("M-6 -5.1Q0 -10 6 -5.1L1 0L6 5.1Q0 10 -6 5.1L-1 0Z", W);
    fill("M-5 5.4Q-.5 7.2 5.4 4.87L5.97 5.1Q0 10 -5 5.4Z", "#ace7d6");
    pop();
  }
  // Three-toed spring-loaded hind limbs and splayed feet.
  function galvanLeg(x, y, side) {
    const a = gait + (side < 0 ? PI : 0),
      step = move * cos(a),
      up = move * footLift(a);
    const kx = x + side * (8 - 3.8 * move) + step * 6 + 2 + air * 3,
      ky = y + 3.4 + step * 1.6 - up * 4 - air * 4.3,
      fx =
        side * (8 - 4 * move) +
        step * (layered ? 11.14 : 10) -
        side * air * 3 -
        3 * jump,
      fy = -1.65 - up * 6 - air * (side < 0 ? 6 : 3);
    limb(x, y, kx, ky, 3.3, W, K, 1.17);
    limb(x - 0.27, y + 0.92, kx - 0.15, ky + 0.88, 0.98, pale, null);
    limb(kx, ky, fx, fy, 1.36, black, K, 0.78);
    limb(kx, ky, (kx + fx) * 0.5, (ky + fy) * 0.5, 2.35, W, K, 0.64);
    at(fx, fy, up * 0.5 - jump * 0.32, side === 1 ? 1 : -1, 1);
    path("M-.79 -.83L1 -.8L4 -.4L6 .94L1.23 1.17L-.91 .68Z", gray, K, 0.82);
    line("M1.6 -.13L3.8 .77", slate, 0.53);
    pop();
  }
  function galvanHand(x, y, r, scale) {
    at(x, y, r, scale, scale);
    path(
      "M-1.5 -1.8L2.8 -2.62L5 -5.1L6.62 -4.44L4.73 -1.64L8 -2L10 -1.36L9.9 -.1L7.6 -.3L5.65 .12L8.7 .98L9.23 2.3L8.4 2.87L5.46 1.66L6.88 3.51L6.15 4.31L3.5 2.53L-1.51 1.67Z",
      gray,
      K,
      0.98,
    );
    fill("M-.74 -1.45L3.11 -2.12L5.32 -4.4L4 -1L1.63 .56L-1 .56Z", pale);
    line("M4.69 .56L3.39 1.37", slate, 0.53);
    pop();
  }
  function galvanArm(x, y, near) {
    const side = near ? -1 : 1,
      armBlend = near ? 1 - 0.96 * shotEase : 1,
      step = armBlend * 0.79 * cos(gait) * move * side,
      reach = near ? strike * (1 - 0.94 * wind) : 0;
    let ex =
        x +
        side * 4 -
        step * 5 +
        reach * 12 +
        (near ? -7 : 6) * wind +
        armBlend * air * side * 4,
      ey =
        y +
        6 +
        idle * 0.42 -
        Math.abs(step) * 2 -
        reach * 4 -
        wind * (near ? 5.4 : 1) -
        armBlend * air * 5;
    let fx =
        ex +
        side * 1.6 -
        step * 5 +
        4 +
        reach * 8 +
        armBlend * air * side * 4 +
        (near ? -5 : 0) * wind,
      fy =
        ey +
        5 +
        idle * 0.4 -
        step * step * 5 -
        reach * 7 -
        (near ? 6 : 4) * wind -
        armBlend * air * 4;
    // Two different arm arcs meet at the charged sphere. The EMP opens
    // outwards instead, keeping each wrist outside the eyes.
    if (special || combo >= 2) {
      const f = near ? -1 : 1;
      const active = special ? strike : max(split, heavy);
      const push = combo === 3;
      ex = mix(ex, x + (special ? f * 10 : near ? 6 : 7), active);
      ey = mix(ey, y + (special ? -1 : near ? 6 : -1), active);
      fx = mix(
        fx,
        x + (special ? f * (near ? 12 : 15) : near ? 15 : 14),
        active,
      );
      fy = mix(
        fy,
        y + (special ? -10 : push ? (near ? 2 : -2) : near ? 6 : -5),
        active,
      );
    }
    if (!near && combo === 1) fy -= strike * 5;
    limb(x, y, ex, ey, 2.76, W, K, 1);
    limb(ex, ey, fx, fy, 2.32, W, K, 0.93);
    link(ex, ey, fx, fy);
    fill("M1 .98L10 -.54L10 1.19Z", pale);
    path("M7 -1.53H10V1.54H7Z", black, K, 0.52);
    pop();
    let angle =
      0.51 +
      side * 0.23 +
      step * 0.43 -
      reach * 0.65 -
      wind * 1.6 -
      armBlend * air * 0.7;
    if (special) angle = mix(angle, near ? -1.99 : -1.13, strike);
    if (combo >= 2) angle = mix(angle, near ? -0.21 : 0.11, strike);
    galvanHand(fx, fy, angle, near ? 0.89 : 0.74);
    if (special && strike > 0.1) {
      const pol = near ? -1 : 1;
      at(fx + pol * 2, fy - 5, 0, pol * strike, strike);
      c.globalAlpha *= strike;
      oval(0, 0, 5.4, 5.4, "#72e6ff54");
      oval(0, 0, 2.5, 2.5, W, "#68faff", 0.83);
      at(0, 0, sin(36 * q) * 0.21);
      const arc = "M1 -.2L6 -5L5 -1L11 -7M-1 -1L-4 -7L-6 -5L-8 -10";
      line(arc, "#56caff", 1.87);
      line(arc, W, 0.64);
      pop();
      pop();
    }
    if (combo === 2 && split > 0.08)
      oval(fx + 5, fy, split * 2.5, split * 1.78, lime, K, 0.4);
    if (
      !special &&
      near &&
      s === "attack" &&
      q < (combo >= 2 ? 0.207 : 0.305)
    ) {
      at(fx + cos(angle) * 5, fy + sin(angle) * 5 - 2, t * 7);
      path("M-3 -1L-1 -3L2 -2.5L3 0L1 3L-2 2Z", slate, K, 0.93);
      oval(0, 0, 2.03, 2.03, lime);
      oval(0, 0, 0.93, 0.93, W);
      pop();
    }
  }
  function galvanEye(x, y, r, angle) {
    const blink = max(0, 1 - abs((t % 4.1) - 3.45) * 13);
    const focus = max(strike, wind, focused ? 0.69 : 0);
    const tilt = focus * 0.29 + land * 0.13 - (weak ? 0.21 : 0);
    at(x, y, angle + (x > 0 ? -tilt : tilt), r / 5, r / 5);
    oval(0, 0, 5.59, 5.04, gray, K, 1.1);
    oval(0.12, 0.03, 4.92, 4.34, pale);
    const lid =
      1 -
      max(
        blink * 0.94,
        hurt * 0.95,
        land * 0.65,
        focus * 0.39,
        weak ? 0.28 : 0,
      );
    if (lid < 0.26) {
      line("M-3.9 -.75Q-.08 1.08 4.27 -.64", K, 0.84);
      pop();
      return;
    }
    c.scale(1, lid);
    oval(0.6, 0.42, 4.5, 4.02, yellow, K, 0.88);
    fill("M-3.25 2.2Q.04 4.91 4.47 .9Q1.8 6.5 -3.25 2.2Z", lime);
    at(
      0.27 * focus,
      (1.44 - 0.56 * focus) * lookY + (weak ? 0.62 : 0),
      0,
      1,
      1 - 0.33 * focus,
    );
    fill("M-2.66 -.62L4 -.38L4.3 1.36L-2.6 1.01Z", K);
    pop();
    oval(-1.64, -1.52, 1.35, 0.61, W);
    pop();
  }
  function galvan() {
    w = 1.11;
    const x =
        -2 +
        3.9 * strike -
        1.1 * wind +
        move * 2 -
        hurt * 2 +
        heavy * 1.6 -
        (special ? 4 * strike : 0),
      y =
        -12.7 +
        1.4 * land +
        idle * 0.45 +
        move * 1.04 * sin(2 * gait) -
        air +
        1.5 * wind +
        1.9 * heavy -
        (special ? strike * 1.55 : 0);
    galvanLeg(x + 1, y, 1);
    galvanLeg(x - 1, y, -1);
    galvanArm(x + 3, y - 5, false);
    at(x, y, 0.1 * strike - 0.1 * wind - 0.21 * hurt);
    path("M-3 1L-4 -5L-1 -10L3 -11L6 -8L5 -4L3 1L1 3Z", W);
    fill("M-3.53 -5L-2 -8L1 -5L-.28 1L-2 .4Z", pale);
    fill("M.41 -10L3.21 -10L4 -7L3 -4L2.41 1L.8 2L.31 .26L1 -5Z", K);
    disc(-4.02, -6.62, 2.71, 0.86, 0.21);
    pop();
    if (!shotEase) galvanArm(x - 2, y - 4.8, true);
    at(
      x + 5 + move * 0.92,
      y - 14.67 + 0.47 * idle + wind * 0.4,
      move * 0.14 -
        strike * 0.06 -
        0.41 * hurt -
        0.18 * jump +
        0.16 * fall +
        0.22 * lookY +
        heavy * 0.11 -
        (special ? 0.28 * strike : 0),
    );
    path(
      "M-9 -3Q-9.5 -8 1 -8Q10 -9 11 -3L10 .6L6.17 6L5.6 8L.91 8L-.64 6L-7 3Z",
      gray,
    );
    fill("M-7 -4Q-4 -8 3 -7Q9 -7 10 -4L8 .4L6 2L4.61 6L-1 4L-5 1Z", pale);
    fill("M-4 -6Q0 -7.6 7 -6L3 -4Z", sheen);
    fill("M-1.2 -8L1.97 -8L4.11 -6L4.23 -1L2.27 1L1.65 -4Z", K);
    galvanEye(8.67, -2.25, 3.95, -0.16);
    galvanEye(-3.97, -2.52, 5.62, 0.09);
    line("M-2 4.33L.03 4.61M-1 5.22L.8 5.44", slate, 0.59);
    if (hurt > 0.23 || land > 0.34)
      path("M.68 6.1Q2.1 3.8 5.21 5.01L5.74 6.61Z", W, K, 0.64);
    else if (strike > 0.2 || weak) {
      path(
        "M1.1 4.8Q3.2 3.33 6.07 4.67Q5.91 7.01 4.06 7.07L1.4 6.69Z",
        K,
        K,
        0.59,
      );
      fill("M1.91 6.32Q3.6 5.16 4.78 6.44L4.04 6.72Z", "#ec6578");
    } else
      line(
        focused || wind > 0.12
          ? "M.87 5.93Q3.67 4.69 5.4 5.57"
          : "M.84 4.27Q2.21 6.27 5.86 5.01",
        K,
        0.83,
      );
    pop();
    if (shotEase) galvanArm(x - 2, y - 4.8, true);
    if (heavy > 0.03) {
      const z = heavy * smooth((0.68 - q) / 0.33);
      at(x + 19, y - 4, 4 * q, z, z);
      oval(0, 0, 7.4, 7.4, "#bdff5b47");
      oval(0, 0, 4.7, 4.7, "#55c2c0", K, 0.82);
      oval(0, 0, 3.77, 3.77, lime);
      oval(-0.5, -0.6, 2.34, 2.34, W);
      line("M-7 0Q-7 -7 0 -7M7 0Q7 7 0 7", W, 0.9);
      pop();
    }
  }
  // Four eye stalks independently track the target and converge before spitting.
  function stalk(x, y, r, l, near) {
    r +=
      0.32 * lookY +
      (weak ? 0.24 : 0) +
      Math.sign(r) * (0.32 * hurt - 0.18 * land);
    const high = y <= -6;
    r +=
      (high ? -1 : 1) * 0.49 * split +
      0.1 * heavy +
      (special ? strike * ((high ? -0.22 : 0.22) + 0.16 * cos(q * 26)) : 0);
    l += 3 * heavy + 1.2 * split - volley * 1.7;
    at(x, y, r, l / 10, 1);
    path("M0 -1L3 -2.52L8 -1.32L10 -.4L10 1L3 .43L-1 1Z", leaf, K, 0.98);
    fill("M.06 -.48L3 -1.94L7 -.91L3.46 -.8Z", lime);
    // Keep each pupil circular when a stalk extends.
    at(10, 0, 0, special || combo ? 10 / l : 1, 1);
    at(0, 0, -r, 0.96 + wind * 0.22, near ? 1 : 0.88);
    oval(0, 0, 2.23, 2.33, black, K, 0.72);
    const blink = max(0, 1 - abs((t % 4) - (near ? 3.14 : 3.21)) * 12);
    c.scale(
      1,
      1 - max(0.91 * hurt, 0.67 * land, 0.82 * blink, focused ? 0.28 : 0),
    );
    oval(0.28, -0.08, 1.83, 1.66, wind > 0.6 ? W : yellow);
    oval(1.06, 0.57 * lookY, focused ? 0.36 : 0.58, 1.42, K);
    oval(0.04, -0.89, 0.55, 0.42, W);
    if (strike > 0.35) {
      const pulse = heavy * 1.26 + volley * 1.55;
      oval(2.62, 0, 0.77 + strike + pulse, 0.61 + wind + pulse, lime);
      if (pulse > 0) {
        oval(4.2 + pulse, 0.37, pulse, pulse * 0.56, yellow);
        oval(5 + pulse * 2.4, -1, pulse * 0.55, pulse * 0.4, lime);
      }
    }
    pop();
    pop();
    pop();
  }
  function bugWing(x, y, r, a, b) {
    at(x, y, r, a, b);
    path(
      "M0 0L-6 -1L-14 -10L-22 -11Q-25 -21 -44 -28Q-21 -32 -9 -16L-5 -7Z",
      "#f1f6bddd",
      K,
      1.29,
    );
    fill(
      "M-4 -3L-15 -12L-20 -12L-21 -15L-25 -17L-32 -24L-22 -21L-19 -22L-13 -18Z",
      "#a6ce897e",
    );
    fill("M-16 -20L-29 -25L-39 -27Q-26 -28 -16 -20Z", W);
    line(
      "M-3 -3L-12 -13L-18 -18L-30 -24M-22 -11L-18 -18L-19 -23M-12 -13L-10 -16",
      "#608859",
      0.83,
    );
    pop();
  }
  function bugTail() {
    at(
      -9,
      3,
      -0.03 +
        0.1 * idle +
        0.21 * move +
        0.29 * strike +
        0.54 * heavy -
        0.32 * split +
        (special ? 0.84 * strike - 0.18 * volley : 0),
    );
    path("M4 -4L-6 -8L-14 -7L-22 -3L-25 3L-27 11L-21 13L-15 4L1 5Z", W);
    fill("M-21 3L-16 -1L-10 -1L-3 -6L-1 2L-12 5L-17 3L-22 11L-26 10Z", pale);
    fill(
      "M-6 -8L-2 -7L-6 5H-10Z M-17 -6L-13 -7L-17 5L-21 7Z M-24 1L-20 -1L-21 6L-27 9Z",
      K,
    );
    at(-25, 8, 0.24 * sin(t * 6.8) + 0.54 * wind - 0.5 * strike);
    path("M-1 -1L5 0L7 9L12 15L-2 10L-5 6Z", black);
    fill("M-2 2L3 3L5 9L1 7Z", slate);
    line("M-1 2L1 5", gray, 0.9);
    pop();
    pop();
  }
  function bugLeg(x, y, r, scale) {
    at(x, y, r, scale, scale);
    path("M-1 2L-10 6L-17 3L-23 .4L-20 7L-14 11L-7 10L2 5Z", leaf);
    fill("M-5 8L-14 9L-18 7L-20 4L-13 7Z", stem);
    at(-20, 4, 0.16 * idle - 0.16 * move);
    path("M-2 0L1 -1L5 7L4 14L1 24L-.8 15L.81 8Z", leaf);
    fill("M.85 2L3.65 7L2.86 13L2.11 8Z", lime);
    fill("M.9 11L4.42 10L1 24L-.8 15Z", stem);
    pop();
    pop();
  }
  function bugArm(x, y, r, scale) {
    at(x, y, r, scale, scale);
    path("M-2 0L1 -2L11 2L15 0L13 6L10 8L1 5Z", leaf);
    fill("M.1 .13L9.9 3L12.39 2.62L10 5L2 3Z", lime);
    at(
      12,
      4,
      -0.07 +
        0.1 * idle -
        0.81 * strike +
        0.45 * wind +
        0.6 * heavy -
        0.37 * split +
        (special ? 0.48 * strike - 0.44 * volley : 0),
    );
    path("M-2 0L2 -1L6 6L4 14L0 17L1 8Z", leaf);
    fill("M1 1L4.9 6L4 11L3 7Z", lime);
    fill("M1 7L2.46 9L1.94 14L5 11L3 16L0 17Z", stem);
    at(2, 15, 0.24 * idle + 0.15 * move);
    path("M-2 -1L2 -2L6 0L8 5L4 3L2 3L1 6L3 9L-1 8L-4 4L-3 1Z", black, K, 1.2);
    fill("M-2 .1L3 0L5 1.7L2 1L-1 3Z", gray);
    pop();
    pop();
    pop();
  }
  function lepidopterran() {
    w = 1.49;
    const scull = layered ? move * cos(gait) + 0.7 * air : 0,
      f = layered
        ? sin(t * 32 + 0.25 * move * sin(gait))
        : sin(t * (air ? 38 : 32)),
      crouch = combo || special ? -wind * 4.37 : wind * 1.93,
      sweep = special ? strike : 0,
      pitch = heavy * 0.23 - split * 0.12 + sweep * 0.18 - volley * 0.16,
      beat = 0.29 * heavy + sweep * 0.41 - 0.21 * volley;
    at(
      2 + strike * 2.8 - 4 * wind + 2.7 * heavy - 4 * volley,
      -32 +
        1.27 * sin(t * 6.2) +
        crouch -
        1.3 * jump -
        5 * heavy -
        11 * sweep -
        4 * split,
      0.16 * move -
        0.16 * jump +
        0.14 * fall -
        0.15 * wind +
        0.11 * strike +
        pitch -
        0.27 * hurt,
    );
    bugWing(-1, -6, 0.16 + 0.33 * f - 0.1 * move + beat, 0.68, 0.63);
    bugTail();
    bugLeg(0, 0, -0.2 + 0.28 * scull + sin(t * 7) * 0.12, 0.83);
    bugArm(
      7,
      -1,
      -0.55 +
        0.17 * idle -
        0.32 * strike +
        0.35 * heavy -
        0.27 * split -
        0.3 * sweep,
      0.95,
    );
    stalk(9, -7, -0.74 + 0.64 * strike + 0.08 * idle, 13, false);
    stalk(10, -2, 0.59 - 0.66 * strike + 0.1 * sin(t * 4), 14, false);
    // Ribbed oval suit, head shield, and hooked mandibles.
    path("M-15 1L-13 -8L-4 -13L9 -11L15 -2L12 7L6 11L-5 11Z", W);
    fill("M-13 -5L-4 -9L-9 -1L-3 5L6 8L11 4L8 9L5 10L-4 10L-13 2Z", pale);
    fill("M-9 -10L-4 -11L-5 0L.5 6L6 11L2 11L-6 6L-10 1Z", K);
    bugWing(
      -6,
      -9,
      -0.12 + 0.28 * f - 0.11 * move - beat * 0.64,
      0.88,
      0.69 + f * 0.07,
    );
    bugLeg(-5, -1, 0.1 - 0.28 * scull - 0.13 * sin(t * 7), 1);
    at(8, -5, -0.06 + 0.13 * strike - pitch * 0.7 + volley * 0.18);
    path("M-4 -3L-7 -9L-2 -8L2 -15L3 -7L9 -9L8 -1Z", leaf);
    fill("M-2 -6L1 -12L1 -6Z", lime);
    path("M-9 0Q-11 -11 0 -11Q10 -12 12 -2L10 7L4 13L-3 10L-9 5Z", black);
    fill("M-8 -3L-5 -8L1 -10L7 -8L3 -7L-1 -4L-4 6L-7 3Z", slate);
    line("M-5 -5L-3 -7L.2 -8", gray, 0.93);
    at(3, 7, 0.3 * strike - 0.17 * wind - 0.25 * hurt + 0.14 * lookY);
    path("M-4 1L3 3L8 -2L7 3L3 4L4 8L-1 5Z", leaf, K, 1.2);
    pop();
    disc(6, -2.6, 5.58, 0.79, 0.03);
    pop();
    stalk(1, -9, -0.92 + 0.62 * strike + 0.06 * idle, 12, true);
    stalk(1, -3, 0.53 - 0.4 * strike + 0.13 * idle, 12.1, true);
    bugArm(
      -7,
      0,
      0.34 +
        0.14 * sin(t * 8) +
        move * 0.43 +
        0.18 * scull * (1 - shotEase) -
        0.17 * jump +
        0.44 * split +
        0.51 * heavy +
        sweep * 0.92 -
        volley * 0.26,
      0.9,
    );
    if (special && sweep > 0.07) {
      c.save();
      c.globalAlpha *= sweep;
      for (let i = 0; i < 4; i++) {
        const z = (q * 8.33 + i * 0.25) % 1;
        const r = (1 - z) * 2.5;
        at(
          25 + z * 9,
          -6 + (i - 1.5) * (3 + 3 * z) + sin(q * 26) * 1.8,
          0.29 * (i - 1.5),
        );
        oval(0, 0, 1.67 * r, r, "#bef838");
        oval(-r * 0.46, -r * 0.37, r * 0.79, r * 0.36, W);
        pop();
      }
      c.restore();
    }
    pop();
  }
  function fishLeg(x, y, side) {
    const phase = gait + (side === 1 ? 0 : PI),
      step = cos(phase) * move,
      lift = footLift(phase) * move;
    const kx = x + 3 + side * 2 + step * 8,
      ky = y + 9 - lift * 3 - air * 5,
      fx =
        9 * side * (1 - move * 0.58) +
        step * (layered ? 14.64 : 15) -
        side * air * 4 -
        5 * jump,
      fy = -4 - lift * 8 - air * (side < 0 ? 9 : 3);
    link(x, y, kx, ky);
    path("M-2 -3L4 -5L10 -3L12 2L8 4L2 5L-2 3Z", black);
    fill("M-1 1L1 3L7 2L11 .53L9 3L5 4L1 4Z", slate);
    line("M.32 -3L4 -3.6L9 -2", fin, 1.18);
    pop();
    link(kx, ky, fx, fy);
    path("M-1 -3L4 -4L10 -2L10 2L4 4L-1 3Z", black);
    fill("M2 -.22L7 .44L9 1.46L5 3L.52 2Z", slate);
    path("M4 2L1 7L5 5L8 7L9 2Z", fin, K, 1.05);
    line("M2 -2.3L7 -1.6", lime, 1);
    pop();
    at(fx, fy, 0.35 * lift + 0.31 * air);
    path("M-2 -1Q1 -3 4 -1L10 3L8 4L4 3L2 4L-3 3Z", mint);
    fill("M-2 1L3 1L4.6 2.8L1 2.9L-2 2.44Z", sea);
    fill("M4 2L9 2L12 4L7 3.7L7 4.46L3 3Z", K);
    pop();
  }
  function fishHand(x, y, turn, scale) {
    at(x, y, turn, scale, scale);
    path(
      "M-2 -2L2 -4L6 -5L9 -3L5 -2L4 -.12L8 1L10 4L7 3L4 2L2 1L2 4L4 7L.3 6L-3 1Z",
      mint,
      K,
      1.18,
    );
    fill("M-1 0L1 1L2 5L1 5L-2 1Z M4 -.45L5 -3L8 -3L5 -2Z", sea);
    fill(
      "M6 -5L9 -4L12 -.27L8 -2L7 -3Z M7 1L10 2L11 7L8 4Z M1 5L5 6L6 10L3 7Z",
      K,
    );
    pop();
  }
  function fishArm(x, y, near) {
    const side = near ? -1 : 1,
      step = 0.79 * (1 - 0.6 * shotEase) * side * move * cos(gait);
    let ex = x + side * 9 - step * 7 - strike * 5,
      ey = y + 7 + idle * 1.25 - 3 * air - 3.8 * wind + 2 * step,
      fx = ex + 4.5 + side * 4.3 - step * 9 - strike * 6,
      fy = ey + 11.7 - 4 * abs(step) - 6.5 * air + 1.12 * idle - 4.52 * wind;
    const sweep = smooth((q - 0.185) / 0.34);
    if (combo === 2) {
      const rake = near ? split : split * 0.56;
      ex = mix(ex, x + (near ? 13 : 4), rake);
      ey = mix(ey, y + 3 + (near ? -5 + 12 * sweep : 3), rake);
      fx = mix(fx, x + (near ? 30 : 5), rake);
      fy = mix(fy, y + (near ? -5 + 20 * sweep : 12), rake);
    } else if (special || combo === 3) {
      const force = special ? strike : heavy;
      ex = mix(ex, x + side * 14 + volley * 4, force);
      ey = mix(ey, y + (special ? 2 : -5), force);
      fx = mix(fx, x + side * (special ? 20 : 23) + volley * 11, force);
      fy = mix(fy, y + (special ? 14 : 3) + volley * 3, force);
    }
    link(x, y, ex, ey);
    path("M-3 -2L.3 -5L6 -3L10 -2L12 2L7 3L2 4L-3 2Z", mint);
    fill("M-2 .5L4 2L8 1L11 .33L9 2L3 3L-1 2Z", sea);
    oval(4, -1.58, 0.75, 0.51, cold);
    oval(6, -1, 0.65, 0.48, cold);
    pop();
    link(ex, ey, fx, fy);
    path("M0 -2L4 -3.6L10 -2L11 2L6 3.21L1 3L-2 .71Z", black);
    fill("M-.86 .71L2 -3L4 -3L4 3L1 2.56Z", mint);
    fill("M4 -.69L7 -1.68L9 .54L5 2Z", slate);
    at(0, 0, 0, 1, near ? 1 : -1);
    path("M1 2L-2 9Q5 7 9 2L10 5L11 1L6 2Z", fin, K, 1.03);
    fill("M.16 7L3 3L6 3L3 6Z", lime);
    line("M2 3L.15 6M5 3L3.08 5", cold, 0.66);
    pop();
    pop();
    const turn = mix(
      0.58 + step * 0.38 + 0.55 * strike,
      -0.61 + sweep * 0.99,
      split,
    );
    fishHand(fx, fy, turn, near ? 1 : 0.93);
    if (near && combo === 2 && q > 0.18 && q < 0.58) {
      at(x + 41, y + 2, 0, 1, 1);
      c.globalAlpha *= smooth((q - 0.18) / 0.094) * smooth((0.58 - q) / 0.18);
      for (let j = 0; j < 3; j++) {
        at(4 * j, -2 * j);
        fill("M0 -16 Q16 -4 0 19 Q10 -3 0 -16", j === 1 ? W : "#84ffee");
        pop();
      }
      pop();
    }
  }
  function maw(open) {
    // Jaws hinge independently at the rear of the skull. They snap shut on impact.
    at(0, 0, lookY * 0.18, 1 + strike * 0.34 + open * 0.13, 1 + open * 0.14);
    path("M-4 -1L10 -6L18 -2L14 5L8 9L-3 5Z", "#491939", K, 1.3);
    fill("M1 4L3 2L8 1L14 2L10 6L2 6Z", "#e24463");
    at(-4, 0, 0.06 + open * 0.65);
    path("M0 0L6 -1L12 2L22 -.5L22 4L17 8L7 9L1 5Z", mint);
    fill("M1 2L7 6L16 5L21 3L16 7L8 8L3 6Z", sea);
    path(
      "M2 1L3 -2L6 1L8 -2L10 1L13 -2L15 .4L18 -3L19 .12L22 -2L22 2L15 4L9 4Z",
      W,
      K,
      1.02,
    );
    pop();
    at(-4, 0, -open * 0.4);
    path(
      "M-6 -6L-11 -12L-3 -12L-1 -17L4 -12L9 -11L17 -10L22 -6L24 -1L22 2L18 .19L14 2L10 .13L4 2L1 .5L-1 4L-6 2Z",
      mint,
    );
    fill("M-9 -11L-4 -10L-.98 -14L2 -12L-2 -8L-7 -7Z", sea);
    fill("M-5 -6L1 -9L-.05 -3L4 -.3L1 .01L-1 3L-5 1Z", sea);
    fill("M3 -8L8 -11L15 -10L19 -7L16 -8L10 -8L8 -6Z", W);
    line("M-3 -1L-2.15 -4M-1.14 -1L-.2 -4", cold, 0.78);
    const blink = max(0, 1 - abs((t % 3.97) - 3.02) * 12);
    const lid =
      1 -
      max(
        0.93 * hurt,
        0.89 * blink,
        0.48 * land,
        weak ? 0.36 : 0,
        focused ? 0.27 : 0,
      );
    at(0, -4 + 0.4 * lookY, 0, 1, lid);
    path("M3 -3L11 0Q8 4.2 5 1Z", strike > 0.31 ? yellow : lime, K, 1.1);
    path("M17 -1L20 -2L20 0L18 1Z", lime, K, 0.86);
    oval(8, 0.25 * lookY, focused ? 0.51 : 0.78, 1.44, K);
    pop();
    if (lid < 0.26) line("M4 -5L10 -3.8L6 -3M17 -3.96L20 -4.88", K, 0.89);
    path(
      "M1 -.93L5 .27L8 -.12L12 .72L17 -.15L22 -.9L21 2L19 1L17 3L14 1L12 3.25L9 .94L7 2.9L5 1L4 2.37Z",
      W,
      K,
      1,
    );
    // Lure follows the crown, independent of the jaw recoil.
    at(6, -10, 0.19 * sin(t * 4.98) - strike * 0.13);
    line("M0 0Q-3 -13 8 -8L12 -5", K, 2.56);
    line("M0 0Q-3 -13 8 -8L12 -5", fin, 1.01);
    oval(
      12,
      -5,
      2.5 + strike,
      2.6 + strike,
      hurt > 0.4 ? sea : focused ? W : yellow,
      K,
      0.97,
    );
    oval(11.56, -5.7, 0.89, 0.85, W);
    pop();
    pop();
    pop();
  }
  function piscciss() {
    w = 1.44;
    // Strike low, high and straight ahead as each bite lands.
    const pitch = special
        ? smooth(1 - abs(q - 0.4) / 0.155) * 0.14 -
          smooth(1 - abs(q - 0.57) / 0.15) * 0.18
        : 0,
      snap = special ? volley : heavy,
      x = move * 2 + strike * 6 - 2 * wind - 2 * hurt + snap * 4.73,
      y =
        -24 +
        2.8 * land -
        2 * apex +
        idle * 0.6 +
        move * sin(2 * gait) * 1.54 +
        wind * 2.2 +
        2.5 * heavy +
        1.36 * snap,
      open = special
        ? (0.18 + 0.82 * strike) * (1 - 0.96 * volley) * smooth((1 - q) / 0.19)
        : combo === 2
          ? 0.09 + 0.26 * split
          : combo === 3
            ? smooth(q / 0.16) * smooth((0.316 - q) / 0.115) * 1.12
            : s === "attack"
              ? max(0, sin(PI * min(1, q / 0.376)))
              : 0.055 +
                0.045 * idle +
                0.4 * hurt +
                (focused ? 0.18 : 0) +
                (weak ? 0.11 * (1 + sin(9 * t)) : 0);
    fishLeg(x + 3, y, 1);
    fishLeg(x - 3, y, -1);
    fishArm(x + 10, y - 14, false);
    at(
      x,
      y,
      0.07 * move +
        0.08 * strike -
        0.07 * wind -
        0.27 * hurt +
        0.15 * heavy +
        0.21 * split -
        0.15 * snap,
    );
    path("M-9 -5L7 -4L10 1L6 7L-5 7L-10 4Z", black);
    path(
      "M-8 -.16L-10 -8L-15 -14L-17 -19L-10 -25L0 -25L7 -23L15 -26L20 -19L15 -13L11 -9L8 -1L4 1Z",
      mint,
    );
    fill("M-15 -19L-8 -12L1 -11L11 -14L7 -8L7 -4L-5 -3L-8 -7Z", sea);
    fill(
      "M-16 -20L-11 -25L-2 -23L5 -16L12 -23L15 -25L19 -20L15 -19L8 -12L-4 -12L-11 -19Z",
      K,
    );
    fill("M-13 -20L-10 -23L-3 -21L-2 -19L-7 -20Z", slate);
    line("M-7 -9L-.2 -7L7 -9M1 -7L1 -3M-5 -6L-3 -4", cold, 0.87);
    path("M-9 -2L1 -.91L9 -3L8 1L1 2L-8 1Z", black, K, 0.93);
    line("M-7 .12H8", lime, 0.84);
    disc(2, 0.45, 3.62, 0.95, 0.08);
    at(
      1 + strike * 4,
      -20,
      -0.06 - 0.25 * strike,
      1 + 0.44 * strike,
      1 - 0.12 * strike,
    );
    path("M-6 -1Q-5 -6 2 -7L6 -7L12 -5L10 1L6 6L1 5Z", mint);
    fill("M-5 -2L-2 -5L4 -6L8 -4L1 -1Z", sea);
    line("M-4 -3L1 1L8 2M-3 -4.3L2 -2L7 -.88", cold, 0.89);
    pop();
    at(
      6 + strike * 11 + 3 * open - split * 12 + snap * 5,
      -23 + strike * 0.8 + idle * 0.45 - split * 3 + heavy * 4,
      -0.07 + 0.05 * move + 0.07 * strike - 0.22 * split + 0.19 * snap + pitch,
    );
    maw(open);
    pop();
    pop();
    fishArm(x - 10, y - 17, true);
    if (special && strike > 0.02) {
      at(x + 4, y - 15);
      c.globalAlpha *= strike;
      for (let i = 0; i < 7; i++) {
        const cycle = (q * 4.3 + i * 0.42) % 1;
        at(32 - 67 * cycle, 17 + 3 * (i % 3) - 18 * cycle, -1.5 + cycle * 0.8);
        const r = (1 - cycle) * (0.8 + (i % 3));
        oval(0, 0, r, r * 1.62, "#69ffffb8");
        oval(0, -r * 0.6, r * 0.41, r * 0.56, W);
        pop();
      }
      pop();
    }
  }
  window.paintSetB = function (ctx, id, seconds, state, progress = 0, motion) {
    if (id < 9 || id > 11) return false;
    c = ctx;
    t = seconds;
    s = state;
    q = min(1, max(0, progress || 0));
    idle = sin(t * 5.38);
    const locomotion = motion?.state || s;
    layered = !!motion;
    gait = Number.isFinite(motion?.phase)
      ? motion.phase
      : t * (id === 9 ? 16 : id === 10 ? 7 : 13);
    const pace = min(1, max(0, motion?.speed ?? 1));
    move = locomotion === "move" ? pace : 0;
    land = motion?.landing || 0;
    focused = !!motion?.alert;
    weak = (motion?.hp ?? 100) <= 30;
    lookY = motion?.lookY || 0;
    const flight = min(1, max(0, motion?.airQ ?? 0));
    const ease = flight * flight * (3 - 2 * flight);
    apex = motion?.apex ?? (locomotion === "jump" && layered ? ease : 0);
    jump = locomotion === "jump" ? 1 - apex : 0;
    fall = locomotion === "fall" ? 1 - apex : 0;
    air =
      layered && (locomotion === "jump" || locomotion === "fall")
        ? 0.92 +
          0.31 * apex -
          0.35 * jump * (1 - ease) -
          0.55 * fall * ease +
          0.08 * sin(t * 9)
        : jump + fall;
    hurt = s === "hurt" ? sin(PI * q) : 0;
    wind = s === "attack" ? sin(PI * min(1, q / 0.285)) : 0;
    strike =
      s === "attack"
        ? sin(PI * Math.pow(max(0, (q - 0.125) / 0.875), 0.55))
        : 0;
    special = s === "attack" && !!motion?.special;
    combo = s === "attack" && !special ? motion?.combo || 0 : 0;
    volley = 0;
    if (special) {
      wind = sin(PI * min(1, q / 0.39));
      strike = smooth((q - 0.16) / 0.24) * smooth((1 - q) / 0.22);
      if (id === 10) volley = beats(4, 0.12, 0.084);
      if (id === 11) volley = beats(3, 0.17, 0.104);
    }
    split = combo === 2 ? strike : 0;
    heavy = combo === 3 ? strike : 0;
    shotEase = layered ? max(wind, strike) : 0;
    c.save();
    if (land) c.scale(1 + 0.034 * land, 1 - 0.067 * land);
    c.lineCap = "round";
    c.lineJoin = "round";
    if (hurt) c.transform(1, 0, hurt * 0.069, 1 - hurt * 0.084, 0, 0);
    if (id === 9) galvan();
    else if (id === 10) lepidopterran();
    else piscciss();
    c.restore();
    c = null;
    return true;
  };
})();
