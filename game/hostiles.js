/* Jungle quarantine — animated, articulated enemies. All coordinates are world units.
   Every model faces right with its feet (or lowest wing tips) around the origin.
   Static contour data is shared between instances. Motion happens at the joints. */
(function () {
  "use strict";
  const K = "#101023",
    N = "#20203b",
    V = "#3f3860",
    S = "#747597",
    M = "#bdcce1",
    W = "#f5fff8",
    Y = "#e7ff58",
    G = "#85f632",
    G2 = "#35b84f",
    G3 = "#146d4e",
    A = "#72fff3",
    R = "#ff3869",
    gold = "#ffc74b",
    amber = "#ee7331",
    orange = "#c7352a",
    ruby = "#842337",
    lilac = "#c692ff",
    plum = "#783eaf",
    purple = "#432767";
  const { sin, cos, min, max, PI } = Math,
    contours = new Map();
  function contour(d) {
    let p = contours.get(d);
    if (!p) {
      p = new Path2D(d);
      contours.set(d, p);
    }
    return p;
  }
  let c, t, state, p, width, walk, wind, hit, stun, breath, throb, charge;
  function paint(d, f, s = K, w = width) {
    const shape = contour(d);
    if (f) {
      c.fillStyle = f;
      c.fill(shape);
    }
    if (s) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(shape);
    }
  }
  function area(d, f) {
    paint(d, f, null);
  }
  function ink(d, s = K, w = width * 0.65) {
    paint(d, null, s, w);
  }
  function oval(x, y, a, b, f, s, w = width) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 2 * PI);
    c.fillStyle = f;
    c.fill();
    if (s) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke();
    }
  }
  function joint(x, y, x2, y2, w, f, s = K, edge = width) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    if (s) {
      c.lineWidth = w + 2 * edge;
      c.strokeStyle = s;
      c.stroke();
    }
    c.lineWidth = w;
    c.strokeStyle = f;
    c.stroke();
  }
  function part(x, y, r = 0, sx = 1, sy = 1) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  }
  function end() {
    c.restore();
  }
  let lid, shutter, scan;
  // Anchor eyelids to the skull so a flinch stays aligned during recoil.
  function lids(y) {
    part(0, y, 0, 1, lid);
    c.translate(0, -y);
  }
  function crystal(x, y, r, a, h, tech = false) {
    part(x, y, r, a / 10, h / 20);
    paint(
      "M-4 0L-5 -12L-1 -20L5 -13L4 -3L0 1Z",
      tech ? "#23c9d3" : G,
      "#102033",
      1.8,
    );
    area("M-3.95 -11L0 -15L1 -1L-3 -1Z", tech ? "#3070b0" : G3);
    area("M.8 -14L4 -12L3 -4L1.2 -2Z", tech ? A : G2);
    area(
      "M-4 -12L-1 -18.7L1 -15L4 -13L.8 -13.6L0 -9L-.65 -14Z",
      tech ? "#e6ffff" : Y,
    );
    ink("M-2.5 -10L-2.3 -7", W, 0.85);
    if (charge > 0.05) {
      c.globalAlpha *= charge * 0.42;
      area("M-3 -12L-1 -18L4 -12L3 -3L0 0Z", W);
    }
    end();
  }
  function lens(x, y, r, f = G) {
    oval(x, y, r, r, K);
    oval(x, y, r * 0.76, r * 0.76, f);
    oval(
      x - r * 0.19,
      y - r * 0.23,
      r * (0.26 + 0.11 * throb + 0.13 * charge),
      r * 0.33,
      W,
    );
  }
  function bolt(x, y, r = 2.5) {
    oval(x, y, r, r, K);
    oval(x, y, r * 0.68, r * 0.68, S);
    oval(x - 0.13 * r, y - 0.15 * r, r * 0.31, r * 0.31, M);
  }
  function insectLeg(x, y, side, phase, long, color) {
    const step = walk * cos(phase),
      lift = walk * max(0, sin(phase)),
      radius = long * 0.33;
    const kneeX = x + side * long * 0.65 + step * long * 0.15,
      kneeY = y - long * 0.08 - lift * radius;
    const tx = x + side * long + step * long * 0.3,
      ty = -1.6 - lift * long * 0.44;
    joint(x, y, kneeX, kneeY, long * 0.27, color);
    joint(kneeX, kneeY, tx, ty, long * 0.19, color);
    part(
      kneeX,
      kneeY,
      Math.atan2(ty - kneeY, tx - kneeX) - PI / 2,
      radius * 0.31,
      Math.hypot(tx - kneeX, ty - kneeY) / 10,
    );
    paint("M-1 0L2 -2L1.4 5L0 10L-1.8 5Z", color, K, 1.1);
    area("M-.5 -.1L.93 -.5L-.23 5Z", M);
    end();
  }
  function beetle() {
    width = 1.46;
    const lift =
      -11 + breath * 0.65 + walk * 0.8 * sin(t * 22) + wind * 2 - hit * 2;
    const ox = -1 - wind * 2 + hit * 3 - stun * 2;
    for (let j = 0; j < 3; j++)
      insectLeg(ox - 9 + j * 9, lift, j ? 1 : -1, t * 13 + j * PI, 9, N);
    part(ox, lift, 0.1 * wind - 0.16 * hit);
    // Stridulating abdomen, striped elytra and mineral growths.
    paint("M-20 -1Q-20 -12 -10 -14L5 -12L12 -2L9 3Q-7 10 -20 -1Z", N);
    ink("M-15 1L-10 4M-9 2L-6 5M-3 3L-1 5", S, 1.2);
    crystal(-13, -6, -0.78, 7, 13);
    crystal(-6, -10, -0.28, 7.5, 12);
    crystal(0, -9, 0.1, 5, 10);
    paint("M-21 -2Q-18 -15 -6 -15Q6 -15 8 -6L3 1L-4 3L-16 1Z", plum);
    area("M-20 -2L-16 -8L-13 -5Q-3 -7 2 -12L6 -7L2 0L-4 2L-16 0Z", purple);
    area("M-17 -7Q-12 -16 -4 -13L-8 -11L-5 -10Z", lilac);
    area("M-2 -14L1 -13L-5 -6L-13 -3L-6 -8Z", G);
    ink("M-11 .5L-8 -3L-4 -4L2 -12", K, 1.2);
    part(7, -4, 0.21 * wind - 0.26 * hit - 0.38 * stun);
    paint("M-6 0L-4 -6L2 -10L9 -8L14 -2L12 5L9 8L-.5 7Z", V);
    area("M-4 0L0 -7L4 -8L-1 0L8 6H0Z", plum);
    area("M-2 -6L3 -9L7 -8L3 -7L1 -4Z", lilac);
    // Upper horn and scissors.
    paint("M7 -5Q15 -6 16 -15Q22 -5 13 0L9 2Z", M);
    area("M12 -4L16 -7L17 -11Q18 -5 14 -3Z", W);
    part(9, 5, -wind * 0.35 + hit * 0.3);
    paint("M-2 0L6 1L10 -2Q10 6 0 5Z", M);
    area("M1 1L6 2L8 1L6 3Z", W);
    end();
    paint("M-1 -3L10 -.5L8 4L2 4L-2 .5Z", K);
    lids(0.74);
    area("M.3 -1.6L8.8 .3L6.7 2.95L3.5 2.5Z", hit > 0.25 ? gold : R);
    oval(6.05 + 0.78 * scan, 0.9, 0.92, 1.3, W);
    end();
    lens(-3, 3, 1.86);
    end();
    end();
    for (let j = 0; j < 3; j++)
      insectLeg(
        ox - 10 + j * 9,
        lift + 1.5,
        j === 2 ? 1 : -1,
        t * 13 + j * PI + PI,
        9.6,
        j === 2 ? plum : V,
      );
  }
  function waspWing(x, y, r, sx, sy) {
    part(x, y, r, sx, sy);
    paint(
      "M0 0Q-20 -1 -24 -12Q-25 -19 -16 -16Q-7 -14 0 0Z",
      "#94edffc9",
      "#28314c",
      1.28,
    );
    area("M-2 -2L-17 -14L-21 -14L-15 -13L-19 -7L-14 -12Z", W);
    ink("M-1 -1L-12 -7L-21 -8M-12 -7L-12 -12", "#3b86ae", 0.75);
    end();
  }
  function wasp() {
    width = 1.45;
    const flap = sin(t * 48),
      bob = sin(t * 7 + 0.3);
    part(
      2 + 3 * hit - 2 * wind,
      -17 + bob * 1.4 + hit * 1.4,
      wind * -0.19 + hit * 0.2 - stun * 0.3,
    );
    waspWing(3, -5, 0.05 - flap * 0.48, 0.76, 0.94);
    part(-6, 2, -0.13 + sin(t * 7) * 0.08 + wind * 0.37 - hit * 0.36);
    paint("M-13 7L-21 10L-16 3L-17 0L-9 -6L1 -6L5 0L-.4 7L-8 9Z", gold);
    area("M-17 3L-13 5L-19 8Z", M);
    area("M-13 4L-4 3L2 -2L3 1L-.8 6L-8 8L-12 7Z", amber);
    area(
      "M-13 -2L-10 -4L-7 2L-7 8L-10 7L-10 3Z M-6 -6L-3 -6L1 0L-.6 6L-3 7L-2 1Z",
      K,
    );
    area("M-11 -3L-8 -5L-7 -2L-10 -1Z", W);
    end();
    joint(-1, 2, -3, 9, 1.65, N);
    joint(-3, 9, -9, 12 + sin(t * 9), 1, G2);
    joint(7, 2, 11, 9, 1.75, N);
    joint(11, 9, 17 + hit * 5, 9 - hit * 4, 1.8, amber);
    paint("M-9 -1L-6 -7L2 -10L8 -6L10 2L3 7L-5 6Z", N);
    area("M-6 4L0 1L7 -6L9 2L4 4L-3 5Z", V);
    ink("M-1 -6L-2 0L2 5", gold, 2.4);
    crystal(3, -6, -0.28, 5.9, 10);
    waspWing(-1, -4, 0.05 + 0.42 * flap, 0.9, 0.88);
    waspWing(-4, -2, -0.5 + flap * 0.45, 0.7, 0.58);
    part(11, -3, -0.12 * wind + hit * 0.22 - 0.33 * stun);
    ink("M-1 -5Q-4 -13 4 -13M4 -6L6 -13L11 -15", K, 1.6);
    oval(11, -15, 1.23, 1.2, G);
    paint("M-6 0L-5 -6L2 -9L8 -6L11 1L8 6L1 7L-5 4Z", gold);
    area("M.3 -7L5 -6L3 -5L-2 -4Z", W);
    area("M9 1L2 2L-4 -1L-3 4L4 6L8 5Z", amber);
    if (lid < 0.28) ink("M-3 -1L4 .9L-.2 1.8", K, 1.47);
    else {
      lids(0.17);
      paint("M-4 -4Q1 -4 6 .5Q5 5 0 4Q-4.5 2 -4 -4Z", hit > 0.25 ? amber : R);
      area("M-2 -2L2 0L1 2L-.6 1Z", W);
      end();
    }
    area("M6 -4L9 -.5L8 2L6 -1Z", K);
    paint("M3 6L11 3L9 9L7 7L5 10Z", M, K, 1.1);
    end();
    part(2, 4, -hit * 0.68 + wind * 0.45 + sin(t * 8) * 0.1);
    joint(0, 0, 4, 8, 2.2, N);
    paint("M3 7L10 4L15 7L9 8L5 12L2 10Z", gold);
    area("M12 6L7 7L4 10L4 8L9 5Z", W);
    end();
    end();
  }
  function leaf(x, y, r, sx = 1, sy = 1) {
    part(x, y, r, sx, sy);
    paint(
      "M0 0Q0 -11 7 -12L7 -8Q11 -14 18 -15L15 -11L24 -13L18 -3L15 -5L14 -2Q7 2 0 0Z",
      G3,
      K,
      1.36,
    );
    area("M2 -1L7 -9L6 -5L15 -11L13 -7L21 -11L17 -5L14 -7L9 -3Z", G2);
    ink("M2 -1Q7 -6 17 -8", G, 1.15);
    end();
  }
  function pod() {
    width = 1.68;
    const sway = sin(t * 3.74) * 1.75,
      gape = wind * 0.5 + hit * 0.09 + 0.065 * (1 + sin(t * 5)) * 1.1;
    const x = 1.2 + sway - 5 * wind + 5.5 * hit - 3 * stun,
      y = -37 + breath * 1.1 + wind * 4 - hit * 2;
    part(x, y, 0);
    // Curved vine follows the moving blossom.
    c.beginPath();
    c.moveTo(-x - 2, -y - 5);
    c.bezierCurveTo(-x + 6, -y - 23, -x - 18, 18, 0, 0);
    c.lineWidth = 12;
    c.strokeStyle = K;
    c.stroke();
    c.lineWidth = 8.7;
    c.strokeStyle = G3;
    c.stroke();
    c.lineWidth = 2.15;
    c.strokeStyle = G;
    c.stroke();
    end();
    leaf(-3, -9, -0.23 + breath * 0.11, -0.85, 0.87);
    leaf(-2, -10, -0.23 - sin(t * 4) * 0.1, 0.9, 0.97);
    paint(
      "M-22 0Q-16 -11 -9 -8L-9 -13L-4 -10L0 -14L6 -9L14 -10L13 -7L21 -1L7 -4L2 -.6L-7 -2Z",
      G3,
    );
    area(
      "M-18 -2L-14 -6L-6 -5L-3 -9L1 -11L2 -6L10 -7L16 -3L9 -5L3 -4L1 -2L-3 -6L-9 -4Z",
      G2,
    );
    crystal(-8, -5, -0.81, 5, 10);
    crystal(6, -3, 0.56, 5, 12);
    part(x, y, -wind * 0.27 + hit * 0.12 - stun * 0.29);
    crystal(-11, -4, -0.91, 8, 15);
    crystal(-5, -10, -0.37, 9, 14);
    crystal(1, -8, 0.22, 6, 13);
    paint("M-16 4L-19 -6L-12 -11L-2 -12L11 -5L13 6L4 13L-9 14Z", ruby);
    area("M-15 -4L-13 -8L-3 -10L-8 -4L-15 1Z", R);
    // The two moving jaws expose the seed gland as the attack charges.
    oval(5, 1, 10, 8, K);
    oval(8, 2, 3.4 + wind * 2, 3.9 + wind * 2, G2);
    oval(9, 1, 1.6 + wind * 2, 1.7 + wind * 2, Y);
    part(-6, 4, gape);
    paint("M0 0L24 -1L22 6L14 11L4 11L-3 6Z", "#b32d59");
    area("M4 7L14 7L22 3L19 6L14 9L6 9Z", R);
    paint("M1 2L4 -2L7 2L11 -1L13 2L17 -3L19 1L23 -4L22 3L5 5Z", W, K, 1.12);
    end();
    part(-6, 0, -gape);
    paint("M2 -4L26 -5L25 3L22 -1L18 4L16 0L12 3L9 -.5L7 4Z", W, K, 1.06);
    paint(
      "M-10 2Q-12 -11 -2 -15Q8 -21 19 -13L26 -6L28 -.5Q12 -3 1 1L-5 6Z",
      "#e63f68",
    );
    area(
      "M-8 -5L0 -12L-1 -8L11 -14L4 -9L12 -11L20 -8L17 -6L25 -4L26 -2L4 -.8L-5 4L-8 1Z",
      ruby,
    );
    area("M-5 -10L.7 -14L9 -15L7 -12L4 -13L2 -11L-2 -11Z", "#ffb09b");
    if (lid < 0.28) ink("M2 -7L13 -5.72L6 -4.26", K, 1.67);
    else {
      lids(-6);
      paint("M1 -10L15 -6Q10 0 3 -4Z", Y, K, 1.5);
      oval(9.2 + scan, -5.81, 1.2 - 0.46 * wind, 2, K);
      oval(8.8 + scan, -6.4, 0.62, 0.69, W);
      end();
    }
    oval(-4, -5, 1.6, 1.6, gold);
    oval(-5, -1, 1, 1, gold);
    end();
    end();
  }
  function robotLeg(x, y, side, phase, big) {
    const a = side * 8 + cos(phase) * walk * 9,
      b = max(0, sin(phase)) * walk * 8;
    joint(x, y, x + a * 0.3 + 4, -17 - b * 0.47, 9, N);
    joint(x + a * 0.3 + 4, -17 - b * 0.47, x + a, -7 - b, 6, M);
    part(x + a, -b);
    paint("M-7 -3L-6 -9L-3 -12L4 -9L9 -6L11 -1H-7Z", V);
    area("M-5 -8L-2 -11L4 -8L8 -6L2 -4L0 -7Z", M);
    ink("M-6 -3L9 -3", K, 1.4);
    ink("M3 -5L7 -5", G, 1.55);
    part(0, -7, Math.atan2(4 - a * 0.7, 10 + b * 0.53));
    paint("M-6 -1L-7 -11L-2 -15L6 -13L7 -7L4 -1Z", big ? S : orange);
    area("M-4 -3L-5 -10L0 -12L5 -11L5 -8L1 -9L-2 -3Z", big ? M : "#fa7048");
    area("M-2 -2L2 -7L5 -7L3 -2Z", N);
    bolt(-2, -10, 2.07);
    end();
    end();
  }
  function guard() {
    width = 1.77;
    const x = hit * 3 - wind * 3,
      y = -29 + sin(t * 20) * walk * 1.6 + wind * 3 + breath;
    robotLeg(5 + x, y, 1, t * 10, false);
    robotLeg(-4 + x, y, -1, t * 10 + PI, false);
    part(x, y, wind * -0.09 + hit * 0.14 - stun * 0.19);
    joint(10, -20, 15, -5, 6, N);
    joint(15, -5, 23 + hit * 5, -16 + 3 * breath, 6, orange);
    paint("M-10 0L-8 -10L9 -10L9 2L1 6L-8 4Z", V);
    ink("M-7 -2H7M-5 1H6", K, 1.7);
    crystal(-14, -19, -0.48, 10, 22);
    crystal(-8, -20, -0.1, 10, 25);
    paint("M-16 -20L-9 -29L12 -29L18 -22L11 -5L-7 -3Z", M);
    area("M-10 -22L13 -22L10 -10L7 -7L-5 -5Z", V);
    area("M-4 -25L14 -27L8 -16L3 -14Z", W);
    lens(7, -12, 4.8, charge > 0.6 ? Y : G);
    part(6, -28, -0.25 * stun - 0.1 * wind);
    paint("M-10 -2L-8 -11L-3 -15L7 -14L12 -8L12 1L8 6L-4 4Z", orange);
    area("M-7 -8L-3 -13L5 -12L9 -9Z", "#ff865c");
    area("M-7 -7L12 -6L12 .5L9 4L4 5L1 1L-6 1Z", K);
    part(0, -2.47, 0, 1, shutter);
    area("M-3 -2.53L11 -1.53L10 1.47L3 2.97Z", hit > 0.24 ? gold : R);
    c.translate(2.4 * scan, 0);
    ink("M2 -.27H7", W, 1.42);
    end();
    bolt(-6, -3, 2.2);
    area("M3 1L10 .5L8 3H4Z", S);
    end();
    part(-11, -20, -0.34 * hit + 0.24 * wind);
    joint(0, 0, 1, 18, 8, S);
    paint("M-10 1L-7 -8L1 -11L9 -5L9 4L-2 9L-10 7Z", orange);
    area("M-8 -1L-5 -7L1 -9L6 -6L-2 -5Z", "#ff9f69");
    area("M-8 3L1 -2L7 -1L7 3L-2 7L-8 6Z", ruby);
    ink("M-7 3L2 0", K, 2.18);
    ink("M-6 3L-1 1", gold, 1.35);
    bolt(5, 1);
    end();
    part(
      -10 + hit * 4,
      -3 + wind * 3,
      -0.25 - 0.12 * breath - 0.25 * wind + 0.21 * hit,
    );
    joint(-2, 0, 23, 0, 9, S);
    paint("M-6 -5L-1 -9H18L23 -5V6L17 9H-2L-7 3Z", N);
    area("M-4 -5L-1 -7L16 -7L20 -4L-3 -2Z", S);
    area("M-4 2L18 0L18 6H-1Z", V);
    ink("M0 3L3 -2M5 3L8 -2M10 3L13 -2", G, 1.8);
    paint("M17 -7L29 -6V6L17 7Z", M);
    ink("M20 -5V5M23 -5V5", V, 1.54);
    oval(29, 0, 3.4, 6.1, K);
    oval(29, 0, 1.85, 4.6, charge > 0.45 ? Y : G);
    end();
    end();
  }
  function pincer(x, y, r, sx, sy, open) {
    part(x, y, r, sx, sy);
    paint(
      "M-5 5L-11 -14L-3 -11L7 -18L12 -11L19 -12L29 0L20 13L4 16L-5 12Z",
      orange,
    );
    area("M-5 0L-7 -10L-3 -8L7 -15L8 -8L14 -8L10 2L-2 7Z", "#ff8051");
    area("M-2 10L3 4L17 0L21 9L8 13Z", ruby);
    bolt(4, 3, 4);
    part(14, -2, -0.23 - open * 0.53);
    paint(
      "M-2 -5Q5 -17 23 -14L38 -8L43 0L26 -5L21 1L14 -3L8 4L-2 4Z",
      "#ef5235",
    );
    area("M0 -6L10 -13L24 -12L32 -8L17 -10L8 -7L6 -3Z", "#ffab58");
    area("M20 -4L29 -8L37 -6L41 -2L26 -6L21 -1Z", W);
    end();
    part(11, 6, 0.05 + open * 0.36);
    paint("M0 2L10 -4L16 1L25 -3L28 0L40 -4Q32 13 12 13L2 10Z", orange);
    area("M6 7L19 8L32 3L28 7L19 11L10 10Z", ruby);
    area("M10 -1L15 2L25 -.9L28 2L37 -2L30 4L14 6Z", gold);
    end();
    oval(0, -4, 2.3, 2.3, gold);
    oval(5, -8, 2, 2, gold);
    end();
  }
  function crusher() {
    width = 2.62;
    const x = -5 - 6 * wind + 6 * hit,
      y = -36 + 2.3 * breath + 2 * walk * sin(t * 14) + wind * 6 - hit * 2;
    for (let j = 0; j < 3; j++)
      insectLeg(
        x + 12 + j * 8,
        y + 8,
        1,
        t * 8 + j * PI,
        27,
        j === 2 ? ruby : orange,
      );
    for (let j = 0; j < 3; j++)
      insectLeg(
        x - 26 + j * 11,
        y + 7,
        -1,
        t * 8 + j * PI,
        31,
        j ? orange : ruby,
      );
    part(x, y, -0.11 * stun + 0.05 * hit);
    joint(19, -6, 40, -12, 11, ruby);
    pincer(
      37,
      -12,
      -0.54 + hit * 0.43 - wind * 0.38,
      0.66,
      0.7,
      0.5 + wind * 0.28 + sin(t * 4) * 0.12,
    );
    crystal(-32, -14, -0.87, 14, 34);
    crystal(-23, -24, -0.58, 16, 39);
    crystal(-11, -32, -0.14, 18, 39);
    crystal(5, -29, 0.23, 17, 33);
    crystal(16, -20, 0.64, 12, 29);
    // Overlapping shell scutes lock against the mechanical jaw.
    paint(
      "M-44 -6L-42 -22L-34 -20L-23 -35L-14 -32L-5 -41L3 -34L14 -35L26 -26L37 -19L42 -3L36 11L19 17L-20 14L-36 7Z",
      orange,
    );
    area(
      "M-40 -9L-38 -18L-31 -16L-22 -31L-14 -27L-4 -36L7 -30L14 -32L24 -24L10 -28L-12 -18L-29 -1Z",
      "#f6693e",
    );
    area(
      "M-36 -5L-25 -10L-18 -21L-4 -18L11 -25L6 -12L35 -3L33 10L16 15L-17 12Z",
      ruby,
    );
    area(
      "M-29 -17L-22 -28L-15 -25L-20 -25Z M-15 -24L-5 -34L1 -31L-6 -29Z",
      "#ffcc67",
    );
    ink("M-35 -16L-31 -9L-22 -10L-17 -20L-10 -17L0 -22", K, 2.05);
    for (let j = 0; j < 3; j++) lens(-23 + j * 8, -16 - j * 3, 3.8);
    part(15, -6, -0.06 * wind + 0.08 * hit - 0.32 * stun);
    paint("M-16 -6L2 -15L20 -10L25 1L22 12L13 19L-5 15L-15 4Z", N);
    const gape = 0.24 * wind + hit + 0.61 * stun;
    part(0, 5, 0, 1, 1 + 0.41 * gape);
    c.translate(0, -5);
    paint("M-9 6L-2 7L3 11L12 7L22 4L17 14L12 17L-1 13Z", K);
    if (gape > 0.31) area("M-.7 12L4 11L10 12L15 10L12 16L3 14Z", ruby);
    area("M-8 7L-3 8L-3 13L2 10L5 15L9 10L12 14L15 8L17 11L21 5L12 8L4 10Z", W);
    end();
    paint("M-13 -8L-18 -23L-9 -28L-2 -22L-1 -11Z", orange);
    paint("M12 -13L9 -25L16 -29L23 -27L24 -14Z", orange);
    if (lid < 0.28)
      ink("M-14 -18L-3 -15L-9 -14M14 -16L22 -18M14 -16L20 -14", K, 2.26);
    else {
      lids(-16);
      paint("M-15 -22L-1 -17Q-3 -8 -9 -11Z", Y);
      paint("M13 -17L22 -22L21 -12L15 -11Z", Y);
      oval(-6 + scan, -15, 1.6 - 0.62 * wind, 3, K);
      oval(18.7 + 0.78 * scan, -16.3, 1.46 - 0.53 * wind, 3, K);
      end();
    }
    paint(
      "M-16 -11L-3 -8L3 -12L10 -8L23 -12L27 -7L20 -2L7 5L1 5L-12 -1Z",
      "#ff803d",
    );
    area("M-7 -5L2 -6L6 -8L11 -5L19 -7L11 -3L6 2Z", gold);
    ink("M-6 -2L0 1M13 0L18 -3", ruby, 2);
    end();
    const r = 0.19 + wind * 0.31 - hit * 0.48 + sin(t * 3.7) * 0.05;
    joint(-29, -1, -20, 7, 16, orange);
    pincer(
      -36 + hit * 26,
      5 + hit * 4 - wind * 6,
      r,
      1.02,
      0.94,
      0.3 + wind * 0.56 - 0.22 * hit + sin(t * 5) * 0.09,
    );
    end();
  }
  function mothWing(side, flap) {
    part(
      0,
      0,
      side * (0.065 + 0.11 * flap - 0.14 * wind),
      side * (0.93 - 0.1 * flap),
      0.9 + 0.09 * flap,
    );
    // Streamers hang from the hindwings and lag one beat behind the stronger forewings.
    part(8, 4, sin(t * 8 - 0.7) * 0.12);
    paint(
      "M0 0Q47 -32 55 2L58 18L49 16L52 28L42 23L46 34Q50 49 31 60Q37 47 28 36L19 28L18 34L7 17Z",
      purple,
    );
    area("M7 4L46 -4L53 12L42 9L45 19L34 17L39 30L31 26L18 18L15 23Z", plum);
    area("M14 10L26 9L40 21L30 18L40 41L35 38L27 24Z", "#eb599d");
    area("M40 31Q46 45 35 55L40 44L38 41Z", A);
    ink("M11 6L20 15L28 17L38 27", lilac, 2.65);
    lens(29, 8, 6.4, A);
    end();
    paint(
      "M1 -4Q17 -45 59 -57L81 -65Q77 -39 65 -29L75 -30L65 -19L77 -19L68 -10Q55 6 33 2L15 11L4 10Z",
      purple,
    );
    area(
      "M9 -7Q24 -44 71 -56L60 -43L62 -39L47 -30L59 -31L48 -21L64 -23L56 -17L62 -16L53 -9L27 -7L16 2Z",
      plum,
    );
    area("M12 -12Q34 -43 66 -51L44 -37L35 -27L29 -21L29 -15L20 -5Z", lilac);
    area("M29 -32L42 -43L70 -54L55 -45L48 -41L47 -44Z", "#fff1de");
    area("M17 4L28 -12L53 -12L65 -17L49 -3L28 -4Z", "#ef6ba9");
    ink(
      "M6 -4L20 -11L35 -21M24 -13L29 -24L38 -35L50 -42M38 -34L56 -40M31 -5L55 -7",
      K,
      2.2,
    );
    ink("M62 -31L72 -47M52 0L67 -9", A, 2);
    part(42, -21, -0.59);
    oval(0, 0, 16, 11, K);
    oval(0, 0, 13, 9, "#e35eac");
    oval(0, 0, 10, 7, gold);
    oval(0, 0, 8.3, 6, N);
    oval(0, 0, 4, 5.2, A);
    oval(0, 0, 1.5, 4.2, K);
    oval(-3, -3, 1.3, 1.3, W);
    end();
    end();
  }
  function queen() {
    width = 2.65;
    const bob = sin(t * 4) * 2,
      flap = sin(t * 10);
    part(
      -2 + hit * 4 - wind * 4,
      -64 + bob,
      hit * 0.08 - wind * 0.085 - stun * 0.15,
    );
    mothWing(1, flap);
    mothWing(-1, flap);
    part(-2, 8, 0.24 + 0.11 * sin(t * 6) + 0.25 * hit);
    paint("M-15 4L13 3L12 23L5 39L0 53L-6 39L-12 31L-17 15Z", purple);
    area("M-14 10L-3 15L8 12L6 25L2 35L-4 40L-8 32L-6 31L-12 28Z", plum);
    area(
      "M-12 17L-2 23L11 15L8 23L-2 28L-10 23Z M-9 28L-1 32L6 28L3 34L-1 37Z",
      gold,
    );
    area("M-4 39L3 37L-.4 47Z", A);
    end();
    // Four jointed forelimbs, with the closer talons crossing on the charge.
    for (let side of [-1, 1]) {
      part(
        side * 11,
        2,
        side * (wind * 0.66 - hit * 0.64 + 0.11 * sin(t * 5)),
        side,
        1,
      );
      joint(1, 0, 14, 18, 4, V);
      joint(14, 18, 24, 14, 3, plum);
      paint("M20 14L31 5L33 11L38 16L33 15L29 18L23 18Z", gold);
      joint(-1, 7, 8, 24, 3, purple);
      joint(8, 24, 15, 28, 2, lilac);
      paint("M14 29L20 25L19 31L14 34Z", gold);
      end();
    }
    paint(
      "M-16 -9L-9 -16H10L20 -4L17 8L22 14L7 13L-2 21L-16 12L-25 14L-20 3Z",
      N,
    );
    area("M-16 -7L13 -12L11 3L2 13L-13 6Z", plum);
    paint("M-19 -10L-4 -4L4 -9L9 -4L21 -11L15 2L5 7L0 16L-6 7L-14 4Z", gold);
    area("M-11 0L-1 4L1 12L6 3L14 0L7 7L1 14L-7 5Z", amber);
    lens(2, 1, 6.8, charge > 0.5 ? Y : A);
    part(6, -14, -0.08 + stun * 0.21);
    for (let side of [-1, 1]) {
      part(side * 3, -11, side * 0.12 * sin(t * 6), side, 1);
      ink("M5 0Q14 -25 25 -25L30 -22L21 -23", K, 3);
      crystal(19, -20, 0.81, 7, 12, true);
      end();
    }
    paint(
      "M-15 -8L-17 -15L-8 -11L-1 -16L11 -15L18 -6L17 3L7 13L-4 12L-15 4Z",
      plum,
    );
    area("M-13 0L-4 -8L16 -5L14 4L7 12L-3 10Z", N);
    if (lid < 0.28)
      ink("M-12 -.8L1 1L-8 2.6M9 1L16 -.5M9 1L14 2.97", lilac, 1.92);
    else {
      lids(0.87);
      paint("M-13 -5L3 1Q0 8 -8 4Z", A, K, 1.75);
      paint("M8 1L17 -5Q17 5 10 5Z", A, K, 1.74);
      oval(-2 + scan, 0.96, 1.55 - 0.47 * wind, 2.64, K);
      oval(13 + scan, 0.3, 1.34 - 0.45 * wind, 2.46, K);
      end();
    }
    part(4, 8, 0, 1 + 0.31 * hit - 0.17 * wind, 1 + 0.27 * stun);
    if (hit > 0.16 || stun > 0.32)
      oval(0, 1.8, 4.55, 2.19 + hit, ruby, K, 1.59);
    c.translate(-4, -8);
    area("M-6 6L1 8L2 14L-2 11Z M8 8L14 5L11 11L7 14Z", W);
    end();
    paint(
      "M-19 -22L-7 -16L-9 -28L2 -19L8 -32L11 -18L20 -24L16 -11L7 -6L5 0L-1 -7L-14 -10Z",
      gold,
    );
    area("M-14 -17L-5 -12L1 -14L7 -10L14 -14L6 -7L4 -4L-3 -9L-12 -11Z", amber);
    crystal(4, -8, 0.04, 10, 18, true);
    end();
    end();
  }
  function tank(x, y, r) {
    part(x, y, r);
    paint("M-9 5L-10 -27L-5 -33H5L10 -27L9 5Z", V);
    paint("M-7 2L-7 -23L7 -23V2Z", G2, K, 1.7);
    area("M-4 1V-20L4 -16L6 -19V1Z", G);
    ink("M-4 -4V-18", W, 1.8);
    oval(1, -9, 2.4, 2.4, Y);
    oval(4, -15, 1.4, 1.4, Y);
    ink("M-8 -26H8M-9 0H9", M, 2.22);
    end();
  }
  function titan() {
    width = 2.8;
    const x = -3 + 5 * hit - 4 * wind,
      y = -55 + 3 * breath + 5 * wind + 2 * walk * sin(t * 12);
    for (let side of [1, -1]) {
      part(0, 0, 0, 1.88, 1.91);
      width = 1.63;
      robotLeg(
        side * 8 + x * 0.5,
        y * 0.52,
        side,
        t * 6 + (side === 1 ? 0 : PI),
        true,
      );
      end();
    }
    width = 2.8;
    part(x, y, -stun * 0.105 + hit * 0.07 - wind * 0.06);
    // Counterweight, hydraulics and tanks.
    tank(-31, -56, -0.43);
    tank(-14, -66, -0.18);
    crystal(10, -69, 0.09, 15, 35);
    crystal(25, -66, 0.3, 13, 32);
    joint(29, -58, 47, -25, 19, V);
    joint(31, -50, 48, -29, 6, M, K, 1.75);
    part(46, -29 + 3 * breath, -0.22 + wind * 0.45 - 0.42 * hit);
    paint("M-12 -10H12L18 2L15 22L8 26L-11 22L-16 2Z", V);
    area("M-9 -8L10 -7L15 0L11 9L8 4L-9 4Z", S);
    ink("M-7 1L11 2", G, 3.4);
    for (let i = 0; i < 3; i++) {
      part(i * 8 - 7, 16, -0.21);
      paint("M-4 1L-3 -4L3 -3L4 7L2 14L-4 10Z", S, K, 2.05);
      area("M-2 -2L1 -1L2 6L-2 7Z", M);
      end();
    }
    end();
    paint("M-25 -11L-16 -27L20 -27L29 -5L14 7H-17Z", V);
    area("M-21 -10H22L12 2H-13Z", N);
    ink("M-14 -4H16M-15 -14H20", S, 3);
    paint(
      "M-42 -39L-38 -62L-22 -77L20 -77L36 -69L50 -53L40 -28L26 -20L16 -8H-16L-24 -18L-38 -27Z",
      S,
    );
    area("M-30 -57L-26 -70L-11 -75H21L35 -64L22 -55L12 -52L-4 -60L-14 -47Z", M);
    area(
      "M-27 -39L-10 -48L14 -34L39 -49L44 -44L36 -28L24 -23L15 -11H-13L-20 -22Z",
      V,
    );
    ink("M-16 -39L-7 -30L-4 -17M36 -44L24 -36L18 -17", K, 4);
    ink("M-9 -21L-4 -15H11L16 -20", G, 2.74);
    // Glowing coolant turbine.
    part(7, -33, t * 1.55 + hit * 0.7);
    oval(0, 0, 19, 19, N, K);
    oval(0, 0, 15.9, 15.9, G3, K, 2);
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3);
      area("M-3 -18L4 -16L8 -9L4 -8L1 -13L-3 -14Z", M);
      area("M-3 -12L0 -12L4 -8L3 -6L0 -9Z", G);
    }
    lens(0, 0, 8.6, charge > 0.3 ? Y : G);
    end();
    // Armored visor and jaw.
    part(15, -64, -wind * 0.11 + hit * 0.13 - 0.23 * stun);
    paint("M-17 -2L-15 -19L-6 -26L11 -26L19 -18L21 0L12 12L-5 11Z", V);
    paint("M-17 -10L-19 -21L-8 -28L10 -28L20 -20L23 -11L8 -8L3 -5Z", M);
    area("M-11 -22L-5 -26H9L17 -18L10 -21L-5 -19Z", W);
    area("M-16 -19L-5 -16L1 -11L14 -14L18 -12L3 -7L-15 -12Z", S);
    area("M-11 -10L4 -6L20 -11L18 -1L4 3L-8 -1Z", K);
    part(0, -3.72, 0, 1, shutter);
    c.translate(0, 3.72);
    area("M-6 -7L6 -4L17 -8L16 -4L7 -.5L3 -1Z", hit > 0.29 ? gold : R);
    c.translate(3.48 * scan, 0);
    ink("M3 -3H11", W, 1.85);
    end();
    part(0, 2.7 * hit + 1.2 * wind);
    paint("M-5 2L4 5L14 2L16 6L11 12L1 12L-5 8Z", M, K, 2.2);
    ink("M2 7V10M6 7V10M10 6V10", K, 1.91);
    end();
    bolt(-13, -5, 4.7);
    end();
    // Layered shoulder and hydraulic ram.
    part(-34, -51, -0.17 + 0.23 * wind - 0.15 * hit);
    joint(0, 0, -6, 31, 17, N);
    joint(-2, 2, -8, 32, 7, M, K, 1.95);
    paint("M-22 -9L-12 -24L8 -22L21 -7L18 11L9 19L-12 16L-24 8Z", S);
    area("M-18 -11L-10 -21L8 -19L16 -10L-2 -13L-9 -6Z", W);
    area("M-21 2L-14 -7L-1 -10L17 -5L13 10L7 15L-11 13Z", V);
    area("M-17 1L-9 -6L-2 -8L12 -3L9 8L1 11L-12 8Z", K);
    ink("M-10 3L-5 -3M-4 5L2 -1M3 6L7 1", G, 3);
    bolt(-16, 9, 3);
    bolt(12, 10, 3);
    crystal(-13, -15, -0.78, 12, 22);
    crystal(-4, -19, -0.29, 11, 21);
    end();
    part(
      -33 + hit * 19,
      -12 + 3 * sin(t * 3.75) + wind * 2,
      -0.08 - 0.22 * wind + 0.02 * hit,
    );
    paint(
      "M-22 -9L-11 -17L16 -13L28 -17H49L56 -7L57 8L49 15H27L17 10L-13 15L-23 6Z",
      V,
    );
    area("M-18 -8L-9 -14L15 -10L24 -13L24 -3L-19 -2Z", M);
    area("M-15 1L25 0L25 7L-11 12Z", N);
    paint("M-5 -9L16 -9L23 -4L21 6H-5Z", K, K, 2.2);
    ink("M1 2L5 -5M8 2L12 -5M15 2L19 -5", charge > 0.4 ? Y : G, 3.5);
    bolt(-12, -1, 4.4);
    paint("M26 -15H44V14H26Z", S);
    area("M28 -13H42V-6H28Z", W);
    ink("M31 -12V11M38 -12V11", K, 2.5);
    oval(50, 0, 10.1, 16, M, K);
    oval(51, 0, 8, 13.5, K);
    oval(52, 0, 5.4, 10.4, G3);
    oval(53, 0, 3.8, charge * 2.2 + 6.6, G);
    oval(54, -0.6, 1.8, 4, Y);
    end();
    end();
  }
  const models = { beetle, wasp, pod, guard, crusher, queen, titan };
  window.drawFoe = function (
    ctx,
    type,
    seconds,
    animation = "idle",
    progress = 0,
  ) {
    const model = models[type];
    if (!model) return false;
    c = ctx;
    t = seconds;
    state = animation;
    p = max(0, min(1, progress || 0));
    walk = state === "move" ? 1 : 0;
    wind =
      state === "windup"
        ? sin(p * PI * 0.5)
        : state === "attack"
          ? max(0, 1 - p * 6)
          : 0;
    hit = state === "attack" ? sin(PI * Math.pow(p, 0.61)) : 0;
    stun = state === "hurt" ? sin(PI * Math.pow(p, 0.53)) : 0;
    breath = sin(t * 4.7);
    throb = sin(t * 8);
    charge = wind + hit * 0.45;
    // Biological eyes can blink while prowling. Mechanical shutters only
    // respond to charging, firing and damage.
    const close = max(stun, state === "dead" ? min(1, p * 5) : 0);
    const blink =
      state === "idle" || walk
        ? max(0, 1 - Math.abs((t % 3.64) - 2.39) * 12)
        : 0;
    shutter = (1 - 0.96 * close) * (1 - 0.46 * wind + 0.11 * hit);
    lid = (1 - 0.92 * max(blink, close)) * (1 - 0.4 * wind + 0.07 * hit);
    scan = (1 - wind - hit) * sin(t * 3.2) + wind;

    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    if (state === "dead") {
      c.scale(1 + p * 0.09, 1 - p * 0.84);
      c.rotate(-p * 0.34);
      c.globalAlpha *= 1 - p * p;
    } else if (stun) {
      c.rotate(-stun * 0.063);
    }
    model();
    c.restore();
    c = null;
    return true;
  };
})();
