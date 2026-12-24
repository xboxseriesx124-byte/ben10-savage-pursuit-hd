/* Classic campaign surfaces. All geometry below is local to the top-left
   of the collision rectangle. No sprite, physics or animation state is set. */
window.HDDecks = (() => {
  "use strict";
  const K = "#161528",
    plum = "#3b1c30",
    bark = "#6e3027",
    amber = "#de7130",
    ochre = "#ed9a42",
    sun = "#ffe38a",
    white = "#fffbd5",
    leaf = "#a4e932",
    deep = "#164546",
    sea = "#20617a",
    sky = "#6cd1d1",
    ice = "#93ffef",
    aqua = "#25efdc",
    bronze = "#924b2a",
    gold = "#ffbf46",
    mint = "#b9ff49";
  const { sin, PI, min, max, abs } = Math;
  const tau = 2 * PI,
    sat = (n) => max(0, min(n, 1)),
    ease = (n) => ((n = sat(n)), n * n * (3 - 2 * n));
  const paths = new Map(),
    owners = new WeakMap(),
    cached = new Map(),
    pools = new Map(),
    batch = new Map();
  let c,
    blank,
    now = -1;
  function ink(p, f, s = K, z = 1.35) {
    if (typeof p === "string") {
      if (!paths.has(p)) paths.set(p, new Path2D(p));
      p = paths.get(p);
    }
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.lineWidth = z;
      c.strokeStyle = s;
      c.stroke(p);
    }
  }
  const flat = (p, f) => ink(p, f, null);
  function chain(points, closed) {
    const p = new Path2D();
    p.moveTo(points[0], points[1]);
    for (let j = 2; j < points.length; j += 2)
      p.lineTo(points[j], points[j + 1]);
    if (closed) p.closePath();
    return p;
  }
  const poly = (f, ...pts) => flat(chain(pts, true), f);
  const rim = (f, ...pts) => ink(chain(pts, true), f, K, 1.6);
  const stroke = (s, z, ...pts) => ink(chain(pts, false), null, s, z);
  function ellipse(x, y, rx, ry, f, s = null, z = 1) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, tau);
    ink(p, f, s, z);
  }
  function grad(y, h, ...cols) {
    const g = c.createLinearGradient(0, y, 0, h);
    cols.forEach((color, i) => g.addColorStop(i / (cols.length - 1), color));
    return g;
  }
  function glow(x, y, rx, ry, col, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, col + "00");
    c.globalAlpha *= opacity;
    ellipse(0, 0, 1, 1, g);
    c.restore();
  }
  function place(x, y, r = 0, sx = 1, sy = sx) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(sx, sy);
  }
  function sprig(x, y, angle, size = 1) {
    place(x, y, angle, size);
    ink("M0 0 Q-2.4 -4 3.5 -8.4 Q5 -1.9 0 0Z", "#3ba435", K, 0.89);
    flat("M0 -.25 Q1 -4 3.45 -7.9 Q4.1 -3.1 0 -.25Z", leaf);
    ink("M.2 -.4 Q2.3 -5.5 3.4 -7.5", null, "#dbff6c", 0.52);
    c.restore();
  }
  function moss(w, x, length, side) {
    // A broken green silhouette, mostly below the walkable line.
    place(x, 0, 0, side, 1);
    const p = new Path2D();
    p.moveTo(-1, 3.4);
    p.lineTo(2, 0.7);
    p.lineTo(length - 1, 0.7);
    p.lineTo(length + 1, 3.5);
    p.lineTo(length - 4, 4.4);
    p.lineTo(length - 5, 6);
    p.lineTo(length - 8, 4.4);
    p.lineTo(7, 5.2);
    p.lineTo(4.5, 9);
    p.lineTo(3.1, 6);
    p.lineTo(-0.9, 7.5);
    p.closePath();
    ink(p, "#22623b", K, 0.99);
    poly(
      "#69ba24",
      -0.6,
      3,
      2,
      0.7,
      length - 1,
      0.7,
      length,
      2.8,
      length - 7,
      3.6,
      6.3,
      3,
      4.5,
      6,
      3.4,
      4,
      0.4,
      5,
    );
    poly(
      "#c7ee39",
      1.4,
      1.4,
      length - 2,
      0.8,
      length - 4,
      2.7,
      length - 6,
      2.1,
      7,
      2.8,
      6.1,
      1.9,
      2,
      3,
    );
    stroke("#f3ff8b", 0.65, 2, 1.1, length - 4, 1.1);
    c.restore();
  }
  function rope(x, y, side) {
    place(x, y, 0, side, 1);
    ink(
      "M-3.6 1 L2.3 1 L4.3 5 L3.7 13.8 L1 16.8 L-3 16 L-4.6 12.6 L-4.8 5Z",
      plum,
      K,
      1.26,
    );
    for (let j = -1; j <= 1; j++) {
      place(2.4 * j, 0);
      ink(
        "M-1 1 L.8 .9 L1.6 4 L1.4 12 L-.35 15.45 L-2.3 15 L-.75 11.4 L-.8 5 L-2.1 2Z",
        grad(0, 14, sun, "#efae54", "#b36430", "#6d3729"),
        K,
        0.7,
      );
      stroke("#fff1b3", 0.64, -1, 1.5, 0.25, 4.7, 0.23, 8.1);
      c.restore();
    }
    ink("M-5 .8 L3 .55 L4 2.3 L-4.1 3Z", "#f2c273", K, 0.9);
    stroke(white, 0.56, -4, 1.25, 2, 1.14);
    c.restore();
  }
  function lumber(w, kind) {
    const mid = w / 2;
    // Deep purple occlusion, carved underside, angled split grain and two turns of rope.
    rim(
      plum,
      0,
      3,
      4,
      0.88,
      w - 4,
      0.88,
      w,
      4.8,
      w - 1,
      11,
      w - 4,
      14,
      w - 18,
      14.7,
      w - 20.7,
      16,
      mid + 11,
      15.4,
      mid + 8,
      16.9,
      mid - 6,
      15.6,
      22,
      16.4,
      19.4,
      14.4,
      4.4,
      14,
      -0.3,
      10.5,
    );
    poly(
      "#884126",
      3,
      7,
      w - 3,
      7,
      w - 4,
      11.6,
      w - 22,
      13,
      mid + 1,
      13.5,
      8,
      12.4,
    );
    poly(
      "#e28231",
      2,
      4,
      w - 2,
      3,
      w - 2,
      9,
      w - 15,
      10.65,
      w - 18,
      10.1,
      mid + 7,
      11.7,
      mid - 8,
      11,
      4.5,
      11.5,
    );
    poly(
      "#a65125",
      0,
      8.5,
      10,
      10,
      mid - 10,
      8,
      mid - 16,
      10.5,
      18,
      11.7,
      4,
      11.6,
    );
    poly("#ffb542", w - 9, 5.6, w - 28, 8.5, mid + 2, 7.7, mid - 4, 5);
    poly("#804123", mid + 4, 12.7, w - 17, 9.4, w - 26, 12.1);
    stroke("#421f29", 0.8, 18, 7.7, mid - 14, 6.9, mid - 9, 8.4, mid + 5, 8);
    stroke("#f8b641", 0.61, 20, 12, mid - 13, 11.6, mid - 7, 12.45);
    stroke("#50282c", 0.85, w - 5, 7, w - 20, 7.1, w - 24, 8.6, w - 31, 9);
    if (kind !== "lift") {
      place(mid + 4, 9.7, -0.066, 0.92, 0.72);
      ink(
        "M-9 -.3 L-4 -3 L2 -3.6 L6 -1 L10 -.8 L5 .8 L0 2.9 L-5 1.8Z",
        "#ae5224",
        "#6b2b23",
        0.81,
      );
      flat("M-3.4 0 L-.8 -1.6 L2 -1.3 L4.5 .3 L-.9 1Z", plum);
      stroke("#ffe578", 0.68, -6, 0, -2, -2.2, 1, -2.6);
      c.restore();
    }
    // The inner edge of the top outline is at the physical surface.
    rim(
      ochre,
      0.4,
      4.5,
      3.8,
      0.82,
      w - 3.6,
      0.82,
      w - 0.4,
      4.5,
      w - 6.3,
      5.4,
      w * 0.67,
      5,
      mid - 11,
      5.5,
      12,
      4.8,
    );
    poly(
      sun,
      2.2,
      3.6,
      4.6,
      1.52,
      w - 4,
      1.52,
      w - 8,
      3.6,
      mid + 8,
      2.9,
      mid - 8,
      4,
    );
    stroke("#fff2aa", 0.76, 5, 1.65, w - 4.4, 1.65);
    for (let i = 1; i <= 4; i++) {
      const x = (w * i) / 5;
      stroke("#744025", 0.88, x, 1.44, x - 2, 4.7);
      stroke("#fff9bd", 0.65, x + 1, 1.65, x - 0.6, 4);
    }
    for (const side of [1, -1]) {
      place(side > 0 ? 0 : w, 0, 0, side, 1);
      ink(
        "M.4 5 L4.3 3.9 L7.4 5 L8.8 9.3 L6.5 12.7 L2.7 13.2 L-.3 9.7Z",
        grad(5, 13, sun, "#f7a447", "#a64c26"),
        K,
        1.15,
      );
      ink(
        "M2 8 L3.5 6 L6.1 7 L6.3 9.1 L4.5 10.8 L3 9.5 L4.25 8.1",
        null,
        bark,
        0.8,
      );
      c.restore();
    }
    const n = kind === "break" ? 11 : 15;
    rope(n, 0, 1);
    rope(w - n, 0, -1);
    moss(w, 0.1, n - 2, 1);
    moss(w, w - 0.1, n - 2, -1);
    sprig(1.1, 5.9, -1.91, 0.88);
    sprig(w - 1.1, 5.1, 0.83, 0.81);
    if (kind === "arena") {
      for (const x of [n + 3.5, w - n - 1]) {
        const s = x < mid ? 1 : -1;
        place(x, 14, 0, s, 0.87);
        ink("M0 -.3 Q-4 6 2.7 9 L2.5 14", null, K, 1.83);
        ink("M0 -.3 Q-4 6 2.7 9 L2.5 14", null, "#76a831", 0.86);
        sprig(-1.6, 4.3, -2.5, 0.66);
        sprig(1.5, 8.7, 1.3, 0.72);
        sprig(2.4, 12.2, 2.3, 0.61);
        c.restore();
      }
      sprig(w - 21, 3.2, 0.66, 0.78);
      sprig(w - 22, 3.1, -0.88, 0.56);
    }
  }
  function stone(w, kind, t) {
    const m = w * 0.5,
      f = kind === "break";
    rim(
      "#14273c",
      0,
      4.9,
      4.5,
      0.82,
      w - 4.5,
      0.82,
      w,
      5.6,
      w - 3.1,
      13.1,
      w - 8.4,
      16.1,
      w - 19,
      16.3,
      w - 23,
      18.7,
      m + 10,
      18.7,
      m + 6,
      21,
      m - 6,
      21,
      m - 10,
      18.7,
      22,
      18.7,
      18.6,
      16.3,
      8.3,
      16.25,
      3,
      12.8,
    );
    poly(
      "#276077",
      1.2,
      5.4,
      w - 1,
      5.4,
      w - 6,
      12,
      w - 16,
      13.4,
      w - 22.2,
      16.8,
      m + 6,
      17,
      m - 6,
      16.3,
      22,
      16.5,
      18.3,
      13.5,
      6,
      13,
    );
    poly(
      "#12384c",
      3,
      6,
      w - 5,
      6,
      w - 9,
      11,
      w - 23,
      14,
      m + 7,
      14.9,
      m - 7,
      14.9,
      17,
      13.6,
      4.6,
      10.2,
    );
    poly("#3e7f93", 8, 11, 18, 6, 31, 6, 22, 14.2, 18, 14.2);
    poly(
      "#1f4c63",
      m + 9,
      12.2,
      w - 24,
      6.4,
      w - 9,
      6.1,
      w - 25,
      13.8,
      m + 8,
      15.2,
    );
    rim(
      "#36859b",
      0.1,
      5,
      4.8,
      0.82,
      w - 4.8,
      0.82,
      w - 0.1,
      5,
      w - 4,
      6.55,
      5.5,
      6.55,
    );
    poly(
      "#61d6d6",
      2.2,
      4.5,
      5.8,
      1.6,
      w - 5,
      1.6,
      w - 8.6,
      4.2,
      m + 4,
      4,
      m,
      5.55,
      21,
      4.4,
    );
    stroke("#ceffef", 0.84, 5.2, 1.92, w - 5.8, 1.92);
    for (let i = 1; i <= 6; i++) {
      const x = (w * i) / 7;
      stroke("#256477", 0.85, x, 1.6, x - 2.9, 5.8);
      stroke("#a1fff1", 0.6, x + 1, 1.6, x - 1.9, 5.8);
    }
    for (const side of [1, -1]) {
      place(side > 0 ? 0 : w, 0, 0, side, 1);
      ink(
        "M8 .92 L14.7 .92 L11.5 5.4 L17 13.9 L18.5 16.2 L11 16.5 L4.7 6Z",
        grad(1, 15, gold, "#ffd270", "#b8672a", bronze),
        K,
        1.28,
      );
      flat("M8.3 1.6 L13.6 1.6 L10.7 5 L6.4 5Z", sun);
      flat("M6 6.4 L8.3 6.6 L13.1 14.5 L11 14.4Z", gold);
      stroke("#fffbba", 0.81, 8.7, 1.5, 13.6, 1.5, 11, 4.8);
      ink("M10 7 L12.7 9.9 L11.6 12.4 L8.7 9.4Z", aqua, K, 0.91);
      const a = m - 10;
      stroke(K, 2.8, 17, 8.7, 21, 12.4, a - 5, 12.4, a, 8.7);
      stroke(aqua, 1.03, 17, 8.7, 21, 12.4, a - 5, 12.4, a, 8.7);
      stroke(sky, 0.8, 20.9, 7.8, 23.2, 10.1, a - 5.5, 10.1);
      stroke("#53758d", 0.9, 20.9, 16.4, a - 1, 16.4);
      c.restore();
    }
    if (kind === "arena") {
      place(m, 11);
      ink(
        "M-11 -5 L11 -5 L8.2 4 L0 12 L-8.4 4Z",
        grad(-5, 9, "#fcc757", "#b16526", "#754227"),
        K,
        1.6,
      );
      ink("M-8 -3 L8 -3 L6.5 2.6 L0 9 L-6.4 2.6Z", "#113448", K, 1);
      stroke(gold, 0.92, -7.7, -2.7, -5.2, 2.8, -0.1, 7.7, 5.4, 2.9);
      glow(0, 1, 12, 9, aqua, 0.24 + 0.08 * sin(4 * t));
      ink("M-4.6 -.3 L0 -5 L4.6 -.3 L0 5Z", aqua, K, 1);
      flat("M0 -4.3 L4 -.4 L0 1 L-4 -.4Z", ice);
      flat("M0 1 L4 -.4 L0 4.4Z", "#018f97");
      stroke(white, 0.75, -2.8, -1.4, 0, -4.1, 1.6, -2.7);
      c.restore();
    } else if (f) {
      poly(K, m - 10, 7, m + 9, 7, m + 6, 16, m, 21, m - 6, 16);
      stroke(
        "#42a6a9",
        1.1,
        m - 7,
        8,
        m - 3.8,
        14,
        m,
        17.1,
        m + 4.3,
        14,
        m + 7,
        8,
      );
    }
  }
  function elevator(w, ruin, t, orientation) {
    const m = w / 2,
      jewel = ruin ? aqua : mint,
      phase = (t * 1.92) % 1;
    // Jets follow the platform, while the hard top remains locked to its pivot.
    for (const x of [w * 0.22, w * 0.78]) {
      place(x, 14);
      const len = 10 + 2.7 * sin(t * 9 + x * 0.18);
      glow(0, 7, 13, 17, jewel, 0.49);
      ink("M-8 -4 L8 -4 L6 4 L2 7 L-2 7 L-6 4Z", ruin ? deep : plum, K, 1.2);
      flat("M-7 -3.2 L6.6 -3.2 L5.1 -1.9 L-5.3 -1.9Z", ruin ? sea : bark);
      for (const d of [-1, 1]) {
        ellipse(5 * d, -0.48, 0.79, 0.79, gold, K, 0.54);
        stroke(ruin ? sky : ochre, 0.62, 2.6 * d, -0.78, 1.8 * d, 0.92);
      }
      stroke(ruin ? sky : ochre, 0.72, 0, -0.78, 0, 0.92);
      poly(ruin ? sky : ochre, -6, 2, 6, 2, 3.5, 4, -3.5, 4);
      poly(
        grad(5, len + 9, jewel, jewel + "40", jewel + "00"),
        -4,
        5,
        4,
        5,
        6,
        len + 8,
        -6,
        len + 8,
      );
      stroke(jewel, 2.1, -5, 6, 5, 6);
      stroke(white, 0.78, -3.8, 6, 3.8, 6);
      for (let i = 0; i < 3; i++) {
        const u = (phase + 0.333 * i) % 1;
        place(0, u * 17 + 7, 0, 1 - 0.37 * u, 1);
        c.globalAlpha *= 1 - u;
        stroke(jewel, 1.5, -4.4, 0, 0, 1.3, 4.4, 0);
        c.restore();
      }
      for (let i = 0; i < 4; i++) {
        const u = (t * (1.12 + 0.19 * i) + i * 0.38) % 1;
        const x = (i % 2 ? 1 : -1) * (2 + u * 6 + i);
        place(x, 8 + u * (12 + 1.7 * i), 0.02, 0.92 - u * 0.61);
        c.globalAlpha *= 1 - u;
        flat("M0 -2.2 L.89 0 L0 2.2 L-.89 0Z", i % 2 ? white : jewel);
        c.restore();
      }
      c.restore();
    }
    place(m, 10.8);
    ink(
      "M-13 -5 L-8 -10 L8 -10 L13 -5 L11 4 L5 10 L-5 10 L-11 4Z",
      grad(-9, 10, sun, gold, bronze),
      K,
      1.7,
    );
    flat("M-11 -5.4 L-7.7 -8.9 L7.7 -8.9 L11.3 -5.4 L6 -6.3 L-7 -6.3Z", white);
    ink(
      "M-10 -4 L-6 -7 L6 -7 L10 -4 L8 3 L3 7 L-3 7 L-8 3Z",
      ruin ? "#102d47" : "#2d2533",
      K,
      1.2,
    );
    glow(0, 0, 10.5, 9, jewel, 0.24);
    c.rotate(orientation);
    for (let j = 0; j < 2; j++) {
      place(0, 3.1 - j * 4.8 - 0.59 * sin(t * 7));
      stroke(K, 3.4, -4, 1.6, 0, -1.45, 4, 1.6);
      stroke(j ? jewel : ruin ? sky : leaf, 1.83, -4, 1.6, 0, -1.45, 4, 1.6);
      stroke(white, 0.64, -2.35, 0.32, 0.03, -1.49, 1, -0.73);
      c.restore();
    }
    c.restore();
  }
  function seams(w) {
    return [w * 0.29, w * 0.52, w * 0.73].map((x, i) => {
      const k = i === 1 ? -1 : 1;
      return [
        x,
        -1,
        x + 2.3 * k,
        3,
        x - 1.7 * k,
        7,
        x + 3.3 * k,
        10,
        x - 1.1 * k,
        14.7,
        x + 2.3 * k,
        19,
        x + k,
        23,
      ];
    });
  }
  function fracture(w, ruin, q, t) {
    const seamsHere = seams(w),
      glint = 0.42 + 0.58 * sin(q * 11 * PI) ** 2;
    const resting = ruin ? sky : ochre,
      alert = q > 0.68 ? "#ff6031" : "#ffbd29";
    const depth = ruin ? 20 : 15.2;
    for (const [j, v] of seamsHere.entries()) {
      const x = v[0];
      c.save();
      const cut = j === 1 ? depth : 7.5 + (depth - 7.5) * ease(q * 1.3);
      c.beginPath();
      c.rect(x - 9, 0, 18, cut);
      c.clip();
      c.translate(1.14, 0.45);
      stroke(ruin ? "#62a4b9" : "#ffd35b", 1.7, ...v);
      c.translate(-1.14, -0.45);
      stroke(K, 1.72 + 1.5 * q, ...v);
      stroke(K, 1.03, x - 1, 7, x - 5, 7.7, x - 7.2, 10);
      if (q > 0.01) {
        stroke(alert, 0.48 + 0.88 * q, ...v);
        stroke("#fff39c", 0.42, x + 1.4, 4, x - 1.4, 7, x + 2.4, 10);
      }
      c.restore();
    }
    if (q < 0.01) return;
    const m = w / 2,
      y = ruin ? 12.3 : 9;
    glow(m, y, w * 0.49, 19, alert, 0.22 + 0.4 * q * glint);
    place(m, y, 0, 0.82 + 0.17 * ease(q * 3) + 0.055 * glint);
    ink("M0 -8 L9 0 L0 8 L-9 0Z", alert, K, 1.6);
    ink("M0 -6 L6.8 0 L0 6 L-6.8 0Z", "#402029", white, 0.49);
    flat("M-1.15 -3.7 L1.2 -3.7 L.63 .8 L-.66 .8Z", white);
    ellipse(0.01, 2.8, 1.01, 1.03, white);
    c.restore();
    for (let d of [-1, 1]) {
      place(m + d * 11, y, 0, d, 1);
      const n = w * 0.23,
        remaining = (1 - q) * n;
      stroke(K, 3.9, 0, 0, n, 0);
      stroke("#7b2b29", 2, 0, 0, n, 0);
      if (remaining > 0.1) {
        stroke(alert, 2.22, 0, 0, remaining, 0);
        stroke(white, 0.78, 0.06, -0.51, remaining, -0.51);
      }
      c.restore();
    }
    for (let i = 0; i < 6; i++) {
      const r = (t * 2.24 + i * 0.43) % 1,
        x = seamsHere[i % 3][0] + (i % 2 ? 1 : -1) * r * 9;
      place(x, depth + r * (6 + 9 * q), r * 7, 1.4 - r * 0.88);
      c.globalAlpha *= min(1, 2 * q) * (1 - r);
      ink(
        "M-1.6 -1 L1 -.84 L1.42 .5 L-.51 2Z",
        i % 2 ? alert : resting,
        K,
        0.57,
      );
      c.restore();
    }
  }
  function paint(w, ruin, kind, t, angle = 0, q = 0) {
    if (ruin) stone(w, kind, t);
    else lumber(w, kind);
    if (kind === "lift") elevator(w, ruin, t, angle);
    if (kind === "break") fracture(w, ruin, q, t);
  }
  function draw(ctx, x, y, w, level, t = 0) {
    c = ctx;
    c.save();
    c.translate(x, y);
    c.lineJoin = c.lineCap = "round";
    paint(w, level >= 4, "arena", t);
    c.restore();
  }
  const ratio = 4;
  function surface(w, h, r = ratio) {
    const canvas = document.createElement("canvas");
    canvas.width = w * r;
    canvas.height = h * r;
    const ctx = canvas.getContext("2d"),
      base = new PIXI.BaseTexture(canvas, PIXI.scaleModes.LINEAR);
    base.resolution = r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.lineCap = ctx.lineJoin = "round";
    return { ctx, canvas, base, tex: new PIXI.Texture(base), w, h };
  }
  function acquire(type) {
    let bank = pools.get(type);
    if (!bank) {
      bank = { list: [], used: 0 };
      pools.set(type, bank);
    }
    const n = bank.used++;
    if (!bank.list[n])
      bank.list.push(
        type === "fragments" ? surface(224, 236, 3) : surface(172, 100),
      );
    const slot = bank.list[n];
    slot.ctx.clearRect(0, 0, slot.w, slot.h);
    return slot;
  }
  function resting(w, ruin, left) {
    const key = [w, ruin, left].join("/");
    let holder = cached.get(key);
    if (!holder) {
      holder = surface(172, 88);
      c = holder.ctx;
      c.save();
      c.translate(86 + left, 22);
      paint(w, ruin, "break", 0);
      c.restore();
      holder.base.dirty();
      cached.set(key, holder);
    }
    return holder;
  }
  function crumble(source, w, left, q, ruin) {
    const cuts = [[-16, -5, -16, 28], ...seams(w), [w + 16, -5, w + 16, 28]];
    for (let i = 0; i < 4; i++) {
      const x0 = cuts[i],
        x1 = cuts[i + 1];
      const pivot = (x0[0] + x1[0]) / 2,
        dir = i < 2 ? -1 : 1;
      const u = sat(q * 1.27 - (i % 2 ? 0.025 : 0.1)),
        z = 1 - ease((u - 0.68) / 0.32);
      if (z <= 0) continue;
      const dx = dir * u * (17 + abs(i - 1.5) * 12),
        dy = u * (17 + 114 * u) - (i % 2 ? 4 : 12) * sin(u * PI);
      place(pivot + dx, 9 + dy, dir * (i % 2 ? 1.2 : 1.74) * u);
      c.globalAlpha *= z;
      c.translate(-pivot, -9);
      const piece = chain(x0, false);
      piece.lineTo(x0.at(-2), 28);
      piece.lineTo(x1.at(-2), 28);
      for (let j = x1.length - 2; j >= 0; j -= 2)
        piece.lineTo(x1[j], x1[j + 1]);
      piece.closePath();
      c.clip(piece);
      c.drawImage(source.canvas, -86 - left, -22, source.w, source.h);
      if (i > 0) stroke(K, 1.56, ...x0.slice(0, 10));
      if (i < 3) stroke(K, 1.56, ...x1.slice(0, 10));
      c.restore();
    }
    for (let i = 0; i < 13; i++) {
      const u = sat(q * 1.33 - (i % 4) * 0.037);
      const v = ((i * 7) % 13) / 13;
      const x = w * v + (v - 0.5) * 48 * u,
        y = 9 + 104 * u * u - ((i % 4) + 1) * 37 * u;
      place(x, y, u * (9 + (i % 6)), 0.8 + 0.43 * (i % 4));
      c.globalAlpha *= 1 - ease((u - 0.42) / 0.55);
      ink(
        "M-2.1 -.5 L.7 -2 L1.9 .1 L.7 1.4 L-1.3 1Z",
        ruin ? sky : ochre,
        K,
        0.85,
      );
      flat("M-2 -.5 L.7 -2 L1.6 0Z", ruin ? ice : sun);
      c.restore();
    }
  }
  function renew(source, w, left, q, ruin) {
    // The collider returns one tick into RESTORE. Glow along the top
    // immediately and let the rest of the deck shine back into place.
    c.save();
    c.globalAlpha *= 0.38 + 0.62 * ease(q * 2);
    c.drawImage(source.canvas, -86 - left, -22, source.w, source.h);
    c.restore();
    const x = (w + 28) * q - 14;
    c.save();
    c.globalAlpha *= 1 - ease(q);
    const glowColor = ruin ? ice : mint;
    stroke(glowColor, 1.75, 3, 1, w - 3, 1);
    glow(x, 9, w * 0.24, 14, glowColor, 0.8);
    for (let i = 0; i < 5; i++) {
      const u = (q + i * 0.22) % 1;
      place((w * (i + 0.4)) / 5, 11 - 20 * u, 0, sin(u * PI));
      flat(
        "M0 -3 L.74 -.8 L2.2 0 L.74 .8 L0 3 L-.74 .8 L-2.2 0 L-.74 -.8Z",
        white,
      );
      c.restore();
    }
    c.restore();
  }
  function ownerOf(o, G) {
    let p = owners.get(o);
    if (!p)
      for (const cell of G.world?.screenClips || []) {
        p = cell?._platforms?.find((entry) => entry.mGpxMask === o);
        if (p) {
          owners.set(o, p);
          break;
        }
      }
    return p;
  }
  function texture(o) {
    if (o.key !== "object_atlas_1") return;
    const name = o.frameName;
    if (!name?.startsWith("mc_plataform_")) return;
    const lift = name === "mc_plataform_elevador",
      big = name.includes("_fall_big_");
    if (!lift && !big && !name.includes("_fall_small_")) return;
    const G = TProject.Global,
      owner = ownerOf(o, G),
      hit = owner?.mGpx;
    // Fall masks and elevator masks are children of the same screen as
    // their collision rectangle; the origin is not always its midpoint.
    const left = hit ? Math.round(hit.x - o.x) : -50;
    const w = hit ? Math.round(hit.width) : big || lift ? 100 : 80;
    const ruin = G.level >= 4,
      anim = o.animations?.currentAnim;
    const mode = anim?.name || "STAND",
      ix = anim?._frameIndex || 0;
    const broken = mode === "DESTROY",
      restore = mode === "RESTORE";
    const q = lift
      ? 0
      : broken || restore
        ? sat(ix / 20)
        : owner
          ? sat(owner.iniTime / owner.timeFall)
          : mode === "OVER"
            ? sat((ix + 1) / (big ? 29 : 28))
            : 0;
    if (broken && q >= 0.98) return blank || (blank = surface(1, 1, 1).tex);
    let base;
    if (!lift) {
      base = resting(w, ruin, left);
      if (!broken && !restore && !q) return base.tex;
    }
    const t = Remaster.clock.now / 1000;
    if (now !== t) {
      now = t;
      batch.clear();
      for (const bank of pools.values()) bank.used = 0;
    }
    const angle = lift
      ? owner?.typeMove === G.MOVE_HH
        ? owner.speed > 0
          ? PI / 2
          : -PI / 2
        : owner?.speed > 0
          ? PI
          : 0
      : 0;
    const key = [lift, w, ruin, left, mode, q, angle].join("/");
    if (batch.has(key)) return batch.get(key);
    const out = acquire(broken ? "fragments" : "live");
    c = out.ctx;
    c.save();
    c.translate(out.w * o.anchor.x + left, out.h * o.anchor.y);
    if (broken) crumble(base, w, left, q, ruin);
    else if (restore) renew(base, w, left, q, ruin);
    else paint(w, ruin, lift ? "lift" : "break", t, angle, q);
    c.restore();
    out.base.dirty();
    batch.set(key, out.tex);
    return out.tex;
  }
  return { texture, draw };
})();
