// Savage Pursuit — articulated Vulpimancer and Florauna models.
(function () {
  "use strict";
  const K = "#0b0d19",
    gray = "#7e91a8",
    pale = "#bdcfdf",
    sheen = "#d8f0f9",
    W = "#fbffff";
  const { PI, cos, sin, max, min, abs, hypot, atan2 } = Math;
  const paths = new Map();
  let gait, layered, shotEase, land, apex;
  function footLift(angle) {
    return max(0, (layered ? -1 : 1) * sin(angle));
  }
  let c, t, s, q, w, move, jump, fall, air, strike, wind, hurt, idle;
  let focused, weak, lookY, moveId, recoil, reach;
  const smooth = (v) => (v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v));
  const mix = (a, b, weight) => a + (b - a) * weight;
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
  const orange = "#ff8616",
    sun = "#ffb236",
    rust = "#ce4916",
    shadow = "#91312b",
    claw = "#685054",
    ivory = "#fff2cf",
    jade = "#2e9052",
    g1 = "#78be36",
    g2 = "#b9ed6e",
    g3 = "#11513e",
    g4 = "#093333",
    cream = "#dcffc0",
    cyan = "#53ffdb";
  function talons(x, y, r, near, front) {
    const size = (near ? 1 : 0.89) * (front ? 1 : 0.79);
    at(x, y, r, size, size);
    path(
      "M-4 -3L2 -5L6 -1L9 0L12 3L9 5L6 4L3 5L0 4L-5 4L-7 2Z",
      near ? orange : rust,
    );
    fill("M-5 1L-2 -1L4 1L7 .3L11 4H-4Z", near ? rust : shadow);
    fill("M-2 -3L2 -4L5 -1L.91 -1Z", near ? sun : orange);
    for (let i = 0; i < 3; i++) {
      at(-3 + i * 6, 0.97 + (i === 1 ? 0.43 : 0), i * 0.09 - 0.12);
      path("M0 1L1 -1L4 0L5 4L2 2L1 3L-1 4Z", claw, K, 1.06);
      fill("M.4 1L1.3 -.42L3.3 .45L1.6 .29Z", pale);
      pop();
    }
    pop();
  }
  function rearLeg(x, y, near) {
    const brace = moveId === 4 ? strike : layered && !air ? 0 : strike,
      a = gait + (near ? 0 : PI) + 0.83,
      lift = footLift(a) * move,
      step = cos(a) * move;
    const kneeX = x + 5 + step * 6 + air * 2,
      kneeY = y + 8 - lift * 4 - air * 3;
    const heelX = kneeX - 11 + step * 6 - brace * 8,
      heelY = kneeY + 6 - lift * 2 + air - (moveId === 4 ? 6 * brace : 0);
    const fx =
        (near ? -33 : -18) +
        step * (layered ? 16.71 : 13) -
        9 * brace -
        7 * jump,
      fy =
        -5 - lift * 8 - air * (near ? 6 : 3) - brace * (moveId === 4 ? 16 : 5);
    link(kneeX, kneeY, heelX, heelY);
    path("M-2 -3L5 -3L11 -2L12 3L6 3L-2 4Z", near ? orange : rust);
    fill("M0 2L6 1L10 -1L10 2L4 2Z", rust);
    pop();
    limb(heelX, heelY, fx, fy, 4.42, near ? orange : rust, K, 1.42);
    link(x, y, kneeX, kneeY);
    path(
      "M-6 -5Q2 -11 8 -5L13 -3L15 3L10 6L5 5L-1 9L0 6L-5 7L-4 4L-8 5Z",
      near ? orange : rust,
    );
    fill(
      "M-3 4L2 0L8 2L14 0L13 3L10 5L5 4L0 6L1 4L-3 5Z",
      near ? rust : shadow,
    );
    fill("M-4 -4L0 -6L6 -5L-1 -3L-4 1Z", near ? sun : orange);
    line("M0 1L-2 3M2 1L1 3", shadow, 0.85);
    pop();
    talons(fx, fy, 0.27 * lift + 0.25 * air, near, false);
  }
  function foreLeg(x, y, near) {
    const a = gait + (near ? PI : 0),
      swing = move * (near ? 1 - 0.9 * shotEase : 1),
      step = cos(a) * swing,
      lift = footLift(a) * swing;
    const slash = near
        ? strike * (1 - 0.85 * wind)
        : layered && !air
          ? 0
          : 0.12 * strike,
      raise = near ? wind : layered && !air ? 0 : wind * 0.3;
    let ex = x + (near ? -2 : 10) + step * 9 + slash * 17 - raise * 7 + air * 5,
      ey = y + 13 - 4 * lift - 2 * slash - 1.6 * raise + air;
    let fx =
        (near ? 14 : 27) +
        step * (layered ? 16.71 : 15) +
        44 * slash -
        8 * raise +
        10 * jump +
        fall * 6,
      fy =
        -6.4 -
        8 * lift -
        air * (near ? 7 : 4) -
        slash * (17 - 24 * (q - 0.32)) -
        raise * 4;
    let rake = 0;
    if (moveId) {
      // The claws strike in alternating planes. Only the leaping special
      // releases both rear feet. Ordinary strikes retain a planted limb.
      let weight = strike;
      let u, v, elbow;
      const follow = smooth((q - 0.23) / 0.41);
      if (moveId === 1) {
        weight = near ? strike : 0;
        u = 54;
        v = -32 + 21 * follow;
        elbow = 10;
        rake = 0.8;
      } else if (moveId === 2) {
        u = near ? 21 : 58;
        v = near ? -7 : -21;
        elbow = 8;
        rake = near ? 0 : 0.43;
        if (near && !air) weight *= 1 - move * 0.42;
      } else if (moveId === 3) {
        u = 55;
        v = near ? -14 - 15 * follow : -41 + 24 * follow;
        elbow = near ? 13 : 4;
        rake = 0.87;
      } else {
        u = (near ? 56 : 61) - 8 * recoil;
        v = (near ? -20 : -38) + 6 * recoil;
        elbow = near ? 16 : 6;
        rake = 1;
      }
      if (moveId !== 1 && near) {
        // Start blends from the unextended gait, before the default
        // swipe. Avoid overextending the forearm twice on recovery.
        fx -= 44 * slash;
        fy += slash * (17 - 24 * (q - 0.32));
        ex -= slash * 17;
        ey += slash * 2;
      }
      const lift = (near ? -1 : 1) * wind;
      fx = mix(fx, u, weight) + lift * 4;
      fy =
        mix(fy, v - 3 * air, weight) -
        (near ? (moveId === 2 ? 3 : moveId === 3 ? 8 : 13) : 5) * wind;
      ex = mix(ex, (u + x) * 0.5 - 5, weight);
      ey = mix(ey, (v + y) * 0.5 + elbow, weight) - (near ? 6 : 1) * wind;
      rake *= weight;
    }
    link(x, y, ex, ey);
    path(
      "M-4 -5L2 -8L8 -5L11 -3L13 4L8 7L3 7L-2 9L-2 6L-5 5Z",
      near ? orange : rust,
    );
    fill("M1 .5L5 1L10 -3L12 3L7 6L2 5L-.8 7Z", near ? rust : shadow);
    fill("M-.5 -4L6 -5.5L8 -4L4 -3Z", near ? sun : orange);
    pop();
    link(ex, ey, fx, fy);
    path(
      "M-2 -5L3 -6L8 -4L10 -3L11 3.6L6 4.5L3 7L3 5L0 8L-.3 5L-3 7L-4 2Z",
      near ? orange : rust,
      K,
      1.22,
    );
    fill(
      "M-3 2L-1 3L-1 .5L2 3L1.8 .7L5 2L4.8 .74L9 1L10.5 3L6 3.8L3 5L3 4L.4 6L.1 4L-2 5Z",
      near ? rust : shadow,
    );
    fill("M-1 -3L1 -5L4 -4L8 -2L3 -2.6L5 -.9Z", near ? sun : orange);
    line("M1 2.5L-.8 -.2M3.7 2L2 .03M6.0 2L4.6 .51", shadow, 0.78);
    pop();
    talons(
      fx,
      fy,
      0.26 * lift +
        0.28 * air -
        (moveId ? 0.56 * rake : 0.48 * slash) +
        raise * 0.3,
      near,
      true,
    );
    if (rake > 0.03) {
      const up = moveId === 3 && near;
      const trailing = moveId === 4;
      at(
        fx + 9,
        fy + (trailing ? 2 : -3),
        trailing ? -0.19 : up ? 0.62 : -0.34,
        rake,
        up ? -rake : rake,
      );
      for (let i = 0; i < 3; i++) {
        at(3 * i, -2 * i, 0, 1 - 0.13 * i, 1 - 0.11 * i);
        const arc = trailing
          ? "M-25 -3Q-5 -3 8 -2L9 0Q-4 -1 -25 -3Z"
          : "M-14 -26Q7 -14 7 -1L10 1Q10 -13 -14 -26Z";
        fill(arc, i === 1 ? ivory : sun);
        pop();
      }
      pop();
    }
    if (near) {
      at(x, y, -0.22 + 0.22 * step - 0.42 * slash);
      path("M-8 -6L-4 -11L5 -9L9 -4L7 2L3 5L-7 3Z", K);
      fill("M-7 -1L5 1L8 -2L7 2L3 4L-7 2Z", W);
      disc(0, -4.5, 5.86, 0.94, 0.09);
      pop();
    }
  }
  function snarl() {
    const open =
      0.049 * (1 + idle) +
      strike * 0.31 +
      0.2 * wind +
      (moveId === 3
        ? 0.51 * wind - 0.3 * recoil
        : moveId === 4
          ? 0.34 * strike
          : moveId === 2
            ? 0.18 * strike
            : 0) +
      0.13 * air +
      0.45 * hurt +
      (focused ? 0.17 * (1 - strike) : 0) +
      (weak ? 0.12 * (1 + sin(11 * t)) : 0);
    // The folded sensory slits and quills replace eyes on a Vulpimancer.
    path(
      "M-13 1L-15 -7L-10 -6L-11 -10L-8 -10L-10 -15L-5 -12L-6 -16L0 -12L-1 -17L4 -13Q12 -11 15 -5L17 2L11 6L3 9L-7 6Z",
      orange,
    );
    fill("M-13 -5L-7 -2L-8 -7L-2 -4L4 3L15 1L7 7L-7 6L-11 3Z", rust);
    fill("M-6 -9L-.6 -11L2 -10L2 -12L7 -10L10 -8L7 -8L12 -5L5 -7L-1 -6Z", sun);
    // The folds fan outward when tracking a scent, then flatten on impact.
    const flare = max(strike, wind, focused ? 0.81 : 0) * (1 - hurt);
    at(-3, 1, 0.31 * hurt - 0.18 * flare, 1 + 0.24 * flare, 1 - 0.61 * hurt);
    line(
      "M-5 -2L-2 1L-2 5M-2 -3L1 0L1 4M1 -4L4 -1L4 2",
      shadow,
      1 + 0.68 * flare,
    );
    if (flare > 0.36)
      line(
        "M-3.1 -.04L-2 1L-2 3M.24 -.58L1 .12L1 2M3 -2L4 -1L4 .56",
        sun,
        0.66,
      );
    pop();
    at(2, 2, 0.17 + open);
    path("M-1 -1L15 -3L17 .5L15 6L11 6L12 9L8 7L6 10L4 7L1 8L-2 3Z", orange);
    fill("M0 3L7 3L14 2L13 5L9 5L10 7L6 5L5 8L4 5Z", rust);
    path("M1 0L15 -1L14 4L2 4Z", K, K, 0.92);
    fill("M2 1L4 -1L6 2L10 2L13 -.5L14 3H3Z", ivory);
    pop();
    c.beginPath();
    c.moveTo(1, 1);
    c.lineTo(16, -1);
    c.lineTo(2 + 14 * cos(0.17 + open), 2 + 14 * sin(0.17 + open));
    c.lineTo(5, 5);
    c.closePath();
    c.fillStyle = "#281227";
    c.fill();
    if (open > 0.23) {
      at(4, 3.84, 0.07 + open * 0.57, 1 + (weak ? 0.19 : 0), 1);
      fill("M0 0L2 -1L5 -1L9 .5L8 2L3 2Z", "#d43b4f");
      pop();
    }
    at(1, 1, -0.115 * flare + 0.12 * hurt);
    c.translate(-1, -1);
    path(
      "M1 2L4 -3L13 -2L17 -4L18 0L16 4L14 1L12 4L10 1L7 3L6 0L4 2L3 1Z",
      ivory,
      K,
      1.26,
    );
    fill("M2 1L4 -3L13 -2L17 -4L17 -2L13 -.3L5 -1Z", K);
    line("M2 -4L6 -3L12 -3L15 -5", rust, 0.87);
    if (flare > 0.2) line("M4 -6L8 -5L12 -5L14 -6", shadow, 1.17);
    pop();
  }
  function vulpimancer() {
    w = 1.64;
    const blitz = moveId === 4,
      maul = moveId === 3,
      lunge = moveId === 2;
    const x =
        (blitz ? 13 : lunge ? 15 : 8) * strike -
        (blitz ? 11 : 4) * wind -
        hurt * 3 -
        3 * recoil,
      y =
        -29 +
        3 * land -
        2.5 * apex +
        idle * 0.95 +
        move * 2.25 * sin(2 * gait) +
        wind * (blitz ? 8 : maul ? -4 : 3) -
        strike * (blitz ? 10 : lunge ? -2 : maul ? 7 : 3) +
        (maul ? 1.8 : 4) * recoil -
        jump * 2 +
        hurt * 3;
    rearLeg(x - 16, y + 6, false);
    foreLeg(x + 12, y - 2, false);
    at(
      x,
      y,
      -0.12 * jump +
        0.09 * fall +
        hurt * 0.14 +
        (blitz ? -0.16 : lunge ? 0.11 : maul ? 0.08 : 0) * strike,
    );
    path(
      "M-31 11L-29 3L-24 -2L-26 -5L-16 -4L-17 -7L-11 -7L-12 -10L-4 -11L-6 -14L4 -13L2 -16L12 -13L18 -13L25 -3L21 10L12 15L-3 12L-11 9L-21 13Z",
      orange,
    );
    fill(
      "M-28 5L-20 1L-14 4L-11 1L-6 4L-3 1L-2 7L6 5L14 7L23 -1L20 8L12 14L2 12L-11 8L-20 12L-29 10Z",
      rust,
    );
    fill(
      "M-17 -3L-11 -5L-12 -7L-6 -6L-9 -10L0 -8L-3 -13L6 -11L6 -14L14 -10L7 -10L5 -7L-3 -7L-6 -3Z",
      sun,
    );
    line("M-12 2L-16 .5M-7 .2L-10 -1M-2 -4L-5 -5", shadow, 0.85);
    pop();
    rearLeg(x - 23, y + 6, true);
    at(
      x + 22.8 + 1.4 * idle + (lunge || maul ? 6 : 2) * strike,
      y -
        5 +
        idle * 0.48 +
        hurt +
        (maul ? 2 * recoil - 6 * wind : blitz ? -3 * strike : 0),
      -0.09 * idle -
        0.15 * jump -
        (maul ? 0.25 - 0.64 * recoil : lunge ? -0.21 : 0.17) * strike +
        0.14 * fall +
        0.33 * lookY -
        0.43 * hurt +
        0.18 * land +
        (weak ? 0.13 : 0),
    );
    snarl();
    pop();
    foreLeg(x + 3, y - 2, true);
  }
  // Five independently planted tendrils. Each stroke follows the same moving
  // centreline so the bark and vein highlights cannot slip off the silhouette.
  function root(x, y, i) {
    const side = i % 2 ? -1 : 1,
      deep = i < 2,
      phase = 2.47 * i,
      step = gait + phase,
      stride = move * cos(step),
      lift = move * footLift(step),
      wave = sin(t * 4.75 + phase),
      spread = (i === 4 ? 6 : i === 1 ? 22 : i === 0 ? 16 : 18) * side,
      toe =
        spread +
        stride * (layered ? 17.19 : 14) +
        (layered && !air ? 0 : wave * 1.5 + strike * side * 2) -
        air * 8 +
        fall * side * 5,
      ty = -1.5 - lift * 6 - air * (5 + 3 * cos(phase)),
      ax = x + side * 2,
      ay = y - 1.4;
    const bx = spread * 0.65 + stride * 8 + wave * 2.4 + side * 4 - strike * 2,
      by = y + 11 + wave * 3 - lift * 4,
      dx = toe - side * (2 + 4 * sin(t * 4 + phase)),
      dy = ty - 7 + wave * 2;
    c.beginPath();
    c.moveTo(ax, ay);
    c.bezierCurveTo(ax - 4 * side, ay + 8, bx - side * 7, by + 13, bx, by);
    c.bezierCurveTo(bx + side * 5, by - 7, dx + 3 * side, dy, dx, dy + 2);
    const weight = deep ? 3.45 : 4.84;
    c.lineWidth = weight + 2.57;
    c.strokeStyle = K;
    c.stroke();
    c.lineWidth = weight;
    c.strokeStyle = deep ? g3 : jade;
    c.stroke();
    c.lineWidth = weight * 0.51;
    c.strokeStyle = deep ? jade : g1;
    c.stroke();
    if (!deep) {
      c.lineWidth = 0.76;
      c.strokeStyle = g2;
      c.stroke();
    }
    c.beginPath();
    c.moveTo(dx, dy + 1);
    c.quadraticCurveTo(dx - side * 3, ty + 1, toe, ty);
    c.lineWidth = 3.93;
    c.strokeStyle = K;
    c.stroke();
    c.lineWidth = 1.54;
    c.strokeStyle = deep ? jade : g1;
    c.stroke();
    at(bx, by, 0.2 * wave, side, 1);
    path("M1 .91L5 -2L3 3L.15 4Z", deep ? jade : g1, K, 0.88);
    pop();
  }
  function eye(x, y, a, b, blink) {
    at(x, y, 0, a, b);
    oval(0, 0, 1.2, 1.18, g3, K, 0.25);
    const focus = focused ? 0.37 * (1 - strike) : 0;
    c.rotate(0.19 * lookY + focus * 0.41);
    c.scale(
      1,
      1 - max(0.89 * blink, 0.87 * hurt, 0.57 * land, weak ? 0.42 : 0, focus),
    );
    oval(0.1, 0, 1, 1, cyan, K, 0.2);
    fill("M-.79 .24L-.45 .34L.19 .69L.9 .3Q.1 1.53 -.79 .24Z", "#00ba95");
    oval(
      0.28,
      0.33 * lookY,
      0.27 + strike * 0.17 - 0.24 * focus,
      0.83 - 0.19 * Math.abs(lookY),
      K,
    );
    oval(-0.18, -0.43, 0.26, 0.22, W);
    pop();
  }
  function vineHand(x, y, angle, near) {
    at(x, y, angle, near ? 1 : 0.86, near ? 1 : 0.86);
    path(
      "M-2 -1L-2 -3L1 -2L5 -4L8 -3L6 -2L4 -1L3 1L8 2L10 5L6 4L8 7L5 6L2 4L2 7L0 6L-1 2Z",
      near ? g1 : jade,
      K,
      1.21,
    );
    fill("M-1.03 -1L2 -.5L1 1L4 2L7 5L2 3L.84 5Z", g3);
    line("M2.4 2L6 4", K, 0.63);
    pop();
  }
  function lash(x, y, near, grow) {
    if (grow <= 0.01) return;
    // Each thorn, highlight and terminal blade follows one cubic spine.
    // The lower attack starts just off the ground, then climbs in an arc.
    const bloom = moveId === 4,
      rising = moveId === 2,
      double = moveId === 3;
    const side = near ? 1 : -1;
    const sweep = smooth((q - 0.19) / 0.29);
    const lift = rising
      ? -10 - 84 * sweep
      : double
        ? -42 + side * (37 - 67 * sweep)
        : -40;
    const floorTip = bloom ? -side * 53 : reach - 8;
    const tx = mix(x, floorTip, grow),
      ty = mix(y, bloom ? -2 : lift, grow);
    const bend = sin((q - 0.15) * PI * 3);
    const h1 = bloom ? -side * 8 : 23,
      h2 = bloom ? side * 13 : -43;
    const v1 = bloom ? -13 : rising ? 24 : double ? side * 17 : -24 * bend;
    const v2 = bloom ? -29 : rising ? 18 : double ? side * 29 : 20 * bend;
    const bx = x + h1 * grow,
      by = y + v1 * grow,
      dx = tx + h2 * grow,
      dy = ty + v2 * grow;
    c.save();
    c.globalAlpha *= smooth(grow / 0.42);
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(bx, by, dx, dy, tx, ty);
    for (const [weight, col] of [
      [7.1, K],
      [4.7, near ? jade : g3],
      [2.9, near ? g1 : jade],
      [1, near ? g2 : g1],
    ]) {
      c.lineWidth = weight * (0.5 + 0.5 * grow);
      c.strokeStyle = col;
      c.stroke();
    }
    const count = bloom ? 3 : 6;
    for (let n = 1; n <= count + 1; n++) {
      const u = n / (count + 1),
        v = 1 - u;
      const X =
        v * v * v * x +
        3 * v * v * u * bx +
        3 * v * u * u * dx +
        u * u * u * tx;
      const Y =
        v * v * v * y +
        3 * v * v * u * by +
        3 * v * u * u * dy +
        u * u * u * ty;
      const angle = atan2(
        v * v * (by - y) + 2 * v * u * (dy - by) + u * u * (ty - dy),
        v * v * (bx - x) + 2 * v * u * (dx - bx) + u * u * (tx - dx),
      );
      at(X, Y, angle, grow, grow * (n % 2 ? -1 : 1));
      if (n <= count) {
        path("M-3 -2L-5 -8L2 -2", near ? g2 : g1, K, 1);
      } else if (!bloom) {
        path("M-8 0L-2 -5L11 0L-2 5Z", g1, K, 1.2);
        fill("M-4 0L-2 -4L9 0Z", cream);
        line("M-7 0L7 0", jade, 1);
      } else {
        oval(-2, 0, 2, 7, g2);
      }
      pop();
    }
    c.restore();
  }
  function vineArm(x, y, near) {
    const side = near ? -1 : 1,
      armBlend = near ? 1 - 0.96 * shotEase : 1,
      step = armBlend * move * cos(gait) * side,
      grow = near ? strike * (1 - 0.89 * wind) : 0;
    let ex =
        x +
        side * 9 -
        step * 8 -
        7 * wind +
        14 * grow +
        side * armBlend * air * 3,
      ey = y + 7 + idle + step - 6 * wind + grow * 3 - armBlend * air * 4,
      fx =
        ex +
        side * 2.75 -
        step * 8 +
        23 * grow -
        3 * wind +
        armBlend * air * side * 5,
      fy =
        ey +
        13 +
        idle * 0.62 -
        6 * abs(step) -
        12 * grow -
        7 * wind -
        armBlend * air * 7;
    const bloom = moveId === 4,
      rising = moveId === 2,
      double = moveId === 3;
    const active = near || double || bloom;
    const sweep = smooth((q - 0.19) / 0.29);
    if (moveId) {
      if (active) {
        const side = near ? 1 : -1;
        const tx = bloom ? -side * (27 + 5 * recoil) : near ? 23 : 34;
        const ty = bloom
          ? -17
          : rising
            ? -24 - 38 * sweep
            : double
              ? -43 + side * (14 - 24 * sweep)
              : -35;
        ex = mix(ex, (tx + x) * 0.5 - 3, strike);
        ey = mix(ey, (ty + y) * 0.5 + 6, strike);
        fx = mix(fx, tx, strike);
        fy = mix(fy, ty, strike);
        if (bloom) {
          ey -= 9 * wind;
          fy -= 20 * wind;
          fx -= side * 8 * wind;
        } else if (rising) {
          ey += 12 * wind;
          fy += 17 * wind;
          fx += 4 * wind;
        } else if (double) {
          ey -= 4 * wind;
          fy -= 10 * wind;
          fx -= side * 12 * wind;
        }
      } else {
        ex -= 17 * strike;
        ey += 7 * strike;
        fx -= 36 * strike;
        fy += 3 * strike;
      }
    }
    link(x, y, ex, ey);
    path(
      "M-3 -2L-1 -4L5 -3.54L10 -1.87L11 1.5L4 2.82L0 3Z",
      near ? g1 : jade,
      K,
      1.17,
    );
    fill("M-2 1L4 .1L2 -1L8 1L4 2L0 2Z", near ? jade : g3);
    fill("M.3 -2.7L5 -2.64L8 -1.34L3 -1.48Z", near ? g2 : g1);
    pop();
    link(ex, ey, fx, fy);
    path(
      "M-1 -2L3 -3L2 -6L5 -3L7 -5L8 -1L10 -.8L11 1L6 2L2 2.66L-1 1.72Z",
      near ? g1 : jade,
      K,
      1.15,
    );
    fill("M1 -.9L4 1L9 -.63L6 1.41L2 2Z", g3);
    line("M1 -1.69L4 -.45L7 -.51", g2, 0.75);
    pop();
    const turn = 0.62 + step * 0.37 - grow * 0.69 + wind * 0.54;
    if (moveId && active) lash(fx, fy, near, strike);
    vineHand(
      fx,
      fy,
      moveId && active ? mix(turn, atan2(fy - ey, fx - ex), strike) : turn,
      near,
    );
    eye(fx, fy, 1.74, 1.92, 0);
  }
  function trapHalf(x, y, side, turn) {
    at(x, y, turn, side, 1);
    path(
      "M-.8 2Q10 -9 8 -18L6 -25L2 -29L3 -24L0 -26L1 -20L-2 -22L-.8 -16L-3 -17L-2 -10L-5 -11L-5 -4Z",
      g4,
      K,
      1.38,
    );
    fill("M1 -.58Q8 -9 6 -19L4 -24L5 -16L2 -18L4 -11L.06 -13L1 -7L-2 -8Z", g1);
    fill("M-1 -1L4 -12L3 -17L5 -14L6 -18L7 -13L5 -6L2 -2Z", g2);
    fill(
      "M3 -14L.2 -17L.47 -13Z M3 -21L1 -22L2 -19Z M2 -6L-.6 -9L0 -6Z",
      cream,
    );
    pop();
  }
  function seed(x, y, r, size) {
    at(x, y, r, size, size);
    path("M-3 1Q-4 -3 -1 -6Q4 -5 3 0L0 4Z", g3, K, 1.16);
    oval(-0.2, -1, 2.18, 3.22, "#1ba18b");
    fill("M-1.6 -1L-1.5 -3L.35 -4L.75 -2Z", cyan);
    pop();
  }
  function florauna() {
    w = 1.42;
    const bloom = moveId === 4;
    const x =
        -1 +
        strike * (bloom ? 0 : 4) -
        wind * 4 +
        move * 1.68 +
        idle * 0.73 -
        2 * hurt,
      y =
        -29 +
        3 * land -
        2.5 * apex +
        idle * 1.25 +
        1.32 * (layered ? sin(gait * 2) : sin(t * 21)) * move +
        wind * (bloom ? -4 : 3) +
        (bloom ? 6 : moveId === 2 ? -3 : 0) * strike +
        hurt * 2;
    for (let i = 0; i < 5; i++) root(x, y, i);
    vineArm(x + 7, y - 14, false);
    at(x, y, move * 0.12 + strike * 0.14 - wind * 0.15 - hurt * 0.2);
    seed(-10, -13, -0.62, 1.2);
    seed(-10, -7, -0.79, 0.88);
    seed(-7, -2, -0.87, 0.79);
    path("M-5 4L-6 -5L-12 -12L-9 -16L-4 -20L9 -18L13 -13L5 -6L4 3L.24 7Z", g1);
    fill("M-9 -11L-4 -12L0 -8L2 -10L8 -12L3 -6L3 -.5L1 3L-4 1L-5 -6Z", jade);
    fill("M-6 -10L1 -7L7 -11L4 -4L1 6L-2 -3Z", g2);
    line("M-4 -6L-2 -5M-4 -4L-2 -3M5 -7L3 -6", g3, 0.74);
    trapHalf(
      6,
      -13,
      0.88,
      0.29 + idle * 0.07 - (bloom ? -0.56 : 0.31) * strike,
    );
    trapHalf(
      -5,
      -13,
      -1.05,
      -0.19 - idle * 0.08 + (bloom ? -0.69 : 0.39) * strike,
    );
    path("M-10 -17L1 -11L10 -17L6 -10L1 -7L-6 -10Z", cream, K, 1.04);
    at(
      2.2,
      -19 + idle * 0.54,
      0.07 + 0.19 * strike - 0.15 * wind + 0.18 * lookY - 0.32 * hurt,
    );
    path("M-5 -2Q-4 -8 3 -8L7 -13L7 -7L5 -5L6 1L4 5L1 7L-4 5Z", g1);
    fill("M-4 -3L-2 -6L-1 -2L.32 3L4 3L1 6L-3 4Z", jade);
    fill("M-3 -4L-.08 -7L4 -7L6 -10L4 -6Z", g2);
    eye(1.08, -2, 3.47, 3.77, max(hurt, max(0, 1 - abs((t % 3.74) - 3) * 11)));
    if (hurt > 0.24 || strike > 0.24 || weak) {
      path(
        "M-1 4L-.31 2.93L3.12 2.94L4.18 4.59L2.75 5.17L.27 4.52Z",
        K,
        K,
        0.37,
      );
      fill("M-.27 3.11L1.39 3.35L.58 4.17ZM1.69 3.32L3 3.23L2.68 4.04Z", cream);
    } else
      line(
        focused || land > 0.24
          ? "M-.85 3.6L1.33 2.54L3.86 3.19"
          : "M-.8 3Q.48 4.94 4 3",
        g4,
        0.94,
      );
    pop();
    path("M-6 -3L1 -2L5 -3L5 1L-1 2L-6 1Z", K);
    fill("M-6 -1.87L4 -.82L4 .54L-6 -.46Z", W);
    disc(1.45, -0.18, 4, 0.94, 0.08);
    pop();
    vineArm(x - 7, y - 14.6, true);
  }
  window.paintSetE = function (ctx, id, seconds, state, progress = 0, motion) {
    if (id !== 2 && id !== 5) return false;
    c = ctx;
    t = seconds;
    s = state;
    q = min(1, max(0, progress || 0));
    idle = sin(t * 5.38);
    const locomotion = motion?.state || s;
    layered = !!motion;
    gait = Number.isFinite(motion?.phase)
      ? motion.phase
      : t * (id === 2 ? 12 : 11);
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
    wind = s === "attack" ? sin(PI * min(1, q / 0.25)) : 0;
    strike =
      s === "attack"
        ? sin(PI * Math.pow(max(0, (q - 0.108) / 0.892), 0.52))
        : 0;
    moveId = s === "attack" ? (motion?.special ? 4 : motion?.combo || 0) : 0;
    reach = motion?.reach || 184;
    recoil = 0;
    if (moveId) {
      const hit = moveId === 4 ? 0.4 : 0.25;
      const settle = moveId === 4 ? 0.74 : 0.5;
      wind = sin(PI * smooth(q / hit));
      strike =
        smooth((q - 0.42 * hit) / (0.58 * hit)) *
        (1 - smooth((q - settle) / (1 - settle)));
      if (id === 5 && moveId === 4)
        strike *= 1 - 0.09 * sin(PI * smooth((q - hit) / 0.21));
      recoil = sin(PI * smooth((q - hit) / 0.21));
    }
    shotEase = layered ? max(wind, strike) : 0;
    c.save();
    if (land) c.scale(1 + 0.034 * land, 1 - 0.067 * land);
    c.lineCap = "round";
    c.lineJoin = "round";
    if (hurt) c.transform(1, 0, hurt * 0.086, 1 - hurt * 0.082, 0, 0);
    if (id === 2) vulpimancer();
    else florauna();
    c.restore();
    c = null;
    return true;
  };
})();
