// Panoramas for Operation Mutant. Each world is drawn once at 1800 x 648.
// The clipped viewport and a few moving lights are the only per-frame work.
window.ExpeditionArt = (() => {
  "use strict";
  const { sin, cos, PI, abs, max, min } = Math,
    W = 1200,
    H = 432,
    Z = 1.5;
  const cache = [],
    tau = 2 * PI;
  let c, seed;
  function rnd(lo = 0, hi = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return lo + ((hi - lo) * seed) / 4294967296;
  }
  function at(x, y, sx = 1, sy = sx, r = 0) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    c.scale(sx, sy);
  }
  function end() {
    c.restore();
  }
  function box(x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  function oval(x, y, a, b, f) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, tau);
    c.fillStyle = f;
    c.fill();
  }
  function path(d, f, edge, width = 1) {
    const p = new Path2D(d);
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(p);
    }
  }
  function line(d, color, w = 1) {
    path(d, null, color, w);
  }
  function shape(f, ...v) {
    c.beginPath();
    c.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
    c.closePath();
    c.fillStyle = f;
    c.fill();
  }
  function ramp(g, colors) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function fade(y, b, ...cols) {
    return ramp(c.createLinearGradient(0, y, 0, b), cols);
  }
  function glow(x, y, r, col) {
    box(
      x - r,
      y - r,
      r * 2,
      r * 2,
      ramp(c.createRadialGradient(x, y, 0, x, y, r), [
        col,
        col.slice(0, 7) + "00",
      ]),
    );
  }
  function sky(...colors) {
    box(0, 0, W, H, fade(0, 370, ...colors));
  }
  function spark(x, y, w, f) {
    shape(
      f,
      x - w,
      y,
      x - w * 0.14,
      y - w * 0.16,
      x,
      y - w * 1.36,
      x + w * 0.14,
      y - w * 0.16,
      x + w,
      y,
      x + w * 0.14,
      y + w * 0.16,
      x,
      y + w * 1.36,
      x - w * 0.14,
      y + w * 0.16,
    );
  }
  function stars(count, y, col) {
    for (let j = 0; j < count; j++) {
      const x = rnd(0, W),
        v = rnd(0, y),
        s = rnd(0.34, 1.13);
      if (j % 28 === 0) {
        glow(x, v, 8, col + "60");
        spark(x, v, 2.55, col);
      } else oval(x, v, s, s, j % 3 ? col + "92" : col + "cf");
    }
  }
  function cloud(x, y, w, h, d, v, r) {
    at(x, y, w / 180, h / 47);
    path(
      "M-105 0L-79 -4Q-73 -18 -56 -15Q-46 -31 -32 -25Q-28 -43 -9 -40Q11 -57 36 -39Q52 -39 54 -27Q70 -25 76 -11L110 0L72 5L-10 6Z",
      d,
    );
    path(
      "M-87 -3L-73 -8Q-67 -15 -55 -13Q-46 -25 -28 -19Q-19 -38 -5 -33L15 -28Q29 -42 41 -27Q52 -26 54 -18Q69 -16 81 -7L53 -8L28 -14L-2 -10L-21 -13L-49 -6Z",
      v,
    );
    path(
      "M-108 0L-44 -2L-23 -8L-7 -3L28 -9L36 -2L68 1L100 0L73 4H-57Z M-74 8L14 7L-10 10Z M42 5L103 7L59 8Z",
      r,
    );
    end();
  }
  function ridge(top, base, maxH, step, face, side, light) {
    for (let x = -90; x < W + 70; x += step * rnd(0.65, 1.3)) {
      const h = rnd(maxH * 0.11, maxH),
        y = top - h,
        w = step * rnd(0.79, 1.45);
      shape(
        face,
        x - w,
        base,
        x - w,
        top - 6,
        x - w * 0.56,
        y + h * 0.55,
        x - w * 0.47,
        y + h * 0.47,
        x - w * 0.31,
        y + h * 0.43,
        x,
        y,
        x + w * 0.51,
        y + h * 0.54,
        x + w * 0.6,
        y + h * 0.55,
        x + w,
        top,
        x + w,
        base,
      );
      shape(
        side,
        x - w,
        top,
        x - w * 0.56,
        y + h * 0.55,
        x - w * 0.3,
        y + h * 0.44,
        x,
        y,
        x + w * 0.08,
        y + h * 0.36,
        x - w * 0.08,
        y + h * 0.39,
        x - w * 0.2,
        top - 12,
        x - w * 0.25,
        top - 34,
        x - w * 0.41,
        top,
      );
      shape(
        light,
        x,
        y,
        x - w * 0.32,
        y + h * 0.45,
        x - w * 0.48,
        y + h * 0.5,
        x - w * 0.26,
        y + h * 0.45,
        x - w * 0.12,
        y + h * 0.32,
        x - w * 0.17,
        y + h * 0.58,
        x - w * 0.03,
        y + h * 0.41,
      );
    }
  }
  function ripples(y, colors, count) {
    for (let j = 0; j < count; j++) {
      const x = rnd(0, W),
        v = rnd(0, 1),
        h = y + v * v * (H - y),
        r = rnd(2, 19) * (1 + v);
      shape(
        colors[j % colors.length],
        x - r,
        h,
        x + r * 0.4,
        h - 1,
        x + r,
        h,
        x + r * 0.23,
        h + 0.7 + v * 1.5,
      );
    }
  }
  function reflection(x, y, w, glowColor, bright) {
    at(x, y, w / 100, 1);
    const veil = ramp(c.createLinearGradient(-101, 0, 101, 0), [
      glowColor.slice(0, 7) + "00",
      glowColor,
      glowColor.slice(0, 7) + "00",
    ]);
    for (let k = 0; k < 45; k++) {
      const y = k * 3;
      c.globalAlpha = 0.92 - (0.49 * k) / 45;
      box(13 * sin(k * 2.7) - 99, y, 200, 2.4 + 0.8 * sin(k * 4.38), veil);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 117; i++) {
      const v = rnd(0, 1),
        k = v * v,
        u = rnd(-1, 1) * (40 + 100 * k);
      box(u, 135 * k, rnd(2, 38), rnd(0.5, 1.7), i % 3 ? glowColor : bright);
    }
    end();
  }

  // Caldeira Rubra
  function cone() {
    at(535, 115, 1.05, 1);
    path(
      "M-342 195L-268 149L-233 137L-181 95L-150 91L-98 57L-67 29L-44 0L-24 -4L-3 2L24 -3L43 1L59 23L102 63L174 95L200 121L229 126L337 197Z",
      fade(0, 185, "#883741", "#60253b", "#3d2140"),
      "#6c2b44",
      1.8,
    );
    path(
      "M-333 190L-205 121L-150 94L-89 52L-42 1L-25 9L-71 60L-107 86L-118 108L-173 126L-208 160L-223 151Z M-84 162L-76 127L-39 65L-45 53L-14 14L-12 65L-39 103L-44 126Z M95 89L108 78L166 99L203 124L147 118L137 100Z",
      "#a43f42",
    );
    path(
      "M-244 178L-173 145L-129 106L-73 67L-54 52L-102 129L-109 151L-40 91L-73 164L0 87L7 20L25 66L25 104L49 116L60 142L59 67L36 16L63 59L96 87L89 112L145 132L149 157L186 148L276 187Z",
      "#472137",
    );
    path(
      "M-51 10L-42 -1L-23 -4L-4 1L23 -4L43 0L62 26L43 17L39 30L24 15L15 32L1 10L-10 21L-13 15L-21 28L-30 14L-40 21L-37 8Z",
      "#f45934",
    );
    const flows =
      "M-39 2L-63 37L-117 72L-139 103L-191 124L-220 156M-30 3L-40 29L-73 60L-86 87L-100 93M-12 4L-14 32L-24 45L-19 60L-43 103L-47 119L-77 165L-130 188M19 1L32 33L42 39L54 72L87 104L96 128L126 158L149 191M38 6L76 52L111 73L136 96L196 117L236 149";
    line(flows, "#ed4125", 7.6);
    line(flows, "#ff842d", 4.5);
    line(flows, "#ffe05c", 1.8);
    line(
      "M-25 45L-47 71L-55 94M-47 119L-103 170M61 78L66 101L76 117L77 142L103 170M75 50L89 74L131 109L145 136M112 74L138 82L147 89",
      "#ff7c2f",
      2.4,
    );
    path(
      "M-175 159L-135 135L-103 103L-140 125L-121 104L-174 141ZM122 90L163 115L179 128L139 110L132 113ZM-34 97L-19 82L-15 60L-11 84L-20 117L-32 121L-45 147Z M6 46L13 68L11 111L-10 140L4 105Z M50 89L60 120L78 143L57 136L45 104Z",
      "#b44536",
    );
    path(
      "M-13 4L-3 21L12 7L18 23L15 33L9 22L-4 34L-12 18ZM-188 120L-177 122L-214 151L-200 136L-216 145Z M35 35L53 62L74 85L51 74Z M-64 142L-76 163L-94 168L-134 184L-108 166L-82 155Z",
      "#ff9132",
    );
    oval(0, 1, 44, 5, "#fff6a5");
    glow(0, -3, 116, "#ff7237b6");
    glow(0, 0, 59, "#ffb332c7");
    for (let j = 0; j < 85; j++) {
      const r = rnd(-1, 1),
        x0 = r * 85,
        y0 = -rnd(6, 73) * (1 - r * r * 0.75);
      shape(
        j % 3 ? "#ffab49" : "#ffe492",
        x0,
        y0,
        x0 + 1,
        y0 - 3,
        x0 + 4 * r,
        y0 - 4,
        x0 + 2,
        y0 + 3,
      );
    }
    line(
      "M-12 0Q-32 -63 -62 -19M3 -1Q22 -68 57 -32M23 -6Q55 -38 79 1",
      "#ffcd4b",
      1.6,
    );
    end();
  }
  function basalt(x, y, s, flip) {
    at(x, y, flip * s, s);
    const ink = "#291630";
    path(
      "M-186 91L-160 -121L-114 -176L-69 -156L-67 -105L-25 -111L-7 -89L6 -83L13 -30L56 -15L64 19L107 30L136 80Z",
      "#512139",
      ink,
      2.4,
    );
    path(
      "M-170 -97L-119 -175L-84 -161L-119 -131L-137 -61Z M-124 -113L-94 -151L-80 -144L-76 -95L-86 -72L-81 -46L-92 -36L-107 -87Z M-66 -94L-38 -105L-58 -34L-47 6L-80 -2Z M-27 -100L-12 -94L-10 -60L-26 -49L-33 11L-49 6Z M-3 -76L6 -68L7 -32L51 -13L22 0L22 21L-18 20L-11 -49Z",
      ink,
    );
    path(
      "M-117 -174L-68 -155L-65 -109L-56 -107L-60 -79L-75 -86L-83 -148Z M-48 -104L-24 -110L-13 -95L-37 -80L-36 -42L-52 -18L-48 -63L-68 -44L-63 -67Z M-3 -83L6 -80L14 -28L56 -14L63 19L106 34L56 27L29 13L38 -5L-7 -24Z",
      "#ae3d38",
    );
    path(
      "M-66 -105L-28 -113L-7 -94L-20 -90L-27 -103L-48 -100Z M-82 -157L-68 -154L-66 -118L-71 -127Z M0 -77L9 -68L14 -30L9 -42Z M18 -24L55 -15L62 19L51 -11Z",
      "#ff7541",
    );
    line(
      "M-79 -119L-103 -99L-108 -58M-44 -91L-38 -75L-55 -34M-29 -51L-6 -63L-2 -46M-119 -45L-86 -53L-46 -20L-49 10M23 -12L10 7L24 26",
      ink,
      2.1,
    );
    end();
  }
  function spill(x, y, s) {
    at(x, y, s, s);
    glow(0, 75, 90, "#ff582687");
    path(
      "M-16 8Q-10 -5 8 -2L17 2L20 97L39 113L-32 113L-18 95Z",
      fade(0, 112, "#fff672", "#ff9f25", "#ff5622", "#ffd644"),
    );
    path(
      "M-15 8Q-11 -3 3 -2L-3 7L-9 76L-11 42L-16 93ZM5 0L15 2L12 50L10 26L6 91L9 12Z",
      "#fff48a",
    );
    path(
      "M-34 114L-46 96L-27 107L-16 89L-8 103L-6 91L3 101L15 77L14 92L27 87L24 104L46 95L37 112Z",
      "#ffa41f",
    );
    path(
      "M-35 115L-20 106L-13 111L-7 102L-3 110L10 100L14 111L28 102L25 109L44 113Z",
      "#ffef73",
    );
    for (let i = 0; i < 27; i++)
      oval(rnd(-44, 44), rnd(90, 112), rnd(0.5, 2.4), rnd(0.7, 2.6), "#ffe86b");
    end();
  }
  function caldera() {
    sky("#422148", "#b54356", "#ff7137", "#ffc54d", "#ff8436");
    glow(768, 122, 252, "#ffb531f1");
    glow(768, 123, 114, "#ffdd6ee6");
    oval(768, 124, 49, 49, "#fff6af");
    for (let j = 0; j < 19; j++) {
      const y = rnd(24, 168),
        w = rnd(79, 208),
        h = rnd(10, 50);
      if (j !== 11)
        cloud(j * 70, y, w, h, "#9c3c5499", "#ce575690", "#ffb247bf");
    }
    for (let j = 0; j < 33; j++) {
      const x = rnd(0, 1200),
        y = rnd(42, 174);
      shape("#ffd47990", x - 85, y, x + 73, y - 2, x + 20, y + 2);
    }
    ridge(265, 366, 135, 75, "#ab4351", "#d95c47", "#ff9450");
    box(0, 145, W, 148, fade(145, 286, "#ff895000", "#ff9655a6"));
    ridge(292, 374, 119, 81, "#773451", "#9d3c4c", "#ee6a4b");
    // The plume twists into the sunset above the incandescent crater.
    at(535, 115);
    path(
      "M-19 -1Q-30 -14 -23 -23Q-63 -23 -59 -55Q-103 -53 -106 -77Q-147 -75 -148 -106Q-194 -110 -188 -150H129Q126 -114 71 -115Q87 -86 56 -78Q76 -51 44 -42Q49 -18 20 -13L20 -1Z",
      fade(-120, 0, "#412343", "#8c3853", "#ed6232"),
    );
    cloud(-119, -89, 263, 67, "#431e42", "#65304c", "#9f3b51");
    cloud(2, -66, 163, 46, "#5e2946", "#80324d", "#aa4051");
    cloud(-34, -38, 87, 29, "#873149", "#bc4542", "#ef6234");
    path(
      "M-8 0Q-36 -11 -31 -30Q-80 -20 -71 -54Q-124 -61 -112 -83Q-177 -91 -135 -135H47Q96 -119 78 -85Q114 -55 70 -45Q83 -20 33 -22Q29 -3 12 0Z",
      fade(-125, 0, "#392142", "#58274a", "#a13a4b", "#f25a2c"),
    );
    path(
      "M-23 -37Q-99 -39 -50 -78Q-118 -62 -115 -110Q-142 -116 -132 -141H-22Q-57 -112 -9 -89Q37 -33 -23 -37Z",
      "#6c2c4a",
    );
    path(
      "M-130 -100Q-116 -74 -92 -95Q-94 -81 -72 -81Q-104 -59 -130 -100Z M-64 -60Q-42 -37 -18 -65Q-28 -49 -7 -47Q-49 -21 -64 -60Z M9 -31Q56 -18 68 -52Q69 -12 9 -31Z M22 -71Q51 -49 62 -81Q64 -43 22 -71Z",
      "#c74a48",
    );
    path(
      "M-97 -89Q-84 -81 -70 -82L-78 -77Z M-51 -47Q-29 -38 -11 -47Q-27 -33 -51 -47Z M36 -28L59 -39L51 -29Z",
      "#fb783f",
    );
    end();
    cone();
    box(0, 175, W, 140, fade(175, 314, "#fc845100", "#fd834db3"));
    ridge(297, 348, 68, 51, "#51213d", "#70263a", "#b4433e");
    box(
      0,
      284,
      W,
      149,
      fade(284, 431, "#ffd453", "#ff732c", "#cf3637", "#75253c"),
    );
    ripples(284, ["#7c2341b0", "#f44922aa", "#ffd04ac0", "#ffea6b94"], 690);
    reflection(553, 285, 95, "#ffbc3984", "#fff195dc");
    for (let j = 0; j < 74; j++) {
      const x = rnd(0, W),
        y = rnd(298, 425),
        k = rnd(0.45, 1.33);
      at(x, y, k);
      path("M-36 1L-21 -5L-2 -8L8 -5L18 -6L36 1L12 5L-16 4Z", "#73233a");
      path("M-35 1L-10 0L0 -2L8 0L30 2L5 3Z", "#45233b");
      end();
    }
    basalt(81, 231, 1.3, 1);
    basalt(1047, 262, 0.86, -1);
    basalt(215, 296, 0.84, 1);
    basalt(978, 280, 0.83, -1);
    spill(199, 206, 1.08);
    spill(992, 192, 1.14);
    spill(1044, 217, 0.88);
    for (let k = 0; k < 4; k++) {
      const x = 415 + k * 158,
        y = 308 + 22 * sin(k * 2.5);
      at(x, y, 0.62 + 0.3 * cos(k), 0.6 + 0.27 * sin(k));
      glow(0, 2, 43, "#ff8324a8");
      path(
        "M-55 2L-21 0Q-11 -3 -12 -14L-7 -8Q2 -20 3 -36Q10 -27 7 -16L13 -24Q21 -17 15 -6L25 -2L53 1Z",
        "#ff9827",
      );
      path(
        "M-39 1L-16 -1L-7 -4L3 -24L3 -13L10 -17L8 -7L13 -2L34 0Z",
        "#ffe165",
      );
      for (let m = 0; m < 8; m++)
        oval(18 * sin(m * 4.76), -31 - m * 1.88, 1.6, 2.5, "#fff497");
      end();
    }
    for (let side of [-1, 1]) {
      at(side > 0 ? 0 : W, 0, side, 1);
      basalt(85, 376, 1.69, 1);
      for (let j = 0; j < 5; j++)
        basalt(j * 84, 412 + 21 * sin(j), 1.23 - j * 0.134, 1);
      path(
        "M0 160L38 242L93 251L121 310L182 328L191 367L253 362L285 401L444 432H0Z",
        "#231831",
      );
      path(
        "M0 200L22 263L43 295L51 320L39 327L0 281ZM54 246L80 270L113 313L93 301L104 326L70 311ZM106 325L151 345L170 359L136 343L112 354ZM229 367L283 402L254 398L212 374ZM2 410L41 326L62 356L45 353Z",
        "#542039",
      );
      glow(82, 309, 72, "#ec552536");
      line(
        "M21 239L62 277L57 324L96 360L109 399M96 360L135 342L182 365L212 393L201 414M135 342L111 312",
        "#ee4822",
        3,
      );
      line(
        "M21 239L62 277L57 324L96 360L109 399M135 342L182 365L212 393",
        "#ffb435",
        1.2,
      );
      end();
    }
  }

  // Fiorde de Vidro
  function aurora(x, y, w, h, tint, edge) {
    const contour = [];
    for (let i = 0; i <= 108; i++) {
      const u = i / 108,
        v =
          y +
          h *
            (0.28 * sin(u * 8.9) +
              0.33 * sin(u * 5.8 + 0.19) +
              0.15 * sin(u * 12.8 + 0.75));
      contour.push([x + w * u, v]);
    }
    for (let i = 0; i < 108; i++) {
      const [x0, v] = contour[i],
        [x1, b] = contour[i + 1],
        k = sin((PI * i) / 108);
      c.globalAlpha = k * (0.65 + 0.25 * sin(i * 0.22));
      shape(
        fade(v - 126, v, tint + "00", tint + "64", edge + "cd"),
        x0 - 57,
        v - 136,
        x1 - 56,
        b - 136,
        x1 + 0.5,
        b,
        x0,
        v,
      );
      shape(edge + "a8", x0, v, x1, b, x1, b + 2, x0, v + 2);
      for (let j = 0; j < 3; j++) {
        const p = x0 + ((x1 - x0) * j) / 3,
          q = v + ((b - v) * j) / 3,
          z = rnd(13, 137);
        c.globalAlpha = k * rnd(0.05, 0.32);
        shape(
          fade(q - z, q, edge + "00", edge),
          p,
          q,
          p - z * 0.41,
          q - z,
          p - z * 0.4 + 2,
          q - z,
          p + 1,
          q,
        );
      }
    }
    c.globalAlpha = 1;
  }
  function peak(x, y, w, h, shadow, slate, cap, light) {
    at(x, y, w / 150, h / 174);
    path(
      "M-165 179L-125 124L-99 90L-75 77L-51 45L-38 42L-15 9L0 0L12 20L23 25L49 64L65 56L90 101L119 121L157 178Z",
      shadow,
    );
    path(
      "M-164 178L-103 98L-71 76L-51 45L-37 43L-16 9L0 0L-2 33L-17 53L-8 69L-25 77L-48 129L-70 132L-116 178Z M21 115L29 88L49 66L64 58L55 78L65 101L49 114L27 165L-6 177Z",
      slate,
    );
    path(
      "M-139 144L-99 89L-73 75L-52 44L-38 41L-14 8L0 0L16 21L22 23L44 57L17 40L15 46L1 27L-3 56L-12 69L-13 50L-29 73L-34 71L-56 90L-47 65L-79 102L-76 90L-102 109L-107 105Z M14 119L35 80L51 63L64 56L91 101L68 78L66 90L57 74L48 95L49 83ZM-98 146L-65 117L-54 116L-31 94L-42 123L-63 136L-52 120Z",
      cap,
    );
    path(
      "M-92 93L-72 75L-52 44L-37 42L-14 7L0 0L-19 39L-11 18L-41 55L-47 50L-61 72L-60 62Z M24 99L53 62L64 56L44 81L45 73Z M-132 137L-98 91L-105 106Z M-47 98L-20 66L-31 89Z",
      light,
    );
    path(
      "M2 11L8 26L19 35L23 48L17 39L19 46L7 36L-5 61L-1 43ZM-41 55L-68 105L-52 85L-45 86L-34 65Z M-16 32L-35 58L-27 54L-28 63Z",
      slate,
    );
    end();
  }
  function pine(x, y, s, far = false) {
    at(x, y, s);
    const base = far ? "#17466a" : "#092741",
      mid = far ? "#276988" : "#124963",
      cap = far ? "#73c1cc" : "#71baca";
    shape(base, -5, 1, -1, -130, 3, -125, 7, 0);
    for (let i = 0; i < 7; i++) {
      const y0 = -140 + i * 16,
        w = 11 + 4 * i;
      for (const dir of [-1, 1]) {
        at(0, y0, dir, 1);
        shape(
          base,
          -2,
          0,
          w * 0.42,
          12,
          w * 0.36,
          15,
          w * 0.86,
          22,
          w * 0.69,
          23,
          w,
          32,
          w * 0.54,
          30,
          w * 0.37,
          27,
          w * 0.39,
          31,
          w * 0.23,
          27,
          -1,
          30,
        );
        shape(mid, 0, 1, w * 0.84, 22, w * 0.37, 20, w * 0.39, 22, 0, 17);
        shape(
          cap,
          0,
          0,
          w * 0.48,
          11,
          w * 0.41,
          13,
          w * 0.9,
          22,
          w * 0.6,
          20,
          w * 0.37,
          14,
          w * 0.36,
          18,
          0,
          10,
        );
        if (!far)
          shape(
            "#b6f3e8",
            0,
            0,
            w * 0.43,
            11,
            w * 0.25,
            10,
            w * 0.28,
            13,
            0,
            7,
          );
        end();
      }
    }
    end();
  }
  function icePillar(x, y, s, a) {
    at(x, y, s, s, a);
    path(
      "M-25 1L-26 -77L-13 -110L2 -143L27 -111L33 -28L20 0Z",
      fade(-138, -1, "#81fff0", "#2277ad", "#11345f"),
      "#123866",
      2.3,
    );
    path(
      "M-23 -74L0 -140L-7 -88L-9 -46L-13 -23Z M5 -90L26 -108L33 -28L19 -11Z",
      "#50c4dd",
    );
    path("M0 -141L26 -111L5 -90L-7 -88Z", "#c3fff9");
    path("M-6 -87L5 -90L8 -22L-14 0Z", "#3099bf");
    path(
      "M-23 -78L0 -142L-8 -91L-17 -74ZM-7 -50L26 -92L18 -79L23 -80L-4 -35L1 -53Z",
      "#d9fff9a6",
    );
    path("M20 -92L26 -105L28 -84L22 -73Z M-11 -28L-2 -73L-4 -36Z", "#80ffeb");
    line(
      "M-22 -79L-8 -87L6 -90L27 -111M-7 -86L-11 -48M6 -90L11 -33",
      "#b6fff7",
      1.35,
    );
    end();
  }
  function glacier(x, y, s, dir) {
    at(x, y, dir * s, s);
    path(
      "M-231 64L-187 -140L-145 -160L-130 -130L-108 -129L-87 -155L-58 -154L-36 -82L-15 -84L8 -114L42 -115L65 -68L89 -61L102 -32L136 -20L126 13L65 35Z",
      "#1c5189",
      "#172f5a",
      2.7,
    );
    path(
      "M-180 -119L-150 -149L-122 -110L-94 -123L-84 -147L-62 -146L-47 -85L-84 -66L-90 -30L-127 -54L-167 -21Z M-50 -64L20 -108L37 -109L61 -61L35 -39L29 -6L-25 10Z",
      "#2c90b9",
    );
    path(
      "M-187 -140L-145 -164L-130 -133L-111 -132L-88 -157L-56 -155L-44 -114L-60 -127L-67 -92L-77 -130L-87 -118L-103 -101L-107 -115L-132 -110L-136 -95L-152 -136Z M-50 -69L-15 -86L10 -115L43 -117L58 -82L44 -93L20 -98L7 -67L8 -93L-30 -71L-41 -40Z M50 -62L71 -72L86 -63L106 -32L74 -54L79 -38Z",
      "#8de6f1",
    );
    path(
      "M-169 -148L-146 -163L-132 -133L-107 -131L-117 -124L-145 -139L-151 -149Z M-110 -132L-86 -158L-56 -154L-44 -120L-61 -143L-85 -143ZM-17 -85L8 -116L44 -117L52 -98L36 -108L10 -106Z",
      "#edfff9",
    );
    path(
      "M-168 -27L-139 -78L-144 -106L-101 -88L-107 -38L-89 -21L-65 -52L-55 -37L-60 -1L-4 -49L-12 -74L19 -67L35 -54L29 -38L71 -34L81 2L-104 32Z",
      "#153968",
    );
    line(
      "M-89 -147L-104 -98L-101 -77L-120 -50M37 -106L31 -67L14 -50L7 -12M47 -96L52 -62L41 -40",
      "#216896",
      2.2,
    );
    end();
  }
  function fjord() {
    sky("#081737", "#123b78", "#426ab0", "#9ad6d7", "#e0fefa");
    stars(430, 220, "#d4fcff");
    aurora(-70, 82, 708, 93, "#04dba6", "#64ffd9");
    aurora(408, 65, 926, 103, "#754af5", "#d089fa");
    aurora(440, 104, 660, 75, "#28c6ef", "#84ffee");
    glow(692, 95, 154, "#7bdbf4a0");
    glow(692, 95, 66, "#a8fbfae1");
    oval(692, 95, 34, 34, "#b4e6fa");
    oval(695, 91, 31, 30, "#e9fffa");
    for (const [x, y, r] of [
      [671, 91, 6],
      [688, 114, 4],
      [707, 104, 7],
      [698, 75, 3],
      [685, 83, 8],
    ])
      oval(x, y, r, r * 0.85, "#abe0f076");
    for (let j = 0; j < 10; j++)
      cloud(
        j * 138,
        rnd(132, 185),
        rnd(121, 223),
        rnd(11, 23),
        "#87a8e139",
        "#a4c8ec52",
        "#dbf8fa70",
      );
    ridge(226, 319, 101, 70, "#5265a0", "#8191cf", "#c9e4ff");
    for (const [x, y, w, h] of [
      [33, 83, 205, 191],
      [219, 145, 138, 131],
      [381, 83, 189, 181],
      [578, 142, 168, 126],
      [785, 155, 133, 121],
      [940, 96, 135, 163],
      [1100, 76, 229, 206],
    ])
      peak(x, y, w, h, "#324d88", "#4780b6", "#89d7e3", "#eafff8");
    box(0, 126, W, 142, fade(126, 268, "#95bbed00", "#94e4ecb0"));
    ridge(272, 307, 61, 47, "#295988", "#3b79aa", "#a3ffff");
    for (let i = 0; i < 73; i++) {
      const x = i * 17 + 5;
      pine(x, 282, 0.09 + rnd(0.01, 0.22) + abs(x - 600) * 0.00024, true);
    }
    box(0, 217, W, 73, fade(217, 290, "#91f9ff00", "#77dce888"));
    box(
      0,
      273,
      W,
      160,
      fade(273, 432, "#82e4e8", "#1986b7", "#194676", "#172e54"),
    );
    ripples(273, ["#1d427883", "#709bdd86", "#aeffef72"], 550);
    reflection(691, 275, 93, "#9afff794", "#f1fffcbd");
    reflection(456, 278, 61, "#29e99768", "#90ffe6a9");
    for (let j = 0; j < 54; j++) {
      const x = rnd(0, W),
        y = rnd(281, 431),
        s = rnd(0.14, 0.67) + (y - 282) * 0.005;
      at(x, y, s);
      path(
        "M-34 -3L-10 -10L13 -11L41 -2L23 5L-29 3Z",
        "#6ecee9",
        "#155890",
        1.2,
      );
      path("M-35 -3L-11 -11L12 -11L41 -2L2 0Z", "#dafdfb");
      end();
    }
    at(801, 278);
    path(
      "M-100 0L-77 -17L-63 -53L-44 -70L-29 -109L-10 -115L8 -102L21 -76L49 -84L68 -99L95 -89L140 -32L131 13L32 3L32 -32L20 -50L0 -58L-18 -50L-28 -23L-25 4Z",
      "#27618d",
      "#173960",
      2,
    );
    path(
      "M-86 -10L-64 -54L-44 -70L-26 -109L-4 -116L14 -89L-9 -102L-22 -68L-26 -90L-41 -55L-54 -51L-65 -20L-67 -34ZM11 -78L29 -82L58 -93L72 -102L99 -87L71 -90L50 -74L28 -67L20 -70Z",
      "#6ce4e1",
    );
    path(
      "M-42 -76L-29 -110L-9 -117L8 -104L-10 -109L-23 -104L-26 -90L-28 -98Z M22 -80L49 -85L71 -102L81 -99L64 -89L54 -78Z",
      "#e3ffff",
    );
    path(
      "M-74 -8L-47 -47L-39 -43L-21 -61L-3 -65L20 -53L34 -42L57 -20L33 -27L16 -51L0 -55L-18 -50L-30 -23L-25 4Z",
      "#174372",
    );
    path(
      "M-21 -53L-1 -59L18 -53L31 -34L20 -43L18 -25L14 -47L9 -43L6 -54L3 -47L-4 -51L-8 -31L-12 -50Z",
      "#aaf7fc",
    );
    path("M-115 0L-54 -4L-19 2L-46 6Z M26 1L97 -7L110 6L36 4Z", "#bdf8f5");
    end();
    glacier(985, 272, 1.13, -1);
    glacier(222, 282, 1.03, 1);
    for (const [x, y, s, a] of [
      [309, 307, 0.39, -0.34],
      [259, 311, 0.61, 0.11],
      [883, 312, 0.39, 0.24],
      [944, 313, 0.66, 0.12],
      [1030, 299, 1.12, -0.22],
    ])
      icePillar(x, y, s, a);
    for (const side of [-1, 1]) {
      at(side === 1 ? 0 : 1200, 0, side, 1);
      for (let j = 0; j < 5; j++) pine(71 + j * 40, 286, 1.47 - 0.23 * j, true);
      path(
        "M-7 144L101 270L134 313L241 326L295 365L427 391L521 434H-8Z",
        "#102947",
      );
      path(
        "M-5 167L124 286L134 311L242 326L295 361L155 344L138 362L87 309L70 341L-11 276Z",
        "#21517d",
      );
      path(
        "M45 246L133 304L187 315L244 321L302 357L198 334L151 332L111 308L107 325Z",
        "#a6e6ec",
      );
      pine(114, 323, 2.21);
      pine(192, 340, 1.31);
      pine(98, 364, 1.78);
      icePillar(52, 343, 1.41, -0.12);
      icePillar(86, 369, 0.84, 0.34);
      icePillar(241, 393, 0.52, 0.47);
      end();
    }
  }

  // Electric City
  function tower(x, y, w, h, near, cap, lights) {
    const y0 = y - h;
    const ink = near ? "#100e31" : "#342152",
      wall = near ? "#241845" : "#563271",
      side = near ? "#34245f" : "#6e438b";
    at(x, y0);
    if (cap === 1) {
      box(w * 0.22, -13, w * 0.58, 21, ink);
      box(w * 0.29, -26, w * 0.36, 18, side);
      box(w * 0.45, -45, 2, 28, ink);
      oval(w * 0.45 + 1, -46, 1.6, 1.6, "#ffbd88");
    } else if (cap === 2) {
      shape(ink, 0, 3, 0, -13, w * 0.35, -32, w, -18, w, 4);
      shape(side, 3, 2, 3, -12, w * 0.35, -28, w * 0.35, 2);
      line("M3 -9L" + w * 0.35 + " -23L" + (w - 2) + " -13", lights, 1.8);
    } else if (cap === 3) {
      box(w * 0.1, -14, w * 0.8, 25, ink);
      for (let j = 0; j < 3; j++)
        box(w * 0.14, -11 + j * 4, w * 0.72, 1.2, lights);
    }
    box(0, 0, w, h, ink);
    box(1, 2, w * 0.32, h - 2, side);
    box(w * 0.38, 3, w * 0.59, h - 3, wall);
    box(w * 0.36, 0, w * 0.63, 2.6, lights);
    const rows = Math.floor((h - 15) / 11),
      cols = Math.floor((w * 0.56) / 8);
    for (let j = 0; j < rows; j++) {
      const y = 7 + j * 11;
      if (j === 2 && w > 56) {
        box(-2, y, w + 4, 7, ink);
        box(-1, y + 1, w + 2, 2, lights);
        continue;
      }
      if (j % 4 === 1 || rnd() < 0.2) box(3, y, w * 0.22, 3, lights);
      for (let i = 0; i < cols; i++) {
        const u = w * 0.42 + i * 8;
        const v = rnd();
        box(
          u,
          y,
          5.5,
          5.7,
          v > 0.52
            ? ink
            : v > 0.26
              ? lights + "94"
              : v > 0.14
                ? lights
                : "#ffb5a3",
        );
      }
    }
    if (w > 50) {
      box(w * 0.32, 0, 2, h, ink);
      box(w * 0.34, 1, 1, h, lights + "a1");
      box(w * 0.1, 42, w * 0.1, h * 0.37, ink);
      box(w * 0.1 + 1, 45, 1.5, h * 0.25, lights);
    }
    end();
  }
  function spindle(x, y, s) {
    at(x, y, s);
    const K = "#1c123d",
      neon = "#4ef5ff",
      plum = "#412766";
    glow(0, -201, 100, "#ff53d892");
    path(
      "M-47 0L-40 -57L-27 -74L-15 -199L0 -278L17 -202L26 -73L39 -56L48 0Z",
      K,
    );
    path("M-39 -2L-34 -52L-20 -71L-11 -202L-2 -230L-3 -30L-19 0Z", plum);
    path("M9 -197L15 -186L21 -83L12 -98Z", "#864ac5");
    line(
      "M-24 -9L-17 -63L-11 -122M-9 -144L-6 -186M20 -7L11 -83L8 -111",
      neon,
      2,
    );
    line(
      "M-31 -2L-28 -58L-22 -63L-12 -182M29 -28L23 -72L11 -178",
      "#ff4abe",
      1.7,
    );
    for (let j = 0; j < 14; j++)
      box(-1, -165 + j * 9, 5, 4, j % 4 ? "#b481ed" : "#feeab4");
    path(
      "M-44 -165L-55 -201L-28 -212L-14 -235H14L28 -212L55 -201L44 -165L26 -150H-26Z",
      plum,
      K,
      3,
    );
    oval(0, -197, 66, 15, K);
    oval(0, -201, 66, 12, "#824fbb");
    oval(0, -203, 58, 8, "#201047");
    for (let j = -7; j <= 7; j++) {
      const h = (j / 7) ** 2;
      box(j * 6.2 - 1, -179 - h * 6, 3.7, 9, j % 4 ? neon : "#eb8aed");
    }
    path("M-60 -193Q0 -174 60 -193L50 -184Q0 -170 -50 -184Z", K);
    line("M-60 -195Q0 -176 60 -195", neon, 2.7);
    path("M-24 -201L-14 -225L-7 -237H8L16 -222L24 -201Z", "#4f3385", K, 2);
    line("M-20 -202L-7 -229H9L19 -202M-30 -159Q0 -149 30 -159", "#ff6ec9", 3);
    box(-1, -272, 2, 42, neon);
    glow(0, -272, 21, "#ff40ae");
    spark(0, -272, 5, "#fff3d3");
    at(0, -186, 1, 1, -0.23);
    c.beginPath();
    c.ellipse(0, 0, 93, 19, 0, -0.35, PI + 0.23);
    c.lineWidth = 4;
    c.strokeStyle = "#981fb8";
    c.stroke();
    c.lineWidth = 1.4;
    c.strokeStyle = "#ff8be2";
    c.stroke();
    end();
    end();
  }
  function billboard(x, y, s) {
    at(x, y, s);
    path("M-27 12L18 1L26 9V125L-20 141L-27 133Z", "#1a1138", "#0b112e", 3);
    line("M-21 19L19 8V120L-21 134Z", "#ff44a0", 2.6);
    line("M-18 22L16 13M16 118L-18 129", "#ffa6ff", 1.55);
    path("M-6 29L11 25L0 46L12 43L-9 78L-3 54L-14 57Z", "#57f7ff");
    line("M-10 93L-2 84L7 88L1 94L-7 96L-13 105L-3 112L10 108", "#ffa9e2", 3.2);
    glow(0, 53, 45, "#43c7fb51");
    end();
  }
  function city() {
    sky("#160e3d", "#41227a", "#9b42ac", "#ff708e", "#ffb683");
    stars(410, 223, "#fcdaff");
    glow(487, 113, 240, "#f954d79e");
    glow(487, 113, 120, "#ffc1a39f");
    at(487, 113, 1, 1, -0.29);
    c.beginPath();
    c.ellipse(0, 0, 119, 15, 0, 0, tau);
    c.strokeStyle = "#ff9da4";
    c.lineWidth = 4;
    c.stroke();
    oval(0, 0, 57, 57, fade(-58, 59, "#fff4be", "#ffbb9c", "#ff6b99"));
    path(
      "M-55 -16L54 -18L56 -12L-56 -9Z M-49 29L52 24L45 35L-44 35Z",
      "#ffd3a3a8",
    );
    c.beginPath();
    c.ellipse(0, 0, 121, 16, 0, -0.28, PI + 0.34);
    c.strokeStyle = "#ffe5c7";
    c.lineWidth = 1.9;
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, 104, 11, 0, -0.28, PI + 0.34);
    c.strokeStyle = "#ff7da2";
    c.lineWidth = 4;
    c.stroke();
    end();
    for (let j = 0; j < 18; j++)
      cloud(
        rnd(0, 1200),
        rnd(69, 224),
        rnd(81, 246),
        rnd(7, 22),
        "#77398ca0",
        "#b34c9e97",
        "#ff8dbf86",
      );
    for (let x = 0; x < 1200;) {
      const w = rnd(9, 28),
        v = rnd(139, 230);
      box(x, v, w, 312 - v, "#753682");
      box(x + w * 0.22, v - 7, w * 0.6, 9, "#753682");
      if (rnd() > 0.6) box(x + w * 0.5, v - 32, 1.3, 25, "#753682");
      for (let q = 0; q < 4; q++)
        box(x + 2, v + 5 + q * 10, w - 5, 2.8, "#ef80af86");
      x += w + 1;
    }
    box(0, 125, W, 135, fade(125, 260, "#ff6ab600", "#ffa7c897"));
    for (let x = -8; x < W;) {
      const w = rnd(23, 60),
        h = rnd(89, 169) + abs(x - 522) * 0.11;
      tower(
        x,
        313,
        w,
        h,
        false,
        Math.floor(rnd(0, 4)),
        x % 4 < 2 ? "#a497ff" : "#ff84bb",
      );
      x += w + rnd(-4, 10);
    }
    box(0, 113, W, 205, fade(113, 318, "#9862ed00", "#c46bea37", "#e67bccad"));
    spindle(746, 310, 1.02);
    spindle(292, 321, 0.76);
    const lit = ["#2be7f1", "#ff50a3", "#a684ff", "#ffc481"];
    for (const [x, h, w, k] of [
      [56, 267, 74, 0],
      [148, 221, 64, 2],
      [211, 145, 55, 3],
      [305, 126, 61, 1],
      [359, 178, 56, 2],
      [558, 129, 76, 3],
      [627, 175, 49, 1],
      [801, 128, 50, 2],
      [882, 205, 55, 2],
      [934, 185, 87, 1],
      [1017, 235, 65, 0],
      [1106, 213, 96, 1],
    ])
      tower(x, 327, w, h, true, k, lit[k]);
    for (const x of [166, 389, 602, 894, 1007]) {
      box(x, 242, 15, 83, "#191136");
      box(x + 2, 244, 3, 83, "#5b3f7a");
      shape("#28194c", x - 20, 244, x + 33, 244, x + 16, 265, x + 1, 265);
    }
    box(0, 238, W, 12, "#160f38");
    box(0, 241, W, 2.5, "#ba48ab");
    box(0, 243, W, 1, "#ff96c6");
    for (let j = 0; j < 60; j++)
      box(j * 20, 245, 11, 2, j % 3 ? "#6e4397" : "#dd72cb");
    box(0, 215, W, 98, fade(215, 315, "#ca73fb00", "#a565cf8a"));
    box(0, 309, W, 124, fade(309, 432, "#87449a", "#361d68", "#121038"));
    for (let i = 0; i < 220; i++) {
      const x = rnd(0, W),
        h = rnd(2, 128),
        k = lit[i % 4];
      box(x, 309, rnd(1, 8), h, fade(309, 309 + h, k + "98", k + "00"));
    }
    ripples(309, ["#14103dbc", "#f351ce6c", "#4bbbe558", "#1f124fce"], 620);
    reflection(737, 309, 52, "#84e1ff69", "#ecf9fe95");
    for (const side of [-1, 1]) {
      at(side === 1 ? 0 : 1200, 0, side, 1);
      tower(3, 432, 125, 425, true, 1, "#37e8ef");
      tower(122, 432, 80, 246, true, 2, "#ff50bd");
      tower(195, 432, 64, 158, true, 3, "#987aff");
      billboard(132, 106, 0.96);
      path("M-4 0H150L118 23L103 82L67 92L54 185L25 206L17 342H-3Z", "#0f0c28");
      line(
        "M31 13Q174 94 322 -8M66 -6Q164 122 304 -15M38 27Q128 166 248 -12",
        "#170f34",
        3.5,
      );
      line("M35 26Q173 113 357 -10M40 8Q170 66 282 -7", "#47315d", 1.85);
      path(
        "M0 312L70 322L121 355L183 352L234 383L332 405L395 432H0Z",
        "#0d0d28",
      );
      line("M0 329L64 337L116 367L181 364L231 393", "#5250a7", 3);
      end();
    }
  }

  // Small overlays use the same panorama coordinates as the baked artwork.
  function animate(i, t) {
    if (i === 0) {
      for (let j = 0; j < 32; j++) {
        const b = j * 8.3,
          u = (t * (0.25 + 0.018 * (j % 9)) + j * 0.384) % 1;
        const x = 535 + sin(b) * u * 87 + sin(b + t * 3) * 3,
          y = 113 - 90 * u + 27 * u * u;
        c.globalAlpha = 1 - u;
        box(x, y, 1.7, 3.3, j % 2 ? "#fffdbb" : "#ffab43");
      }
      for (const [x, y, h] of [
        [199, 206, 112],
        [992, 192, 118],
        [1044, 217, 94],
      ]) {
        for (let j = 0; j < 6; j++) {
          const u = (j * 0.236 + t * (0.83 + 0.16 * (j % 3))) % 1;
          c.globalAlpha = 0.48 * sin(PI * u);
          box(x + 12 * sin(j * 7), y + u * h, 1.5, 13, "#ffff9f");
        }
      }
    } else if (i === 1) {
      for (let j = 0; j < 26; j++) {
        const q = 0.5 + 0.5 * cos(j * 14.8 + t * 2);
        c.globalAlpha = q * 0.76;
        box(
          473 + ((83 * j) % 299) + sin(t + j) * 9,
          277 + ((27 * j) % 113),
          7 + q * 20,
          1.28,
          "#bdfffe",
        );
      }
      for (let j = 0; j < 13; j++) {
        const z = max(0, sin(7 * j + t * 0.9)) ** 8;
        if (z < 0.05) continue;
        c.globalAlpha = z;
        spark(
          337 + ((181 * j) % 541),
          10 + ((17 * j) % 76),
          1 + z * 3.7,
          "#eeffff",
        );
      }
    } else {
      // A driverless train crosses the lit viaduct behind the platforms.
      const x = ((t * 110 + 265) % 1880) - 280;
      c.globalAlpha = 0.94;
      c.save();
      c.beginPath();
      c.rect(183, 224, 834, 16);
      c.clip();
      for (let j = 0; j < 4; j++) {
        const a = x + 54 * j;
        if (a < 128 || a > 1017) continue;
        shape(
          "#362064",
          a,
          237,
          a + 2,
          225,
          a + 46,
          225,
          a + 53,
          233,
          a + 52,
          237,
        );
        box(a + 2, 234, 49, 1.5, "#fe8dcd");
        for (let n = 0; n < 6; n++) box(a + 4 + n * 7, 227, 5, 4, "#71eaff");
      }
      c.restore();
      for (let j = 0; j < 8; j++) {
        const x = ((t * (21 + 7 * j) + j * 313) % 1430) - 78;
        const y = 45 + ((j * 39) % 150);
        c.globalAlpha = 0.7;
        shape(
          "#592364",
          x - 25,
          y + 1,
          x - 7,
          y - 1,
          x,
          y - 5,
          x + 9,
          y - 4,
          x + 15,
          y + 1,
          x + 5,
          y + 3,
          x - 4,
          y + 3,
        );
        box(x - 11, y, 7, 1.7, "#ff98e7");
        box(x + 3, y - 2, 7, 1.6, "#c1ffff");
      }
    }
  }
  function bake(i) {
    const src = document.createElement("canvas");
    src.width = W * Z;
    src.height = H * Z;
    c = src.getContext("2d", { alpha: false });
    c.scale(Z, Z);
    c.lineCap = c.lineJoin = "round";
    seed = 63842 + i * 3759;
    [caldera, fjord, city][i]();
    c = null;
    cache[i] = src;
    return src;
  }
  return function ExpeditionArt(
    ctx,
    i,
    x,
    y,
    w,
    h,
    p = 0.5,
    t = performance.now() * 0.001,
  ) {
    if (!(w > 0 && h > 0)) return;
    const src = cache[i] || bake(i);
    const width = min(W, (H * w) / h),
      left = (W - width) * max(0, min(1, p));
    ctx.drawImage(src, left * Z, 0, width * Z, H * Z, x, y, w, h);
    if (t && w >= 450) {
      c = ctx;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
      c.scale(w / width, h / H);
      c.translate(-left, 0);
      animate(i, t);
      c.restore();
      c = null;
    }
  };
})();
