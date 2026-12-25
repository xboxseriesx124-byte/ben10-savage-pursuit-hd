/* Expedition bestiary. Every model faces +X. The origin tracks its feet.
   Cache only fixed paths. Legs, spines and chain links move in joint space. */
(() => {
  "use strict";
  const { sin, cos, PI, atan2, hypot, max, min } = Math,
    cache = new Map();
  const K = "#101022",
    night = "#211f39",
    steel = "#54536e",
    sil = "#b2bdd5",
    white = "#f3ffff",
    flare = "#fff449",
    hot = "#ff981b",
    burn = "#e64819",
    rust = "#902438",
    ox = "#531d32",
    deep = "#153777",
    blue = "#187ace",
    sea = "#27d7ee",
    ice = "#a9ffff",
    wine = "#5a2488",
    vio = "#9945db",
    orchid = "#e6a2ff",
    pink = "#ff327b",
    lime = "#d9ff49";
  let c, t, move, wind, hit, hurt, beat, throb, edge, charge, fall;
  function part(x, y, r = 0, sx = 1, sy = sx) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  }
  function back() {
    c.restore();
  }
  function panel(d, fill, l = edge, s = K) {
    let p = cache.get(d);
    if (!p) {
      p = new Path2D(d);
      cache.set(d, p);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (l) {
      c.strokeStyle = s;
      c.lineWidth = l;
      c.stroke(p);
    }
  }
  function color(d, f) {
    panel(d, f, 0);
  }
  function slash(d, f, l = 1.35) {
    panel(d, null, l, f);
  }
  function ellipse(x, y, a, b, f, l = 0, s = K) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 2 * PI);
    c.fillStyle = f;
    c.fill();
    if (l) {
      c.lineWidth = l;
      c.strokeStyle = s;
      c.stroke();
    }
  }
  function strut(x, y, X, Y, l, f, r = edge) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    if (r) {
      c.strokeStyle = K;
      c.lineWidth = l + 2 * r;
      c.stroke();
    }
    c.strokeStyle = f;
    c.lineWidth = l;
    c.stroke();
  }
  function hub(x, y, r, f, s = sil) {
    ellipse(x, y, r, r, K);
    ellipse(x, y, r * 0.73, r * 0.73, f);
    ellipse(x, y, r * 0.39, r * 0.39, s);
    ellipse(x - r * 0.21, y - r * 0.29, r * 0.19, r * 0.19, white);
  }
  function blade(x, y, r, w, h, a = ice, b = blue, f = white) {
    part(x, y, r, w / 10, h / 20);
    panel("M-4 1L-5 -8L1 -20L5 -7L4 -1L0 2Z", a, 1.9);
    color("M1 -16L4 -6L3 0L0 1L-1 -7Z", b);
    color("M-4 -7L.5 -16L-1 -7L-3 -3Z", f);
    back();
  }
  function glint(x, y, r, f) {
    part(x, y, 0.19 + throb * 0.16, r, r);
    color("M-1 0L-.19 -.17L0 -1.24L.18 -.16L1 0L.16 .17L0 1.23L-.16 .15Z", f);
    back();
  }
  function link(x, y, X, Y, w, a, b, shine) {
    part(x, y, atan2(Y - y, X - x), hypot(Y - y, X - x) / 10, w / 10);
    panel("M-1 -2L2 -5L8 -4L11 -1L10 3L3 5L0 3Z", a, 1.55);
    color("M0 0L6 1L10 -1L9 2L3 4L0 2Z", b);
    color("M1 -2L3 -4L8 -3L5 -2Z", shine);
    back();
  }
  // Segmented counterweight: the last three links rotate forward during a sting.
  let aperture, scan;
  // Keep the glowing eyes inside their own visor, including during recoil.
  function visor(y) {
    part(0, y, 0, 1, aperture);
    c.translate(0, -y);
  }
  function scorpion() {
    const x = -4 + hit * 4 - wind * 1.5 - hurt * 3,
      y = -13 + 0.5 * beat + wind * 2 - hit + move * sin(t * 22);
    let tx = x - 12,
      ty = y - 3;
    const curve = [-2.88, -2.04, -1.17, -0.31, 0.34];
    for (let i = 0; i < 5; i++) {
      const a =
        curve[i] +
        sin(t * 4 - i * 0.5) * 0.075 -
        wind * 0.25 +
        hit * [1.13, 1.2, 0.92, 0.41, -0.18][i] +
        fall * 0.8;
      let u = tx + cos(a) * (8.4 + hit * 2.5),
        v = ty + sin(a) * (8.4 + hit * 2.5);
      link(tx, ty, u, v, 8 - i * 0.48, i % 2 ? burn : hot, rust, flare);
      tx = u;
      ty = v;
    }
    part(tx, ty, throb * 0.11 - wind * 0.9 + hit * 0.12);
    panel("M-3 2L-1 -6L7 -8Q15 -6 16 4Q10 0 7 1L4 4Z", burn);
    color("M-1 -3L1 -6L7 -7L11 -4L5 -4L1 -1Z", hot);
    panel("M7 -3Q18 -1 15 8Q12 2 6 1Z", charge > 0.4 ? flare : sil, 1.1);
    hub(3, -1, 2.6, ox, lime);
    if (charge > 0.26) glint(15, 6, charge * 5, white);
    back();
    function legs(far) {
      for (let i = 0; i < 3; i++) {
        let a = t * 15 + PI * (i + Number(far)),
          d = i - 1,
          f = x + d * 9 + (far ? 4 : 0),
          dx = move * cos(a) * 4,
          h = max(0, sin(a)) * move * 4,
          u = f + d * 5 + dx,
          v = y + 2 - h * 0.65;
        strut(f, y, u, v, 3, far ? ox : burn, 1.1);
        const px = f + d * 10 + dx,
          py = -1.25 - h;
        strut(u, v, px, py, 2.4, K, 0.8);
        part(
          u,
          v,
          atan2(py - v, px - u) - PI / 2,
          1,
          hypot(py - v, px - u) / 11,
        );
        panel("M-3 0L0 -3L3 0L1 7L0 11L-2 5Z", far ? rust : hot, 1.3);
        if (!far) color("M-2 0L0 -2L.3 0L-1 4Z", flare);
        back();
      }
    }
    function claw(far) {
      const X = x + (far ? 25 : 17) + hit * 4 - wind * 1,
        Y = y + (far ? -6 : 4) + throb * 0.7 - wind * 4;
      strut(x + 3, y, X, Y, 4, rust, 1.3);
      part(
        X,
        Y,
        (far ? -0.24 : 0.04) + wind * (far ? -0.42 : 0.19) - hit * 0.18,
        far ? 0.75 : 0.89,
      );
      part(1, 0, 0.23 + wind * 0.32 - hit * 0.25);
      panel("M-4 -1Q1 8 17 3Q14 10 1 9L-5 4Z", far ? ox : burn);
      back();
      panel("M-5 4L-8 -3L-3 -9L7 -9L18 -2L9 -2L6 2L3 1L1 5Z", far ? burn : hot);
      color("M-7 -2L-3 -7L7 -8L10 -6L1 -5L-3 -1Z", far ? hot : flare);
      color("M-6 0L0 -2L4 -4L3 0L0 4L-4 3Z", far ? rust : burn);
      hub(-3, 0.5, 2.1, steel);
      back();
    }
    legs(true);
    claw(true);
    part(x, y, wind * 0.08 - hit * 0.13);
    panel("M-16 -7L-10 -12L1 -11L12 -7L16 1L10 7L-5 8L-17 2Z", steel);
    color("M-15 -3L-7 2L12 -1L9 5L-5 6L-15 1Z", night);
    for (let j = 0; j < 3; j++) {
      part(-13 + j * 5, -7 - j * 0.4, -0.15);
      panel("M-4 2L-2 -4L2 -5L5 -1L3 5L-2 4Z", j === 1 ? burn : hot, 1.25);
      color("M-2 -2L1 -4L3 -2L-2 0Z", flare);
      back();
    }
    panel("M1 -6L-1 -13L7 -11L13 -13L18 -5L17 0L12 4L5 1Z", burn);
    color("M0 -11L6 -9L13 -11L16 -6L10 -7L7 -5Z", hot);
    color("M4 -7L12 -4L17 -6L16 -1L10 1L5 -2Z", K);
    visor(-2.83);
    color(
      "M6 -5L12 -3L11 -1L8 -2ZM14 -3L16 -4L15 -2Z",
      charge > 0.48 ? white : lime,
    );
    back();
    part(12, 2, 0.34 * hurt - 0.32 * wind + 0.41 * hit);
    panel("M-2 0L2 -1L4 4Z", sil, 1);
    back();
    back();
    legs(false);
    claw(false);
  }
  function kite() {
    const flap = sin(t * (move ? 10 : 6.3)) * 0.34,
      gl = charge > 0.48 ? white : ice;
    part(
      0,
      -21 + beat + hit * 2,
      -0.08 * beat + 0.18 * wind - 0.17 * hit - hurt * 0.26,
    );
    // Narrow whip-tail with a crystal rudder.
    let x = -8,
      y = 0;
    for (let i = 0; i < 5; i++) {
      const u = x - 4,
        v = y + 2.7 * sin(t * 7 - i * 0.83) - 1;
      strut(x, y, u, v, max(0.8, 2.6 - i * 0.45), i < 2 ? blue : sea, 0.7);
      x = u;
      y = v;
    }
    blade(x, y, -1.71 + beat * 0.3, 6, 7, sea, blue);
    function wing(far) {
      part(
        1,
        0,
        far ? -0.04 + flap * 0.31 : 0.02 - flap * 0.44,
        far ? 0.81 : 1,
        (far ? -1 : 1) * (0.94 + flap * 0.55 + 0.14 * wind - hit * 0.34),
      );
      panel(
        "M14 -2Q10 14 -9 20L-29 20L-19 13L-24 12L-14 6L-19 4L-7 -1Z",
        far ? deep : blue,
      );
      color("M11 1L-2 12L-24 19L-12 17L0 14L-7 15L5 8Z", far ? blue : sea);
      color("M-9 2L-18 11L-7 6L0 4L-16 15L-5 13L10 -1Z", far ? night : deep);
      color("M12 3Q6 14 -11 18L-21 19L-3 14L5 10Z", gl);
      color("M-10 8L-7 6L-6 8L-11 11ZM-1 5L3 2L0 7L-5 10Z", white);
      back();
    }
    wing(true);
    panel("M-19 -3L-9 -10L9 -9L24 -4L30 -9L27 1L18 7L4 8L-11 5Z", blue);
    color("M-16 -3L-6 -8L13 -7L20 -4L5 -4L-5 0Z", sea);
    color("M25 -2L22 3L14 6L2 6L10 2Z", ice);
    color("M-13 -3L0 -13L5 -7L-7 -2Z", ice);
    slash("M2 -7L-1 -1M-3 -6L-6 -1", deep, 1.4);
    wing(false);
    panel("M2 -5L10 -10L18 -9L22 -6L29 -9L26 -2L16 2L9 1Z", deep, 1.3);
    color("M5 -6L10 -9L18 -8L21 -6L12 -5Z", sea);
    color("M9 -6L20 -4L18 0L13 -1Z", K);
    visor(-2.99);
    color("M11 -5L18 -3L16 -1L13 -2Z", charge > 0.33 ? white : flare);
    back();
    part(18, 4, 0.24 * wind + 0.35 * hit - 0.29 * hurt);
    panel("M-4 1L2 -2L10 -2L15 -6L11 1L3 3Z", gl, 1.2);
    back();
    if (charge > 0.2) glint(29, 0, charge * 6, white);
    back();
  }
  function sentry() {
    const recoil = hit * 4,
      b = -22 + beat * 0.65 + 3 * wind + hit * 1.8;
    panel("M-24 -14Q-24 -21 -16 -22H11L19 -15L21 -7L16 -1H-17L-24 -7Z", night);
    for (let i = 0; i < 3; i++) {
      part(-15 + 12.6 * i, -9.5, t * 9 * move);
      ellipse(0, 0, 6.5, 6.5, steel, 1.25);
      hub(0, 0, 4.7, night, vio);
      slash("M0 -6L0 -4M0 4L0 6M-6 0H-4M4 0H6", sil, 0.9);
      back();
    }
    part(-1, b);
    panel("M-17 4L-15 -5L-7 -8H8L17 -5L19 4Z", vio);
    color("M-14 -4L-6 -6H8L15 -4L-8 -3L-13 1Z", orchid);
    slash("M-6 -2L-9 2M0 -2L-3 2M6 -2L3 2", K, 2);
    part(
      -3 - recoil,
      -15 + throb * 0.3,
      -wind * 0.2 + hit * 0.17 - hurt * 0.16,
    );
    strut(-11, -10, -18, -22, 1, sil, 1);
    hub(-18, -22, 3.3, ox, charge > 0.3 ? white : pink);
    panel("M-19 4L-19 -11L-11 -17L4 -17L13 -12L18 -4L14 10L1 13L-10 10Z", vio);
    color("M-17 -10L-10 -15H4L10 -12L-5 -12L-14 -5Z", orchid);
    color("M-15 -3L-7 3L10 2L13 9L0 11L-9 8Z", wine);
    panel("M-4 -11L10 -11L17 -6L16 1L3 3L-6 -3Z", K, 1.3);
    visor(-5);
    color("M-2 -8L10 -6L15 -8L14 -4L8 -2L2 -3Z", charge > 0.34 ? white : pink);
    ellipse(8 + 4 * scan, -5, 1.66, 1.9, charge > 0.34 ? pink : white);
    back();
    slash("M-15 0L-11 -4M-15 -4L-11 -8", K, 1.55);
    part(0, 6, 0.04 * beat + hit * 0.1);
    panel("M-9 -5H17L24 -7H30V7H19L14 5H-9Z", steel);
    color("M-5 -4H19V-1H-5Z", sil);
    panel("M14 -6H20V6H14Z", vio, 1.2);
    slash("M2 1H11", charge > 0.25 ? white : sea, 2);
    ellipse(30, 0, 4.5, 7.8, sil, 1.4);
    ellipse(31, 0, 3.3, 6, K);
    ellipse(31, 0, 1.65, 3 + charge * 1.7, charge > 0.56 ? white : pink);
    if (charge > 0.3) glint(33, 0, charge * 6.6, ice);
    hub(-5, 0, 6.9, wine, sea);
    back();
    back();
    back();
  }
  // A walking caldera, with a segmented molten chest and stone gauntlets.
  function basalt() {
    const ember = charge > 0.56 ? white : flare,
      coal = "#392634",
      clay = "#743035",
      slate = "#55404a";
    const x = -5 + hit * 9 - wind * 6 - hurt * 4,
      y = -70 + 2 * beat + 3 * move * sin(t * 12) + 9 * wind - hit * 3;
    function leg(far) {
      const phase = t * 6.3 + (far ? PI : 0),
        xx = far ? 26 : -24;
      const u = xx + move * 12 * cos(phase),
        v = -2 - 11 * move * max(0, sin(phase)),
        kx = u + 9,
        ky = v - 25;
      strut(x + 0.6 * xx, y + 22, kx, ky, 21, far ? ox : coal);
      part(u, v);
      panel(
        "M-17 -29L-7 -35L15 -31L19 -20L12 -14L23 -10L27 -1L13 2L-18 1L-21 -7Z",
        far ? ox : clay,
      );
      color("M-14 -27L-7 -33L12 -29L16 -23L4 -25L-12 -20Z", far ? clay : burn);
      color("M-18 -7L-11 -12L6 -8L15 -12L23 -5L23 -2H-17Z", coal);
      slash("M-12 -23L-4 -21L2 -16L10 -19L15 -16M-3 -20L-5 -13", hot, 3.4);
      slash("M3 0L6 -8M15 0L17 -7", K, 2.5);
      if (!far) slash("M-14 -27L-6 -30L2 -29", hot, 1.8);
      back();
    }
    function fist(X, Y, far, r) {
      part(X, Y, r, far ? 0.84 : 1);
      panel(
        "M-21 -9L-15 -24L2 -26L18 -16L23 4L14 18L-3 22L-19 15Z",
        far ? clay : burn,
      );
      color("M-17 -8L-12 -21L0 -23L13 -15L1 -16L-4 -10Z", hot);
      color("M-18 -6L-8 -13L7 -9L20 -2L19 7L9 15L-5 19L-17 13Z", coal);
      slash("M-17 -10L-5 -6L4 -10L11 -3L19 -4M-5 -6L-3 5", hot, 4);
      slash("M-12 -9L-5 -6L4 -10L9 -5", ember, 1.7);
      for (let i = 0; i < 3; i++) {
        part(-10 + i * 12, 7 + (i === 1 ? 3 : 0), -0.12 + i * 0.08);
        panel("M-6 -3L0 -7L6 -4L7 6L3 10L-5 8L-6 3Z", far ? coal : clay, 2.1);
        color("M-5 -2L0 -5L4 -3L-1 -2L-4 1Z", far ? rust : burn);
        slash("M-3 5L3 6", K, 1.2);
        back();
      }
      panel("M7 -12L17 -13L23 -5L17 4L9 1L4 -6Z", slate, 2);
      color("M7 -8L16 -11L20 -6L14 -7L10 -4Z", hot);
      back();
    }
    function arm(far) {
      const side = far ? 1 : -1,
        sx = x + 31 * side,
        sy = y - 14 + (far ? 2 : 0),
        swing = move * cos(t * 6.3) * (far ? -1 : 1);
      const ex = sx + side * (17 + 3 * wind) + 4 * swing,
        ey = sy + 26 + 6 * swing - (far ? 23 : 8) * hit - 14 * wind;
      const X =
          x +
          side * (far ? 56 : 39) +
          swing * 12 +
          (far ? 15 : 44) * hit -
          10 * wind,
        Y = y + (far ? 31 : 36) + 6 * swing - 38 * wind - 24 * hit;
      strut(sx, sy, ex, ey, 28, coal);
      strut(ex, ey, X, Y, 25, far ? clay : burn);
      part(sx, sy, side * (0.1 * swing + 0.2 * wind), side, 1);
      blade(12, -13, 0.26, 14, 26, burn, ox, hot);
      blade(21, -6, 0.7, 16, 22, hot, clay, flare);
      panel(
        "M-14 -10L-3 -24L13 -22L27 -12L30 6L19 19L-2 16L-15 1Z",
        far ? clay : slate,
      );
      color("M-12 -10L-3 -22L12 -20L22 -13L5 -14L-8 -3Z", far ? burn : hot);
      color("M-11 2L4 -8L17 -4L26 8L19 16L1 14Z", coal);
      slash("M-9 -9L4 -10L13 -2L24 -1M13 -2L10 7L14 12", burn, 5.3);
      slash("M-9 -9L4 -10L13 -2L22 -1M13 -2L10 7", ember, 1.95);
      slash("M18 -12L22 -7", hot, 2.2);
      back();
      part(ex, ey, -0.23 * side);
      panel("M-16 -1L-10 -12L9 -14L17 -8L14 11L-3 17L-14 8Z", clay);
      color("M-13 -1L-8 -10L8 -12L14 -7L1 -8Z", hot);
      slash("M-10 6L-3 1L2 5L12 -2", burn, 4);
      back();
      fist(X, Y, far, side * (-0.2 - swing * 0.3) + hit * 0.6 - wind * 0.42);
    }
    leg(true);
    leg(false);
    arm(true);
    part(x, y, -0.04 + wind * 0.12 - hit * 0.17);
    for (let i = 0; i < 3; i++) {
      let u = -26 + i * 10;
      blade(u, -25, -0.64 + i * 0.14, 17, 27 + i * 3, burn, coal, hot);
    }
    panel(
      "M-36 -19L-22 -32L7 -33L30 -26L40 -12L32 13L20 30L-8 33L-28 20L-37 1Z",
      hot,
    );
    color(
      "M-34 -14L-28 -22L-23 -8L-1 -17L12 -11L33 -17L29 -4L16 9L-3 8L-17 2Z",
      flare,
    );
    panel("M-31 -21L-15 -27L4 -14L2 -3L-11 5L-26 -1Z", clay, 2);
    color("M-30 -20L-15 -24L0 -14L-19 -16L-27 -12Z", burn);
    panel("M21 -15L32 -22L39 -10L31 1L21 -2Z", clay, 2);
    for (let j = 0; j < 3; j++) {
      part(4, 8 + j * 9, 0, 1 - j * 0.085, 1);
      panel("M-27 -6L-12 -4L6 3L21 -4L27 -4L22 3L8 10L-8 8L-23 3Z", coal, 1.8);
      color("M-22 -4L-12 -2L6 4L21 -2L13 3L7 7L-9 5Z", clay);
      slash("M-17 -2L5 5L17 1", burn, 1.6);
      back();
    }
    part(12, -2, 0, 1 + 0.08 * throb + 0.1 * wind);
    panel("M0 -14L12 -7L11 4L2 15L-9 9L-11 -4Z", burn, 2);
    color("M0 -11L8 -5L9 3L2 11L-5 5L-6 -3Z", hot);
    color("M-1 -8L5 -3L4 2L1 7L-3 3L-3 -3Z", ember);
    back();
    // Hollow basalt mask with two crown flues.
    part(
      8 + 5 * hit,
      -32 + wind * 4 + beat,
      wind * 0.2 - hit * 0.2 - hurt * 0.2,
    );
    blade(-10, -9, -0.32, 16, 20, clay, coal, burn);
    blade(10, -8, 0.42, 15, 21, slate, coal, burn);
    for (let i = 0; i < 3; i++) {
      const rise = (t * 1.7 + i * 0.37) % 1;
      part(
        -7 + 8 * i + 3 * sin(t * 6 + i),
        -16 - rise * 14 - 7 * wind,
        rise * 0.45,
        0.45 + 0.44 * wind,
      );
      c.globalAlpha *= 1 - rise * 0.67;
      color("M-3 1L-5 -7L-1 -13L0 -8L4 -9L3 0Z", hot);
      color("M-2 -2L0 -8L2 -1Z", flare);
      back();
    }
    panel(
      "M-20 -9L-14 -19L-1 -15L15 -18L22 -9L21 4L15 7L15 15L8 21L-9 17L-18 6Z",
      clay,
    );
    color("M-18 -9L-13 -16L1 -12L12 -16L19 -10L9 -7L3 -4L-5 -9Z", burn);
    color("M-15 -7L4 -2L18 -8L15 1L5 5L-11 1Z", K);
    visor(-0.79);
    color("M-12 -4L1 0L-2 3L-9 0ZM8 0L17 -5L14 0L9 3Z", ember);
    back();
    // A blast forces the two halves of the lava mask apart.
    const gape = 1.63 * wind + 4.42 * hit + 1.11 * hurt;
    if (gape > 0.53) panel("M-11 6L1 4L16 4L12 14L-6 14Z", ember, 1.63);
    part(0, gape);
    panel("M-13 6L-4 5L5 8L16 4L16 13L9 20L-6 17L-12 13Z", coal, 2);
    slash("M-9 8L-2 10L2 8L8 11L14 8M0 14L7 16", hot, 2.35);
    back();
    slash("M-15 -12L-8 -13L-3 -10M6 -11L12 -13", hot, 2);
    back();
    back();
    arm(false);
  }
  // Frost wyrm. Wing spars pivot at the shoulders; talons flex independently.
  function frost() {
    const pulse = sin(t * (move ? 8.4 : 5.6)),
      flap = 0.4 * pulse + 0.12 * wind - 0.18 * hit,
      glow = charge > 0.47 ? white : ice;
    let X = 5 * hit - 4 * wind,
      Y = -53 + beat * 1.6 - 3 * pulse + hit * 4;
    function fin(far) {
      part(
        (far ? 7 : -10) + X,
        Y - (far ? 19 : 14),
        (far ? 0.44 : -0.14) + flap * 0.36,
        far ? 0.73 : 0.96,
        (far ? 0.91 : 0.9) + 0.22 * flap,
      );
      panel(
        "M0 6L-3 -39L-23 -58L-48 -54L-64 -39L-75 -19L-58 -24Q-52 -22 -54 -5L-43 -10Q-31 -12 -32 3L-19 -4L-8 5Z",
        far ? deep : blue,
      );
      color("M-19 -49L-58 -32L-72 -21L-58 -41L-45 -51Z", far ? blue : sea);
      color(
        "M-18 -42L-58 -25L-52 -19L-45 -14L-28 -25L-34 -11L-21 -9L-10 -15Z",
        far ? night : deep,
      );
      color("M-20 -45L-37 -28L-50 -16L-45 -27Z", far ? blue : sea);
      color("M-8 -41L-15 -10L-28 -8Z", far ? blue : sea);
      slash(
        "M-58 -24L-26 -46M-45 -10L-22 -45M-19 -5L-9 -38",
        far ? K : deep,
        4.3,
      );
      slash(
        "M-58 -24L-26 -46M-45 -10L-22 -45M-19 -5L-9 -38",
        far ? blue : ice,
        1.35,
      );
      panel(
        "M1 8L-9 -3L-13 -37L-27 -49L-53 -47L-67 -32L-79 -24L-65 -45L-49 -58L-21 -61L-4 -45L7 -6Z",
        far ? blue : sea,
        2.3,
      );
      color(
        "M-72 -31L-49 -55L-24 -59L-8 -46L-23 -51L-50 -50Z",
        far ? sea : white,
      );
      color("M-21 -49L-8 -43L1 -9L-5 -18L-9 -36Z", far ? deep : blue);
      blade(-24, -53, -0.49, 10, 15, ice, blue);
      blade(-51, -15, -2.7, 7, 14, sea, blue);
      if (!far) glint(-22, -56, 3 + 3 * wind, white);
      back();
    }
    function claw(x, y, r, far) {
      part(x, y, r, 0.85);
      panel("M-7 -17L6 -15L5 -5L13 3L11 8L-1 7L-9 2Z", far ? deep : blue);
      color("M-5 -12L1 -13L3 -5L10 3L1 1L-5 -5Z", far ? blue : sea);
      for (let j = 0; j < 3; j++) {
        part(
          -4 + j * 6,
          4 - j * 0.7,
          -0.21 - 0.14 * j + wind * 0.3 - hit * 0.44,
        );
        panel("M-3 -2L3 -2Q7 3 5 11L-1 6Z", far ? sea : ice, 1.9);
        back();
      }
      back();
    }
    fin(true);
    let px = X - 17,
      py = Y + 10;
    for (let i = 0; i < 7; i++) {
      const qx = px - 8.3,
        qy = py + sin(0.52 * i + t * 3.5) * 3.8 + 0.45 * i;
      link(px, py, qx, qy, 16 - i * 1.6, blue, deep, ice);
      if (i % 2 === 0) blade(qx, qy - 3, -0.52, 6, 9 - i * 0.6, sea, blue);
      px = qx;
      py = qy;
    }
    blade(px, py, -1.92 + beat * 0.43, 11, 10, ice, blue);
    strut(X + 13, Y + 5, X + 28, Y + 26, 11, deep);
    claw(X + 31, Y + 37, -0.3, true);
    part(X, Y, wind * 0.19 - hit * 0.12 - hurt * 0.21);
    panel(
      "M-32 -4L-17 -20L1 -20L9 -24L14 -43L26 -56L44 -53L40 -32L32 -20L31 4L22 20L2 26L-18 18L-31 10Z",
      blue,
    );
    color(
      "M-27 3L-15 7L-4 0L6 6L17 -9L13 -18L24 -41L30 -49L40 -44L30 -14L25 7L12 23L-10 19Z",
      deep,
    );
    panel(
      "M35 -44L43 -45L38 -32L34 -18L33 -6L34 1L24 18L11 24L0 21L15 9L22 -4L25 -22Z",
      sea,
      2,
    );
    color("M39 -41L29 -16L27 4L15 19L26 11L31 -1L31 -16Z", ice);
    slash(
      "M28 -33L38 -32M25 -22L35 -21M23 -11L33 -8M19 0L30 4M14 11L24 15",
      deep,
      1.9,
    );
    for (let j = 0; j < 3; j++)
      blade(12 + j * 3, -21 - j * 9, -1.32 + j * 0.16, 10, 15, ice, blue);
    for (let j = 0; j < 3; j++) {
      part(3 + j * 5, -3 - j * 7);
      color("M-7 -4L4 -7L-1 2Z", sea);
      back();
    }
    back();
    part(X - 11, Y + 12, 0.22 * beat - 0.24 * hit);
    panel("M-11 -11L-1 -17L9 -10L13 0L6 13L-5 20L-15 15L-12 6L-18 -1Z", blue);
    color("M-14 -1L-8 -10L2 -13L8 -8L-7 -4L-7 3Z", sea);
    claw(-6, 22, -0.65 + wind * 0.34 - hit * 0.28, false);
    back();
    fin(false);
    part(X + 15, Y + 4, -0.36 + 0.16 * beat + wind * 0.62 - hit * 0.58);
    strut(0, -8, 9, 8, 10, deep);
    blade(8, 8, -1.68, 8, 11, sea, blue);
    claw(11, 19, 0.24, false);
    back();
    // A hinged lower jaw around a crystalline breath chamber.
    part(
      X + 36 + hit * 7 - wind * 5,
      Y - 40 + wind * 6 + 4 * hit + throb,
      -0.02 + wind * 0.25 - hit * 0.15 - hurt * 0.23,
    );
    blade(-6, -6, -0.97, 16, 29, sea, blue);
    blade(-9, 5, -1.42, 15, 22, ice, blue);
    blade(7, -13, 0.1, 10, 15, ice, sea);
    part(5, 7, 0.17 + 0.16 * wind + 0.49 * hit + 0.05 * beat + 0.13 * hurt);
    panel("M-9 -4L10 -1L34 0L31 6L14 11L-5 7Z", deep);
    color("M-6 3L21 3L31 2L28 5L11 9Z", sea);
    panel("M14 2L16 -4L20 2M24 2L25 -3L28 1", white, 1.4);
    back();
    panel(
      "M-21 -10L-10 -15L-5 -22L4 -16L13 -18L22 -6L36 -4L41 3L37 8L13 7L4 14L-6 12L-10 19L-19 8L-26 8L-17 -1Z",
      blue,
    );
    color(
      "M-18 -9L-9 -13L-5 -19L4 -12L11 -15L21 -4L34 -3L37 0L17 -1L8 -5L-6 -3Z",
      ice,
    );
    color("M-22 6L-14 -1L-3 3L12 1L4 11L-6 8L-11 15L-16 6Z", deep);
    panel("M-8 -9L16 -4L20 -6L16 2L6 3L-2 -2Z", K, 1.7);
    visor(-2.71);
    color("M0 -6L14 -3L12 0L7 0Z", charge > 0.47 ? white : flare);
    c.translate(1.88 * scan, 0);
    color("M8 -4L11 -4L10 1L8 -1Z", K);
    back();
    color("M17 1L32 0L34 4L13 5Z", sea);
    color("M30 -1L35 0L34 2L31 2Z", K);
    panel("M13 7L19 7L17 15ZM27 7L33 7L29 13Z", white, 1.55);
    slash("M-15 3L-8 6L-13 10M-9 -12L-4 -15L2 -12", ice, 1.75);
    if (charge > 0.12) glint(39, 8, charge * 9, glow);
    back();
  }
  // Four-beat feline gait. Hip-to-paw offsets use opposite phases on each side.
  function coil() {
    const X = -4 + 5 * hit - 6 * wind,
      Y = -57 + beat * 1.1 + 8 * wind - 5 * hit + move * 2 * sin(t * 15);
    const neon = charge > 0.54 ? white : sea;
    let x = X - 32,
      y = Y - 5;
    for (let j = 0; j < 9; j++) {
      const theta =
        -2.99 +
        0.402 * j +
        sin(t * 4.1 - j * 0.64) * 0.135 -
        0.21 * wind +
        0.35 * hit;
      const u = x + cos(theta) * 10,
        v = y + sin(theta) * 10;
      link(
        x,
        y,
        u,
        v,
        11 - j * 0.32,
        j % 2 ? vio : steel,
        night,
        j % 2 ? orchid : sil,
      );
      if (j % 2 === 1) hub(u, v, 3.9, night, neon);
      x = u;
      y = v;
    }
    part(x, y, throb * 0.23 - wind * 0.4);
    panel("M-5 -2L2 -9L8 -6L21 -8L14 -1L22 2L8 6L2 8L-4 4Z", vio);
    color("M-1 1L3 -6L7 -4L16 -6L9 0L16 1L4 5Z", neon);
    if (charge > 0.3) glint(15, -3, charge * 8, white);
    back();
    function limb(front, near) {
      const s = front ? 1 : -1,
        phase = t * 7.3 + (front ? PI : 0) + (near ? 0 : PI),
        step = sin(phase) * move;
      const lift = move * max(0, cos(phase));
      const root = X + s * 29 + (near ? -4 : 5),
        top = Y + 1;
      const endX =
        s * (front ? 35 : 38) +
        (near ? -6 : 9) +
        14 * step +
        (front ? (near ? 14 : 21) * hit : 0);
      const endY = -2 - lift * 15 - (front && near ? hit * 30 : 0) - fall * 3;
      const kneeX = root + 11 * s * -1 + 9 * step + (front ? 0 : 9),
        kneeY = top + 20 - lift * 5;
      const ankleX = endX - 3,
        ankleY = endY - 11;
      strut(root, top, kneeX, kneeY, 17, near ? steel : night);
      strut(kneeX, kneeY, ankleX, ankleY, 13, near ? steel : night);
      link(
        kneeX,
        kneeY,
        ankleX,
        ankleY,
        18,
        near ? vio : wine,
        night,
        near ? orchid : vio,
      );
      part(kneeX, kneeY, -0.18 + 0.14 * step, 0.85);
      panel(
        "M-12 -6L-4 -13L9 -9L12 2L6 11L-6 9L-14 1Z",
        near ? steel : night,
        2.2,
      );
      hub(0, -1, 7, near ? night : steel, near ? neon : vio);
      back();
      part(endX, endY, -lift * 0.15 - hit * (front ? 0.08 : 0));
      panel(
        "M-12 -2L-10 -12L-4 -17L7 -16L10 -11L18 -8L21 0L7 2H-10Z",
        near ? vio : wine,
        2.3,
      );
      color("M-9 -3L-7 -8L1 -7L7 -10L17 -6L18 -1L-4 1Z", night);
      color("M-7 -11L-3 -15L6 -14L8 -10L3 -11Z", near ? orchid : vio);
      for (let j = 0; j < 3; j++) {
        part(4 + 6 * j, -6, 0.08, front ? 1 : 0.85);
        panel("M-2 1L3 -1L6 6L0 5Z", near ? ice : sil, 1.45);
        back();
      }
      back();
    }
    limb(false, false);
    limb(true, false);
    part(X, Y, -0.05 + wind * 0.16 - hit * 0.1);
    panel(
      "M-47 -13L-29 -25L-15 -23L-2 -27L22 -29L37 -22L45 -6L39 13L19 20L1 13L-15 13L-35 17L-46 6Z",
      steel,
    );
    color("M-38 -9L-14 -8L13 0L36 -6L38 11L22 18L1 11L-17 11L-30 13Z", night);
    panel("M-36 -18L-24 -26L-5 -31L23 -28L34 -21L16 -10L-7 -8L-28 -10Z", vio);
    color("M-29 -20L-6 -29L21 -26L26 -23L-2 -23L-19 -16Z", orchid);
    for (let i = 0; i < 4; i++) {
      part(-21 + i * 10, -20 - i * 0.4, 0.14);
      panel("M-3 3L-8 -14L-4 -21L3 -16L7 3Z", night, 2.1);
      color("M-5 -14L-4 -18L1 -14L3 -5L-2 -6Z", neon);
      slash("M-2 -1H4", vio, 2.5);
      back();
    }
    panel("M-19 -14L7 -14L15 -4L6 7L-19 6L-26 -6Z", night, 2.1);
    slash("M-16 -9L-12 3M-8 -9L-4 3M0 -9L4 3", neon, 3);
    back();
    limb(false, true);
    part(X - 33, Y, move * 0.17 * sin(t * 7));
    panel("M-15 -14L-5 -22L9 -19L20 -9L17 4L6 18L-9 18L-16 7Z", vio);
    color("M-13 -12L-5 -20L9 -16L15 -10L-4 -14L-10 -7Z", orchid);
    color("M-14 -4L-4 4L11 1L14 -2L14 5L5 15L-8 16L-14 7Z", wine);
    hub(0, -1, 10, night, sil);
    color("M0 -7L-6 1H-1L-3 7L6 -2H1L4 -7Z", sea);
    back();
    limb(true, true);
    part(X + 19, Y - 1, wind * 0.26 - hit * 0.43 + move * 0.14 * cos(t * 7));
    panel("M-17 -10L-9 -25L4 -28L18 -21L24 -8L18 10L6 20L-10 19L-19 9Z", vio);
    color("M-14 -8L-7 -21L4 -25L14 -19L4 -20L-4 -17Z", orchid);
    color("M-16 -4L-1 2L14 -4L20 -9L16 8L6 17L-9 16L-16 7Z", wine);
    hub(-3, -1, 13.2, steel, night);
    ellipse(-3, -1, 8, 8, night, 2.3, neon);
    part(-3, -1, t * 1.7);
    slash("M0 -10V-13M9 6L11 7M-9 6L-11 7", orchid, 2.2);
    back();
    color("M-2 -8L-9 0H-4L-7 7L4 -3H-1L1 -8Z", neon);
    back();
    // Head and layered mane. The jaw opens under the front mask.
    part(
      X + 44 + hit * 6,
      Y - 31 - 5 * wind + 3 * hit,
      wind * 0.18 - hit * 0.11 - 0.07 * beat - hurt * 0.23,
    );
    panel("M-7 -13L-9 -35L7 -23L13 -24L23 -36L25 -14L20 3L-8 12Z", wine);
    color("M14 -20L21 -31L22 -18Z", pink);
    for (let j = 0; j < 3; j++) {
      part(-14, -6 + 9 * j, -0.18 - j * 0.28, 0.91);
      panel(
        "M1 -10L-19 -15L-15 -8L-31 -9L-18 5L-4 9L5 5Z",
        j === 1 ? steel : vio,
        2.3,
      );
      color("M-26 -7L-8 -6L0 4L-15 0Z", j === 1 ? neon : orchid);
      color("M-19 0L-10 3L1 4L-5 8L-14 5Z", night);
      back();
    }
    part(6, 10, 0.18 + wind * 0.12 + hit * 0.41 + 0.19 * hurt);
    panel("M-13 -3L17 -5L24 -2L22 8L10 14L-5 11L-11 3Z", steel, 2.5);
    color("M2 5L20 1L18 6L8 9Z", orchid);
    panel("M7 0L10 -8L13 0M16 0L20 -6L22 1", sil, 1.5);
    back();
    panel(
      "M-21 -9L-21 -36L-6 -23L9 -25L23 -15L24 -5L32 1L31 9L18 14L4 11L-3 16L-17 9Z",
      vio,
    );
    color("M-18 -30L-8 -19L7 -23L17 -16L3 -15L-2 -8L-11 -13L-17 -12Z", orchid);
    color("M-17 -26L-10 -18L-17 -16Z", wine);
    color(
      "M-10 -8L-4 1L8 4L18 -1L24 -5L32 3L29 8L17 12L3 9L-2 14L-14 8Z",
      night,
    );
    panel("M-13 -14L6 -12L15 -6L21 -10L24 -6L21 1L11 4L-2 1L-10 -6Z", K, 2);
    visor(-4.04);
    color(
      "M-7 -9L7 -7L13 -3L8 0L1 -2ZM16 -3L21 -7L20 -2Z",
      charge > 0.3 ? white : pink,
    );
    c.translate(2 * scan, 0.4 * scan);
    slash("M-2 -6L5 -5", white, 1.6);
    back();
    panel("M2 3L12 1L21 -2L31 1L29 7L20 11L8 8Z", sil, 1.8);
    color("M10 4L20 0L27 2L23 5Z", white);
    color("M24 1L32 2L31 6L27 7L23 4Z", K);
    panel("M6 7L13 8L11 21L7 24L4 13ZM22 10L28 8L25 19L22 21Z", ice, 1.85);
    hub(-11, 2, 7.2, night, neon);
    slash("M-3 3L0 6M0 1L4 4", vio, 1.7);
    if (charge > 0.2) glint(10, -4, charge * 7, white);
    back();
    if (charge > 0.25) {
      part(X, Y - 32, 0, 1, 1 + throb * 0.14);
      c.globalAlpha *= min(1, charge);
      slash("M-34 -1L-28 -16L-18 -13L-17 -22L-5 -12L2 -20L10 -10", deep, 5);
      slash("M-34 -1L-28 -16L-18 -13L-17 -22L-5 -12L2 -20L10 -10", ice, 2);
      back();
    }
  }
  const models = { scorpion, kite, sentry, basalt, frost, coil };
  // Match neutral silhouettes to the hitboxes while leaving room for lunges.
  const sizes = {
    scorpion: [0.96, 1],
    kite: [0.91, 1.03],
    sentry: [0.97, 1.07],
    basalt: [1, 1],
    frost: [0.95, 0.95],
    coil: [1.02, 1.05],
  };
  window.ExpeditionFoe = function (
    ctx,
    type,
    seconds = 0,
    state = "idle",
    p = 0,
  ) {
    if (!Object.prototype.hasOwnProperty.call(models, type)) return false;
    c = ctx;
    t = seconds;
    p = min(1, max(0, p || 0));
    move = state === "move" ? 1 : 0;
    wind =
      state === "windup"
        ? sin(p * PI * 0.5)
        : state === "attack"
          ? max(0, 1 - p * 6)
          : 0;
    hit = state === "attack" ? sin(PI * Math.pow(p, 0.63)) : 0;
    hurt = state === "hurt" ? sin(PI * Math.pow(p, 0.58)) : 0;
    beat = sin(4.5 * t);
    throb = sin(t * 8);
    charge = wind + 0.52 * hit;
    fall = state === "dead" ? p : 0;
    const blink =
      state === "idle" || move
        ? max(0, 1 - Math.abs((t % 4.12) - 3.66) * 11)
        : 0;
    const mechanical = type === "sentry" || type === "basalt";
    const close = max(hurt, min(1, fall * 5), mechanical ? 0 : blink);
    aperture = (1 - 0.94 * close) * (1 - 0.44 * wind + 0.11 * hit);
    scan = (1 - wind - hit) * sin(t * 2.9) + wind;
    const big = type === "basalt" || type === "frost" || type === "coil";
    edge = big ? 2.75 : 1.55;
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    if (fall) {
      c.globalAlpha *= 1 - fall * fall;
      c.scale(1 + 0.11 * fall, 1 - 0.86 * fall);
      c.rotate(-0.24 * fall);
    }
    if (hurt) {
      c.translate(-hurt * (big ? 3 : 1), 0);
      c.rotate(-0.075 * hurt);
    }
    c.scale(sizes[type][0], sizes[type][1]);
    models[type]();
    c.restore();
    c = null;
    return true;
  };
})();
