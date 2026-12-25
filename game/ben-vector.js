// Ben Tennyson. The hips are the root. Arms and legs follow the world-space
// wrist and ankle targets, so this rig can play on either game's timeline.
(() => {
  "use strict";
  const K = "#0c0e1b",
    navy = "#222639",
    grey = "#545c76",
    blue = "#acbdd3",
    white = "#fbffff",
    lime = "#c1ff26",
    jade = "#65d428",
    skin = "#ffcc92",
    light = "#ffe3ab",
    peach = "#dc8351",
    burn = "#8d3f30",
    chestnut = "#723820",
    umber = "#39171a",
    copper = "#ad572b",
    sun = "#dd8547";
  const { sin, cos, PI, abs, min, max, hypot, atan2 } = Math;
  // Shirt, fold, trouser highlights and shadows, trim.
  const kit = [
    [white, blue, "#819645", "#506639", "#2d4029", "#b2c661", lime],
    [
      "#f43123",
      "#9e1a2a",
      "#39445a",
      "#24283e",
      "#0b1529",
      "#7188a6",
      "#ffde37",
    ],
    ["#55d4ff", "#1279be", "#d8f3ff", "#779acd", "#3b5185", white, "#bffff6"],
    [
      "#302d54",
      "#151532",
      "#393155",
      "#242040",
      "#100c20",
      "#635186",
      "#c278ff",
    ],
    ["#36c259", "#108041", "#344764", "#1c2d46", "#111a2e", "#647b99", white],
    ["#ff9c17", "#d54d11", "#f7f1d6", "#bd8f65", "#693b31", white, "#fff27e"],
  ];
  let look, coat, shade, khaki, moss, pine, gold, trim;
  const paths = new Map();
  let c,
    t,
    state,
    phase,
    locomotion,
    landing,
    apex,
    tuck,
    watch,
    impact,
    p,
    run,
    up,
    down,
    air,
    recoil,
    punch,
    brace,
    strike,
    follow,
    recover,
    blend,
    activate,
    press,
    win,
    defeat,
    fire,
    grab,
    alert,
    fatigued,
    lookY,
    blink,
    breath;
  function path(d, f, b = K, w = 1.52) {
    let h = paths.get(d);
    if (!h) {
      h = new Path2D(d);
      paths.set(d, h);
    }
    if (f) {
      c.fillStyle = f;
      c.fill(h);
    }
    if (b) {
      c.strokeStyle = b;
      c.lineWidth = w;
      c.stroke(h);
    }
  }
  function area(d, f) {
    path(d, f, null);
  }
  function line(d, b = K, w = 0.83) {
    path(d, null, b, w);
  }
  function dot(x, y, a, b, f, edge, w = 1.45) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, PI * 2);
    c.fillStyle = f;
    c.fill();
    if (edge) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function part(x, y, r = 0, sx = 1, sy = 1) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  }
  function bone(x, y, u, v, length = 12) {
    part(
      x,
      y,
      atan2(v - y, u - x) - PI / 2,
      1,
      max(0.12, hypot(u - x, v - y) / length),
    );
  }
  function end() {
    c.restore();
  }
  function mix(a, b, z) {
    return a + (b - a) * z;
  }
  function ease(a, b, x) {
    let v = min(1, max(0, (x - a) / (b - a)));
    return v * v * (3 - 2 * v);
  }
  function aim(x, y, r) {
    dot(x, y, r, r * 1.18, K);
    dot(x, y + 0.04, r * 0.81, r * 0.94, "#53b333");
    dot(x, y + r * 0.34, r * 0.7, r * 0.55, lime);
    dot(x + r * 0.13, y - 0.05, r * 0.4, r * 0.8, K);
    dot(x - r * 0.23, y - r * 0.48, r * 0.25, r * 0.25, white);
  }
  // Draw the iris through the lid aperture, including the downwards
  // glance at the Omnitrix. The far eye is shorter in three-quarter view.
  function eye(outline, x, y, r, far) {
    path(outline, white, null);
    c.save();
    c.clip(paths.get(outline));
    aim(x, y, r);
    c.restore();
    line(outline, K, far ? 0.42 : 0.5);
  }
  function face() {
    // Cheek, jaw, far temple and ear are all anchored to the neck at (0,0).
    path(
      "M-5 -12L5 -15L8 -10L7.93 -6.48L8.78 -5.44L7.99 -4.97L7.6 -2.86L5.17 -.21L2 -.36L-4 -3.3L-6 -7Z",
      skin,
      K,
      1.29,
    );
    area(
      "M-3 -6L-.66 -2.92L4.7 -1.09L6.2 -2L4.97 -.72L2.04 -.89L-3.75 -3.82Z",
      peach,
    );
    area(
      "M-4 -9L.66 -13L6.44 -12L7.71 -8L6.15 -9.42L4.92 -8.13L2.08 -10L-1.41 -6.94L-1.11 -5.45L-3.15 -6.6Z",
      peach,
    );
    // A hit and a hard landing squeeze the eyes shut. During a punch
    // the upper lids lower, but Ben keeps watching the target.
    const effort = max(brace, punch, fire, tuck, landing, impact),
      worry = fatigued * (1 - effort),
      strain = max(effort, 0.56 * alert, 0.57 * run, watch ? 0.51 : 0),
      surprise = down * (1 - strain),
      pinched = max(
        blink,
        recoil,
        defeat,
        tuck * 0.93,
        landing * 0.82,
        impact * 0.76,
      ),
      aperture =
        (1 - 0.94 * pinched) *
        (1 - 0.25 * strain - 0.11 * worry + 0.17 * surprise + 0.06 * win);
    part(0, -6.58, 0.019 * breath, 1, aperture);
    if (aperture > 0.26) {
      const gaze = watch ? 0.79 : 0.64 * lookY + 0.32 * (activate + grab),
        dx = watch ? -0.42 : 0.18 * alert + 0.04 * breath;
      eye(
        "M-.49 -1.2Q1.39 -1.66 4.16 -.64L4 .52Q3.44 2.16 1.51 1.56Q.1 1.16 -.49 -1.2Z",
        2.68 + dx,
        0.08 + gaze,
        1.27,
        false,
      );
      eye(
        "M5.76 -.75L7.78 -1.85L7.49 .16Q7.13 1.41 5.97 .92Z",
        6.91 + 0.6 * dx,
        -0.32 + gaze * 0.8,
        0.85,
        true,
      );
    }
    end();
    if (aperture <= 0.26) {
      line(
        "M.34 -7.2L3.59 -6.35L1.44 -5.85M7.66 -7.49L6 -6.64L7.15 -6.09",
        K,
        0.77,
      );
    }
    const brow =
      0.46 * strain +
      0.44 * pinched -
      0.53 * surprise -
      0.32 * win -
      0.2 * worry;
    part(
      2.08,
      -8.12 + brow,
      0.08 * strain - 0.22 * worry - 0.12 * surprise - 0.14 * win,
    );
    area(
      "M-3.38 -1.12Q-1.48 -1.23 2.57 .7L2.17 1.62L-1.93 -.02L-3.27 -.17Z",
      K,
    );
    end();
    part(
      6.5,
      -8.06 + brow,
      -0.1 * strain + 0.17 * worry + 0.11 * surprise + 0.09 * win,
    );
    area("M-1.36 .47L1.17 -1.48L1.19 -.17L-1.01 1.32Z", K);
    end();
    line("M4.91 -6.06L5.62 -5L4.94 -4.56", burn, 0.41);
    area(
      "M-.48 -4.98L2.19 -4.35L.52 -4.27Z M5.26 -5.41L5.77 -6.01L6.12 -5.09Z",
      light,
    );
    if (
      defeat + recoil > 0.22 ||
      tuck > 0.11 ||
      landing > 0.38 ||
      brace > 0.19 ||
      impact > 0.12
    ) {
      path(
        "M.89 -2.54L2.8 -3.78L5.3 -3.65L6.37 -2.18L3.19 -2.43Z",
        white,
        K,
        0.51,
      );
      line("M1.47 -2.94L2.65 -3.01M4.5 -3.08L5.74 -2.85", burn, 0.25);
    } else if (punch + fire > 0.18 || win > 0.22) {
      const cheering = win > 0.22;
      part(3.7, -3.1, 0, 1, 0.5 + 0.58 * max(punch, fire, win));
      path(
        cheering
          ? "M-2.92 -1.02Q-.35 -.34 2.72 -.94Q1.49 3.56 -2.92 -1.02Z"
          : "M-2.56 -.18L-1 -1.03L2.58 -.57L2.92 .69L1.72 1.7L-1.24 1.33Z",
        umber,
        K,
        0.54,
      );
      area(
        cheering
          ? "M-1.94 -.54Q.16 -.11 2.05 -.49L1.59 .08L-.86 .13Z"
          : "M-2.01 -.11L-.91 -.72L2.28 -.33L2.28 .2L-.44 -.08Z",
        white,
      );
      area(
        cheering
          ? "M-.4 .58L.74 .41L1.43 .58Q.41 1.19 -.4 .58Z"
          : "M-.93 1.01Q.38 .13 1.99 1.14L1.6 1.44Z",
        "#f68472",
      );
      end();
    } else if (worry > 0.35 || surprise > 0.55) {
      part(
        4.22,
        -2.82,
        0.08,
        1,
        0.48 + 0.48 * max(surprise, worry) * (0.69 + 0.26 * breath),
      );
      path("M-1.77 .47Q-.8 -1.89 1.81 -.51L1.56 .88Z", umber, K, 0.53);
      end();
    } else if (watch || grab + activate > 0.12) {
      line("M1.74 -2.81L4.2 -3.15L5.95 -2.78", K, 0.66);
    } else if (alert || run > 0.12 || air) {
      line("M1.48 -2.97Q2.9 -2.37 5.95 -3.02M1.21 -2.58L1.79 -3.43", K, 0.59);
    } else {
      path(
        "M.84 -4.11Q2.78 -3.01 6.21 -3.86L5.59 -2.55Q3.26 -.95 .84 -4.11Z",
        white,
        K,
        0.49,
      );
      line("M.81 -3.61L1.4 -4.35", burn, 0.34);
    }
    // Crown tufts overlap the bangs, trailing the head slightly while running.
    part(-2, -12, -0.066 * run - 0.04 * up + 0.021 * breath);
    path(
      "M-5 2L-8 -.3L-6.48 -.71L-8.1 -2.28L-5.56 -2.86L-6.44 -4.54L-2.62 -4.83L-3.66 -6.92L-.14 -5.94L3.66 -8.58L3.25 -6.33L7.95 -7.51L6.79 -5.58L10.01 -5.84L8.76 -4.05Q11.19 -1.48 10.66 3.18L7.15 .33Z",
      chestnut,
      K,
      1.17,
    );
    area(
      "M-6.35 -2.24L-2.46 -2.61L-1.45 -4.32L-.6 -3.8L2.44 -6.39L2.02 -4.61L5.68 -5.8L4.48 -4.15L7.64 -4.35L6.67 -3.29L8.54 -2.35L5.21 -2.29L3.17 -3.24L3.48 -2.59L-3.56 -.82Z",
      copper,
    );
    end();
    path(
      "M-5.89 -3.18L-8.78 -5.72L-7.8 -5.89L-9.86 -8.81L-8.92 -8.69L-10.18 -12.65L-8.62 -12.24Q-7.67 -15.7 -2.32 -16L.17 -15.15Q5.24 -16.99 7.73 -13.91L8.98 -10.21L8.54 -8.18L6.19 -10.98L5.47 -9.02L2.03 -10.97L-1.11 -8.13L-2.09 -5.41L-3.69 -6.32L-4.73 -3.16Z",
      chestnut,
      K,
      1.17,
    );
    area(
      "M-9.06 -11.06L-7.68 -10.8L-6.92 -11.68L-6.71 -10.88L-1.45 -12.39L-2.21 -11.51L2.47 -12.74L1.79 -13.18L5.78 -12.38L5.46 -13.29L7.66 -12.24L8.19 -9.74L6 -11.95L5.14 -9.95L1.96 -11.83L-1.76 -8.91L-1.72 -10.62L-3.85 -7.1L-5.25 -3.99L-7.37 -5.55L-6.57 -5.87L-8.61 -8.13L-7.61 -8.02Z",
      umber,
    );
    area(
      "M-7.86 -13.91L-6.67 -15.99L-4.91 -16.82L-4.28 -16.23L-.91 -17.05L-.65 -16.38L3.11 -17.05L5.85 -16.5L7.04 -15.36L5.72 -14.98L-1.77 -14.19Z",
      chestnut,
    );
    area(
      "M-8.04 -12.69L-5.38 -14.57L-5.73 -13.8L-1.8 -15.52L-.46 -14.73L1.85 -15.27L5.11 -15.17L7.12 -14.11L3.68 -14.23L4.42 -13.75L.21 -13.97L-2.27 -13.3L-2.09 -13.99Z",
      copper,
    );
    area(
      "M-5.07 -13.74L-1.6 -14.83L-2.26 -14.12L1.91 -14.49L-.63 -13.83L-1.12 -14.21Z",
      sun,
    );
    path(
      "M-3.18 -6.87Q-6.93 -9.31 -6.35 -5.89Q-5.79 -3.19 -3.19 -3.89",
      skin,
      K,
      0.74,
    );
    line("M-5.45 -6.42L-4.91 -6.74L-3.91 -5.69L-4.45 -5.29", burn, 0.5);
    if (look === 1) {
      // Tinted racing goggles worn above the eyes.
      path("M-10 -11L-2 -14L8 -15L9 -10L2 -10L-1 -9L-9 -7Z", navy, K, 1);
      path(
        "M-2 -13L3 -14L3 -10L-1 -9ZM4 -14L8 -14.5L8.5 -11L4.8 -10Z",
        trim,
        K,
        0.75,
      );
      line("M-1 -11L1 -13M5 -12L6 -13", white, 0.74);
    } else if (look === 2) {
      path("M-9 -9L-10 -14Q-8 -22 1 -21Q10 -21 10 -12L-3 -11Z", coat, K, 1.2);
      path("M-10 -13Q0 -16 10 -14L10 -11Q2 -13 -9 -9Z", white, K, 0.95);
      dot(-6, -20, 3.2, 3.2, trim, K, 1.2);
      path("M-8 -4Q-1 1 6 2L6 5Q-6 5 -9 0Z", shade, K, 1);
      line("M-7 -1Q-1 3 5 3", trim, 1.1);
    } else if (look === 3) {
      path("M-9 -10L7 -13L9 -10L-7 -7Z", navy, K, 0.9);
      line("M-7 -8.8L6 -11", trim, 0.9);
      path("M-5 -5L3 -3L8 -3L7 2L3 5L-3 2Z", coat, K, 0.88);
      line("M-2 -2L3 .5L7 -1M2 2L4 3", trim, 0.78);
    } else if (look === 4) {
      path("M-10 -9Q-10 -21 1 -20Q8 -20 10 -13L0 -12Z", coat, K, 1.2);
      path("M-2 -13Q8 -16 14 -12L13 -11L2 -11Z", shade, K, 0.9);
      line("M1 -18L3 -16L5 -18", white, 1.4);
    } else if (look === 5) {
      path("M-8 -6Q-9 -20 0 -20L4 -19Q-6 -18 -5 -6Z", coat, K, 0.92);
      dot(-6, -6, 4.1, 4.9, navy, K, 1);
      dot(-6, -6, 2.6, 3.2, coat);
      line("M-6 -7L-7 -5L-5 -5", trim, 0.8);
      line("M-5 -4Q-4 .4 2 .3", navy, 1.25);
      dot(2, 0.1, 1.3, 0.88, K);
    }
  }
  function trainer(x, y, r, near) {
    part(x, y, r, near ? 1 : 0.95, 1);
    path(
      "M-4 -2.79L1 -4L4 -2L5 -.48L9 .32L10 2.91L8.59 3.55L-4 3.59Z",
      navy,
      K,
      1.4,
    );
    area("M-3.53 .02L1 -1L.44 .61L4.6 -.67L7 1L9.1 1.33L9.4 2.6L-3.6 2.47Z", K);
    area(
      "M-3.16 -1.21L-1.37 -1.67L-1.98 .49L.25 .08L3 -1.86L4.31 -.64L1.22 1.51L-2.55 1.42Z M5.06 1.23L6.53 .28L8.27 .9L8.87 1.62Z",
      near ? (look ? trim : white) : blue,
    );
    line("M-3 2.36L8.85 2.47", white, 0.94);
    line("M-3 2.31L-.43 2.39", lime, 0.79);
    end();
  }
  function leg(x, y, near) {
    const a = phase + (near ? PI : 0),
      step = cos(a) * run,
      dir = near ? -1 : 1;
    let lift = max(0, -sin(a)) * run,
      ax = dir * (10.18 - 8.9 * run + brace * 2 + punch * 1.4) + step * 15.7,
      ay = -4.22 - lift * (10.25 - 2.83 * step) - max(0, -step) * 1.9,
      heel = 0.56 * lift + max(0, -step) * 0.23;
    if (locomotion) {
      // The ground-contact span travels exactly one world pixel backward
      // per pixel of player motion, including when the stride is reversed.
      const d = atan2(-cos(a), sin(a)),
        q = abs(d);
      const contact = 0.88,
        release = 1.38,
        reach = (contact + release) / 2;
      const u = max(0, q - contact);
      const arc =
        q < contact
          ? q
          : q < release
            ? q - (0.5 * u * u) / (release - contact)
            : reach * sin(((PI - q) * 0.5 * PI) / (PI - release));
      const swing = sin((0.5 * PI * u) / (PI - contact));
      const amount = ease(0, 0.73, run);
      ax = mix(
        dir * 10.18,
        dir * 0.94 - (Math.sign(d) * arc * 92) / (2 * PI * 0.958),
        amount,
      );
      lift = swing * swing * run;
      heel = run * swing * (0.44 + 0.43 * sin(d));
      ay = -4.26 - lift * (10.7 - step * 2.3) - 9 * sin(heel);
    }
    ax += up * (near ? -5.6 : 2.62) + down * (near ? -1.5 : 5.24);
    ay -= near ? up * 6.2 + down * 6.4 : up * 13.6 + down * 3.8;
    ax += apex * (near ? -2.75 : 1.2);
    ay -= apex * (near ? 4.5 : 3.2);
    ay -= defeat * (near ? 1.96 : 2.41);
    // Pivot on the rear toe without sliding a planted foot. Running strides
    // stay anchored to distance and the dive only tucks airborne legs.
    if (strike === "dive" && air) {
      const sweep = punch + 0.24 * follow;
      ax -= (near ? 9.4 : 11.6) * sweep;
      ay -= (near ? 7.6 : 0.87) * sweep;
      heel += (near ? 0.24 : 0.48) * punch;
    } else if (strike && near && !air) {
      const pivot =
        (1 - run) *
        (strike === "rise" ? 0.51 : strike === "cross" ? 0.38 : 0.14) *
        punch;
      ax += 8.59 * (1 - cos(pivot)) + 3.55 * sin(pivot);
      ay += 3.55 * (1 - cos(pivot)) - 8.59 * sin(pivot);
      heel += pivot;
    }
    ax = mix(ax, near ? 2 : 16, grab);
    ax = mix(ax, near ? 18 : 25, defeat);
    let kx = mix(
        (x + ax) * 0.5 +
          (near ? 1 : 4.35) +
          3.73 * run +
          lift * 3 +
          landing * 2.72 +
          apex * 1.87 +
          up * (near ? 4 : 8) +
          down * (near ? 1 : 3.72) +
          grab * 3,
        near ? 5 : 14,
        defeat,
      ),
      ky = mix(
        (y + ay) * 0.5 -
          (near ? -0.14 : 1.38) -
          lift * 3.1 -
          up * (near ? 1 : 6) +
          down * (near ? 3 : 1),
        near ? -13 : -7.5,
        defeat,
      );
    if (strike && !air) {
      const bend =
        (1 - run) * (brace * (strike === "rise" ? 4.4 : 2.66) + recover * 1.65);
      kx += bend;
      ky -= bend * 0.26;
    }
    if (tuck) {
      ax = mix(ax, near ? -5 : 0.75, tuck);
      ay = mix(ay, near ? -5.4 : -7.3, tuck);
      kx = mix(kx, near ? 3.9 : 9, tuck);
      ky = mix(ky, near ? -15.6 : -17.8, tuck);
    }
    trainer(
      ax,
      ay,
      mix(
        heel + air * (near ? 0.48 : -0.16) - defeat * 0.59,
        near ? 0.12 : -0.27,
        tuck,
      ),
      near,
    );
    bone(kx, ky, ax, ay, 12.4);
    path(
      "M-4 -1L1 -3L4 0L4.84 5L5.45 11.91L1 11.21L-5.61 12.76L-5.02 6.7Z",
      near ? khaki : moss,
      K,
      1.39,
    );
    area(
      "M-3.65 1L-.92 3L-2.04 4L2.12 5.33L-.38 5.53L-3.45 8.93L-4.21 10.54Z",
      near ? moss : pine,
    );
    area(
      "M2.48 2L3.73 4.5L4.53 8.37L2.66 7.62L3.11 8.87L.66 6.35L3.31 6.74Z",
      near ? gold : khaki,
    );
    path(
      "M-5.01 9.37L-1.48 8.44L4.81 8.79L5.39 12L.23 11.64L-5.43 12.89Z",
      near ? moss : pine,
      K,
      1.11,
    );
    line("M-4.11 10.2L-1.6 9.43L3.52 9.81", near ? khaki : moss, 0.82);
    end();
    bone(x, y, kx, ky);
    path(
      "M-5 -.35L-2 -3L4 -2L5 2L3.97 10.3L2.5 13L-1 13.4L-4.4 11Z",
      near ? khaki : moss,
      K,
      1.45,
    );
    area(
      "M-4.13 1L-1.01 1.34L-2.06 5L.59 10.91L2.11 11.71L.15 12.74L-3.89 10.72Z",
      near ? moss : pine,
    );
    area("M1.2 2L4.23 1L3.01 9.94L1.43 7.36L1.94 8Z", near ? gold : khaki);
    if (near) {
      c.scale(-1, 1);
      path(
        "M.92 4.25L5.95 4.58L5.76 10.48L3.19 11.49L.42 10.07Z",
        moss,
        K,
        1.09,
      );
      area("M3.13 6.88L5.28 7.03L5.02 9.94L3.46 10.59Z", khaki);
      path("M.36 3.66L6.45 4.06L6.1 6.48L3.36 7.16L.23 6.12Z", khaki, K, 0.89);
      line("M1.14 4.63L5.03 4.93", gold, 0.57);
      dot(3.27, 5.84, 0.57, 0.55, K);
    }
    end();
  }
  function torso() {
    // Tail of the shirt follows the waistband and remains above the top seams.
    path(
      "M-7.81 -.42L-5 -4L5 -3.83L7.48 .84L5.87 3.84L1.19 3.6L-.33 4.49L-5.7 4.07Z",
      khaki,
    );
    area(
      "M-7.21 .58L-4.22 .66L-.26 2.77L3.87 1.5L4.65 2.53L6.53 .29L5.56 3L1.45 3L-.54 4.09L-3 2.98Z",
      moss,
    );
    area("M-6.9 -.22L6.64 -.64L6.63 1.08L4.41 1.57L.28 1.17L-6.83 1.83Z", pine);
    path(
      "M-2.49 -20.4L1.79 -22.21L4.75 -17.22L2.1 -14.91L-1.66 -16.32Z",
      skin,
      K,
      1.18,
    );
    area("M-1.94 -19.37L2.21 -20.08L3.23 -17.48L.56 -16.44Z", peach);
    path(
      "M-7.21 -14.93L-5.26 -17.69L-2.1 -18.84L2 -17.05L4.27 -18.16L7.51 -15.32L6.72 -8.52L5.14 -6L6.84 -4.52L6.11 -3.48L7.24 -.35L.15 .49L-7.51 .11L-7.34 -2.74L-6.45 -5.91Z",
      coat,
    );
    area(
      "M-6.75 -15.16L-4.34 -16.62L-3.29 -12.59L-1.73 -12.17L-5.22 -9.11L-3.64 -8.98L-5.68 -5.86L-1.72 -6.42L-4.64 -5.06L-2.37 -3.5L2.36 -3.18L5.69 -4.39L5.15 -2.33L6.23 -.75L.67 -.35L-6.99 -.32L-6.71 -2.76L-5.77 -5.39Z",
      shade,
    );
    area(
      "M-3.34 -17.91L-2.08 -19.21L1.53 -17.64L4.1 -18.69L5.29 -17.35L4.16 -15.62L4.79 -11.31L3.44 -5.11L4.54 -.16L-.41 .72L-.91 -3.61L.37 -12.17L-.07 -15.31Z",
      K,
    );
    area(
      "M.77 -14.41L3.21 -14.84L3.62 -11.52L.3 -7.04Z M.49 -5.51L2.24 -4.11L3.53 -.66L.44 -.33Z",
      navy,
    );
    line("M-6.31 -1.36L-1.45 -1.21M5.21 -1.45L5.76 -1.48", grey, 0.61);
    if (look === 1) {
      area("M-6 -14L1 -11L7 -14L7 -11L1 -8L-6 -11Z", white);
      area("M-6 -5H-4V-3H-6ZM-4 -3H-2V-1H-4ZM-2 -5H0V-3H-2Z", white);
      line("M2 -17V-1", trim, 0.85);
    } else if (look === 2) {
      path("M-6 -16L2 -14L7 -17L7 -12L3 -11L-6 -13Z", white, K, 0.72);
      line("M-5 -10L1 -8L6 -10M-5 -6L1 -4L6 -6", trim, 1.15);
    } else if (look === 3) {
      area("M-6 -16L2 -11L7 -15L6 -11L2 -7L-5 -12Z", trim);
      line("M-5 -9L2 -5L5 -8", trim, 0.72);
    } else if (look === 4) {
      path("M-7 -16L-4 -19L1 -14L.6 -.6L-6 0Z", coat, K, 0.8);
      line("M-5 -12H.6M4 -12H7", white, 2.1);
      dot(-1.9, -11.9, 3.5, 3.5, K, white, 0.6);
      line("M-3.6 -13V-11M-2.1 -13.2H-.5V-10.7H-2.1Z", white, 0.64);
    } else if (look === 5) {
      path("M-6 -17L1 -13L7 -16L6 -10L3 -7L-6 -10Z", white, K, 0.9);
      area("M2 -13L-.2 -10H2L1 -8L4 -11H2Z", shade);
      line("M-5 -5H6", trim, 1.1);
    }
  }
  function dial(x, y, r) {
    const red = watch?.red || (locomotion && window.Wrist?.red);
    part(x, y, r);
    path(
      "M-4.33 -2.25L-3.72 -4L2.26 -4.26L3.54 -2.59L4.11 2.68L2.91 3.84L-3.1 3.74L-4.54 2.16Z",
      navy,
      K,
      1.05,
    );
    area(
      "M-4 -1.13L-2.57 -.31L-2.81 2.42L-3.97 1.94Z M2.53 -.55L3.34 -.76L3.99 1.56L3.1 2.1Z",
      white,
    );
    // Only the circular bezel follows the selection wheel, not the strap.
    if (watch) {
      const scale = 1.2 - 0.13 * impact;
      part(0, 0, watch.turn || 0, scale, scale);
    }
    dot(0.05, 0.06, 3.86, 3.96, blue, K, 1.16);
    dot(0.17, 0.22, 3.13, 3.2, K);
    area(
      "M-2.06 -1.83Q.19 -3.13 2.29 -1.75L.74 .18L2.39 2.21Q.17 3.26 -2.06 2.19L-.53 .18Z",
      red ? "#ff2e41" : lime,
    );
    line("M-1.23 -1.62L.46 -1.81", white, 0.44);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.33;
      dot(cos(a) * 3.6, sin(a) * 3.6, 0.6, 0.6, K);
      dot(cos(a) * 3.6, sin(a) * 3.6, 0.33, 0.33, red ? "#ff6261" : jade);
    }
    if (watch) {
      line("M-1.39 -3.46L-.91 -4.19L-.46 -3.59", red ? "#ff4944" : lime, 0.58);
      end();
    }
    if (activate && p > 0.46) {
      c.globalAlpha *= 0.52 + 0.3 * abs(sin(t * 21));
      dot(0, 0, 2.71, 2.71, "#d5ff58");
    }
    end();
  }
  function fist(x, y, r, open = false) {
    part(x, y, r);
    if (open) {
      path(
        "M-1 -1.44L1.57 -3.35L4.42 -3.32L3.31 -1.85L8.1 -2.14L9 -.78L7.85 .23L8.98 .75L8.43 1.83L6.95 2.34L6.64 3.54L4.32 3.98L-.26 1.72Z",
        skin,
        K,
        1.14,
      );
      area(
        "M-.38 .83L4.11 1.89L8.16 1.14L6.03 2.27L6.23 3.04L4.51 3.43L.39 1.57Z",
        peach,
      );
      line("M4 .04L7.88 -.17M4.43 1.4L7.21 1.09", burn, 0.61);
      line("M2.19 -1.61L.46 -.35", burn, 0.67);
    } else {
      path(
        "M-1 -1L.64 -3L4.74 -3.8L6.83 -2.94L7.43 .11L6.08 3.32L2.02 3.53L-.11 2.08Z",
        skin,
        K,
        1.22,
      );
      area("M.12 1.47L1.77 1.08L3.11 1.87L6.8 .81L5.56 2.88L2 2.92Z", peach);
      line(
        "M.68 .06L2.25 -.91L4.07 .03L4 .89L2.42 1.07M3.73 1.23L3.32 2.93M5.57 .19L5.27 2.81M6.68 -.44L6.17 1.26",
        burn,
        0.66,
      );
      line("M1.73 -2.12L4.07 -2.52L5.76 -2.29", light, 0.79);
    }
    end();
  }
  function gadget(x, y, r) {
    part(x, y, r, 0.81, 0.81);
    path("M-1 -4L3 -9L6 -5L3 6L0 8L-2 7Z", navy, K, 1.28);
    for (const i of [-1, 1]) {
      part(5, i * 2.67, i * 0.13);
      path("M0 -1.62L11 -1.64L13 -1L13 1L11 1.41L0 1.61Z", grey, K, 1.37);
      area("M1 -1L9 -1.16L8 .03L1 .14Z", blue);
      path("M9 -2H14V1.94H9Z", "#ae2641", K, 0.99);
      area("M10 -1H13V0H10Z", "#ff7373");
      end();
    }
    path("M-7 -3L-6 -6L0 -8L7 -7L8 -4L6 2L2 3L-5 1Z", grey, K, 1.48);
    area("M-6 -4L-3 -6L1 -7L6 -6L5 -4L-2 -4Z", blue);
    line("M-5 -2L4 -2", K, 1.09);
    dot(1, -2, 2.19, 2.19, "#ef3147", K, 0.9);
    dot(0.53, -2.63, 0.65, 0.65, white);
    if (state === "shoot" && p > 0.29 && p < 0.76) {
      const g = sin(((p - 0.29) * PI) / 0.47);
      part(16, 0, t * 12, g, g);
      path(
        "M0 -7L2 -2L7 0L1 2L0 6L-2 1L-6 0L-1 -2Z",
        "#fffc9d",
        "#ff7f32",
        1.41,
      );
      end();
    }
    end();
  }
  function arm(sx, sy, ex, ey, wx, wy, near, handR, open, device) {
    const direction = atan2(wy - ey, wx - ex);
    bone(sx, sy, ex, ey);
    path(
      watch && near
        ? "M-2.51 4L2.76 4L2.14 11.68L.16 12.56L-2.27 11.75Z"
        : "M-2.51 4L2.76 4L2.14 12.31L.16 13.57L-2.27 12.33Z",
      skin,
      K,
      1.38,
    );
    area(
      "M-1.93 6L1.59 6L.31 8.21L-1.08 10.47L-1.22 12.48L-1.94 12.06Z",
      peach,
    );
    path(
      "M-4.09 .47Q-3.2 -4.81 2.02 -3.08L4.02 .31L3.94 7.93L.02 7.54L-3.94 8.07Z",
      coat,
      K,
      1.44,
    );
    area(
      "M-3.54 .46L-2.26 -.74L-1.88 3.92L2.89 1.21L1.21 5.91L-3.48 5.91Z",
      shade,
    );
    area("M-4.12 5.22L1.18 5.12L4.09 5.53L4.19 8.21L-.1 7.98L-4.07 8.47Z", K);
    if (look) {
      line("M-3.7 6.5L3.8 6.5", trim, 1.13);
      if (look === 1 || look === 4) line("M-3.6 1L3.45 1", white, 1.7);
      if (look === 3 || look === 5) area("M-2 -1L2 1L-2 4L-.5 1Z", trim);
    } else line("M-3.17 6.17L-.86 6.14", grey, 0.45);
    end();
    if (watch && near) return;
    bone(ex, ey, wx, wy);
    path(
      "M-2.45 -.03Q0 -3.14 2.57 -.14L2.75 4.13L1.85 11.99L-2.02 12.51L-2.98 3.18Z",
      skin,
      K,
      1.21,
    );
    area(
      "M-2.36 .12L-.88 2.27L-.31 6.24L.86 11.85L-1.42 11.65L-2.31 4.67Z",
      peach,
    );
    line("M.86 .06L1.87 2.02L1.52 5.14", light, 0.86);
    end();
    if (device) gadget(wx + 1.4, wy - 1.69, handR - 0.19);
    if (watch && !near) {
      part(wx, wy + 0.86, 0, 0.87, 0.91);
      fist(0, 0, handR);
      end();
    } else fist(wx, wy, handR, open);
    if (!near) dial(mix(ex, wx, 0.737), mix(ey, wy, 0.737), direction);
  }
  // Right forearm and hand share a contour. Anchor the fingers to the rim,
  // unfold them on the backswing and flatten the palm as it lands.
  function watchHand(ex, ey, wx, wy, angle, release) {
    part(wx, wy, angle, -1, 1);
    const co = cos(angle),
      si = sin(angle);
    const x = -((ex - wx) * co + (ey - wy) * si),
      y = (ey - wy) * co - (ex - wx) * si;
    const length = max(1, hypot(x, y)),
      nx = y / length,
      ny = -x / length;
    const d = release;
    const skinPath = new Path2D();
    skinPath.moveTo(x - 2.15 * nx, y - 2.15 * ny);
    skinPath.quadraticCurveTo(
      x + (3.1 * x) / length,
      y + (3.1 * y) / length,
      x + 2.38 * nx,
      y + 2.38 * ny,
    );
    skinPath.lineTo(x * 0.71 + 2.87 * nx, y * 0.71 + 2.87 * ny);
    skinPath.quadraticCurveTo(
      x * 0.29 + 2.19 * nx,
      y * 0.29 + 2.19 * ny,
      0.86,
      -1.72,
    );
    skinPath.lineTo(-2.56, -2.88);
    skinPath.lineTo(-5.83, -3.01);
    // Projected middle finger behind the index.
    skinPath.lineTo(-8.5 - d * 0.85, -2.31);
    skinPath.lineTo(-9.57 - d * 0.94, -1.36);
    skinPath.lineTo(-9.47 - d * 1.18, -0.93 - d * 0.09);
    skinPath.lineTo(-10.5 - d * 0.98, -0.36);
    skinPath.lineTo(-10.98 - d * 0.46, 1.03 - d * 0.14);
    skinPath.lineTo(-10.72 - d * 0.23, 2.57 - d * 1.21);
    skinPath.quadraticCurveTo(-10.03, 3.37 - d * 1.62, -9.11, 2.64 - d * 0.93);
    skinPath.lineTo(-8.46, 1.42 + d * 0.44);
    skinPath.lineTo(-6.56, 1.1 + d * 0.94);
    skinPath.lineTo(-5.1, 1.35 + d * 0.66);
    // Thumb wraps around the near edge. It slides under the palm at impact.
    skinPath.lineTo(-4.18 - d * 1.05, 2.21 + d * 0.19);
    skinPath.lineTo(-4.3 - d * 2.11, 3.97 - d * 1.31);
    skinPath.quadraticCurveTo(
      -3.91 - d * 2,
      5.2 - d * 1.93,
      -2.82 - d * 1.5,
      4.41 - d * 1.55,
    );
    skinPath.lineTo(-1.4 - d * 0.43, 2.68 - d * 0.66);
    skinPath.quadraticCurveTo(-0.85, 1.45, 0.32, 1.89);
    skinPath.lineTo(x * 0.64 - 2.46 * nx, y * 0.64 - 2.46 * ny);
    skinPath.closePath();
    c.fillStyle = skin;
    c.fill(skinPath);
    c.save();
    c.clip(skinPath);
    const shadePath = new Path2D();
    shadePath.moveTo(0, 0.47);
    shadePath.lineTo(x * 0.82 - 0.86 * nx, y * 0.82 - 0.86 * ny);
    shadePath.lineTo(x + 0.6 * nx, y + 0.6 * ny);
    shadePath.lineTo(x + (3 * x) / length, y + (3 * y) / length);
    shadePath.lineTo(x - 4 * nx, y - 4 * ny);
    shadePath.lineTo(-3, 2.4);
    shadePath.lineTo(-2, 0.42);
    c.fillStyle = peach;
    c.fill(shadePath);
    area(
      "M-11.5 1.37L-8.09 .17L-5.58 .37L-6.62 1.08L-2.23 .21L-2.77 1.41L-.7 .83L-.8 4.98L-10 5Z",
      peach,
    );
    line(
      "M-9.53 -.92L-7.31 -1.54L-5.14 -1.32M-5.47 1.44L-4.26 .53L-2.64 .24M-.2 1.61L.35 .41",
      burn,
      0.52,
    );
    line("M-10.77 .6L-8.38 -.19L-6.18 -.32", burn, 0.46);
    line("M-3.86 2.38L-3.12 1.76", light, 0.65);
    line("M-5.93 -2.15L-3.25 -2.11L-1.97 -1.78", light, 0.82);
    c.beginPath();
    c.moveTo(x * 0.4 + 1.29 * nx, y * 0.4 + 1.29 * ny);
    c.lineTo(x * 0.76 + 1.63 * nx, y * 0.76 + 1.63 * ny);
    c.strokeStyle = light;
    c.lineWidth = 0.77;
    c.stroke();
    c.restore();
    c.lineWidth = 1.15;
    c.strokeStyle = K;
    c.stroke(skinPath);
    end();
  }
  // Angles are measured from the direction Ben faces. We animate the
  // upper arm and forearm separately, keeping both links at full length
  // through the arc instead of interpolating two wrist positions.
  function strikeArm(near, sx, sy, ex, ey, wx, wy, r) {
    const lead = near === (strike === "cross" || strike === "dive");
    const aim = alert ? 0.29 * lookY : 0;
    let upper = near ? 1.94 : 1.3,
      lower = near ? -0.48 : -0.96;
    if (lead) {
      switch (strike) {
        case "jab":
          upper += 0.53 * brace;
          lower += 0.44 * brace;
          upper = mix(upper, 0.13 + aim + 0.13 * follow, punch);
          lower = mix(lower, -0.19 + aim + 0.06 * follow, punch);
          break;
        case "cross":
          upper += 0.64 * brace;
          lower += 0.51 * brace;
          upper = mix(upper, 0.22 + aim + 0.06 * follow, punch);
          lower = mix(lower, -0.075 + aim + 0.17 * follow, punch);
          break;
        case "rise":
          upper += 0.45 * brace;
          lower += 1.18 * brace;
          upper = mix(upper, -0.025 + 0.5 * aim - 0.75 * follow, punch);
          lower = mix(lower, -1.11 + 0.58 * aim - 0.49 * follow, punch);
          break;
        case "dive":
          upper += 0.85 * brace;
          lower += 0.93 * brace;
          upper = mix(upper, 0.77 + 0.43 * aim + 0.15 * follow, punch);
          lower = mix(lower, 0.62 + 0.43 * aim + 0.16 * follow, punch);
          break;
      }
      upper += 0.31 * recover;
      lower += 0.26 * recover;
    } else if (strike === "dive") {
      // The watch arm trails back as a counterweight.
      upper = mix(upper, 3.46, punch);
      lower = mix(lower, -2.47, punch);
    } else if (strike === "rise") {
      upper += 0.49 * punch;
      lower += 0.44 * punch;
    } else if (near) {
      upper -= 0.22 * punch;
      lower -= 0.19 * punch;
    } else {
      upper += 0.36 * punch;
      lower += 0.46 * punch;
    }
    // Keep the same direction of rotation while the runner changes stride.
    // The rear arm crosses the negative X axis as Ben drops from a jump.
    const turn = (a, b) => mix(near && a < -PI / 2 ? a + 2 * PI : a, b, blend);
    const armAngle = turn(atan2(ey - sy, ex - sx), upper);
    const foreAngle = turn(atan2(wy - ey, wx - ex), lower);
    const armLength = mix(
      hypot(ex - sx, ey - sy),
      11.77 + (lead ? 1.16 * punch : 0),
      blend,
    );
    const foreLength = mix(
      hypot(wx - ex, wy - ey),
      11.53 + (lead ? 0.72 * punch : 0),
      blend,
    );
    const elbowX = sx + cos(armAngle) * armLength,
      elbowY = sy + sin(armAngle) * armLength;
    const wristX = elbowX + cos(foreAngle) * foreLength,
      wristY = elbowY + sin(foreAngle) * foreLength;
    if (lead && p > 0.21 && p < 0.55) {
      const speed = ease(0.21, 0.31, p) * (1 - ease(0.36, 0.55, p));
      part(wristX, wristY, foreAngle);
      c.globalAlpha *= speed * 0.84;
      if (strike === "rise") {
        area("M3.5 4.2Q-8 8 -26 -4.5Q-8 11 3.5 4.2Z", lime);
        area("M-2 7Q-8 9 -18 3Q-9 10 -2 7Z", white);
      } else {
        area("M3 -4.8L-18 -6.2L-5 -5.9Z M.4 4.61L-13 6.44L-7 4.92Z", white);
        area("M-2 -6.46L-26 -8.54L-9 -7.77Z", trim);
      }
      end();
    }
    return [elbowX, elbowY, wristX, wristY, turn(r, lower)];
  }
  function buildPose() {
    const sw = sin(phase),
      step = cos(phase),
      drive = 1 - 0.43 * run - 0.31 * air;
    let x = -1.18 + run * 0.87 + grab * 1.9 - recoil * 2.33,
      y =
        -23.9 +
        breath * 0.44 +
        run * (1.32 + sin(phase * 2 + 0.44) * 1.18) +
        grab * 7.32 +
        landing * 4.7 -
        apex * 0.92 +
        recoil * 2.6 +
        defeat * 14.37,
      lean =
        0.101 +
        0.026 * breath +
        run * 0.34 +
        up * 0.23 -
        down * 0.21 +
        grab * 0.69 +
        landing * 0.17 -
        0.065 * apex -
        recoil * 0.42 -
        win * 0.15 -
        activate * 0.12 -
        fire * 0.18;
    if (strike) {
      // Load the rear leg, transfer weight and settle after contact.
      const cross = strike === "cross";
      if (strike === "rise") {
        x += drive * (6.3 * punch - 3.9 * brace - 2.4 * recover);
        y +=
          drive *
          (6.51 * brace - 2.07 * punch - 1.12 * follow + 3.12 * recover);
        lean +=
          drive *
          (0.35 * brace + 0.07 * punch - 0.36 * follow + 0.19 * recover);
      } else if (strike === "dive") {
        x += 3.2 * punch - 2.47 * brace;
        y += 2.91 * punch - 2.16 * brace;
        lean = mix(lean - 0.22 * brace, 0.83 + 0.13 * follow, punch);
      } else {
        x +=
          drive * ((cross ? 6.25 : 3.61) * punch - 2.6 * brace - 1.5 * recover);
        y +=
          drive *
          (2.93 * brace + (cross ? 1.8 : 0.25) * punch + 0.98 * recover);
        lean +=
          drive *
          ((cross ? 0.305 : 0.21) * punch - 0.15 * brace - 0.11 * recover);
      }
    }
    const slam = watch?.stage === "slam",
      q = watch?.progress || 0;
    const raised = slam ? ease(0.02, 0.36, q) * (1 - ease(0.42, 0.65, q)) : 0;
    const drop = slam ? ease(0.45, 0.65, q) * (1 - ease(0.68, 0.87, q)) : 0;
    const release = slam ? ease(0.045, 0.29, q) : 0;
    if (watch) {
      lean = lean * 0.56 + 0.095 - 0.11 * raised + 0.09 * impact;
      y += impact * 1.52 - raised * 0.86;
    }
    lean = mix(lean, -1.56, defeat);
    // Roll from the feet onto a rounded back. The tucked chin follows the
    // knees, while the inside arm shields the head and displays the watch.
    lean = mix(lean, 0.86, tuck);
    x = mix(x, -9.48, tuck);
    y = mix(y, -17.15, tuck);
    const ca = cos(lean),
      sa = sin(lean);
    // Turn the chest to present the left forearm across the body. The
    // nearer right elbow leads a short palm-down strike toward the dial.
    const dialX = x + 11.92 + 11.4 * sa,
      dialY = y - 6.68 + 0.68 * impact;
    const turn = watch
      ? 0.24 * sin((watch.turn || 0) + 0.11 * sin(q * 6)) * (1 - release)
      : 0;
    const palmAngle = turn - 0.145 * raised + 0.04 * drop;
    const swing = 4 * raised * (1 - raised);
    const wristX =
      dialX - 6.23 * cos(turn) + 5.9 * sin(turn) + 5.7 * raised + 0.8 * swing;
    const wristY =
      dialY -
      6.23 * sin(turn) -
      5.9 * cos(turn) -
      5.92 * raised +
      2.9 * drop +
      0.77 * impact;
    const elbowX = dialX - 17.2 + 8.5 * raised - swing * 0.68;
    const elbowY = dialY + 1.17 - 4.83 * raised - 2.24 * drop;
    function pose(near) {
      const side = near ? -1 : 1,
        stride = side * step;
      const reach = strike === "cross" && near ? 4.29 * punch : 0;
      const sx = x + ca * side * 4.53 + sa * 14.56 + reach,
        sy = y + sa * side * 4.53 - ca * 14.56 + reach * 0.32;
      let ex = sx + side * (near ? 6.28 : 4.01),
        ey = sy + (near ? 9.42 : 10.06),
        wx = ex + (near ? 10.56 : 5.66),
        wy = ey + (near ? 2.1 : -7.43) + breath * 0.45,
        r = near ? 0.09 : -0.67;
      let open = false,
        device = false;
      if (run) {
        const upper = -0.21 - 1.15 * stride;
        const angle =
          0.5 + 1.29 * stride + 0.57 * max(0, stride) ** 2 + 0.09 * sw;
        const elbowX = sx + 11.8 * sin(upper),
          elbowY = sy + 11.8 * cos(upper);
        r = mix(r, angle, run);
        ex = mix(ex, elbowX, run);
        ey = mix(ey, elbowY, run);
        wx = mix(wx, elbowX + 11.6 * cos(angle), run);
        wy = mix(wy, elbowY + 11.6 * sin(angle), run);
        open = stride * run > 0.68;
      } else if (air) {
        ex = sx + side * (9 + down * 1.13);
        ey = sy + 4 + up * (near ? 3 : 0) - down * 4;
        wx = ex + side * (near ? 7 : 6);
        wy = ey + (near ? 5 : -6) - down * 6;
        r = near ? 2.44 + 0.52 * down : -0.49 - 0.27 * down;
        ex += side * apex * 1.52;
        ey -= apex * (near ? 2.6 : 4.8);
        wx += side * apex * 0.9;
        wy -= apex * (near ? 5.5 : 8.2);
        r += apex * (near ? 0.24 : -0.48);
        open = down > 0.42 || apex > 0.35;
      }
      if (landing > 0) {
        ex = mix(ex, sx + side * 8.7, landing);
        ey = mix(ey, sy + 7.9, landing);
        wx = mix(wx, sx + side * 16.5, landing);
        wy = mix(wy, sy + 16, landing);
        r = mix(r, near ? 2.2 : 0.72, landing);
        if (landing > 0.42) open = true;
      }
      if (strike) {
        [ex, ey, wx, wy, r] = strikeArm(near, sx, sy, ex, ey, wx, wy, r);
        if (blend > 0.14) open = false;
      } else if (activate) {
        const ready = ease(0, 0.29, p);
        if (near) {
          ex = mix(ex, x - 8, ready);
          ey = mix(ey, y - 7, ready);
          wx = mix(wx, x + 5, ready);
          wy = mix(wy, y - 8, ready) + press;
          r = -0.15;
        } else {
          ex = mix(ex, x + 15, ready);
          ey = mix(ey, y - 13 - 5 * (1 - press), ready);
          wx = mix(wx, x + 7.19 + 3.6 * (1 - press), ready);
          wy = mix(wy, y - 13.16 - 7.74 * (1 - press), ready);
          r = mix(r, 2.32, ready);
          open = true;
        }
      } else if (win) {
        if (near) {
          ex = mix(ex, sx - 7, win);
          ey = mix(ey, sy + 5, win);
          wx = mix(wx, x - 6, win);
          wy = mix(wy, y - 3, win);
          r = mix(r, 0.68, win);
        } else {
          ex = mix(ex, sx + 9, win);
          ey = mix(ey, sy - 8, win);
          wx = mix(wx, ex + 1, win);
          wy = mix(wy, ey - 10.51 - 1.8 * sin(p * PI * 4), win);
          r = mix(r, -1.49, win);
        }
      } else if (state === "shoot" || state === "pickup") {
        ex = sx + (near ? 7 : 9) - 5.45 * fire;
        ey = sy + (near ? 8 : 5) + 7 * grab;
        wx = x + (near ? 18 : 22) - 4.1 * fire + 3 * grab;
        wy = y - (near ? 10 : 13) - 3.25 * fire + grab * 17.82;
        r = -0.21 - 0.27 * fire + 0.81 * grab;
        device = !near && (state === "shoot" || p > 0.34);
      } else if (recoil || defeat) {
        ex = mix(ex + side * recoil * 5, near ? -12 : -6, defeat);
        ey = mix(ey - recoil * 5, -4, defeat);
        wx = mix(wx + side * recoil * 8, near ? -18 : -10, defeat);
        wy = mix(wy - 10 * recoil, -4.63, defeat);
        r = mix(r + side * 0.4 * recoil, -2.94, defeat);
        open = true;
      }
      if (watch) {
        if (near) {
          ex = elbowX;
          ey = elbowY;
          wx = wristX;
          wy = wristY;
        } else {
          ex = dialX + 8.55;
          ey = dialY + 3.02;
          wx = dialX - 3.05;
          wy = dialY - 1.08;
          r = 2.74;
        }
        open = false;
      }
      if (tuck) {
        ex = mix(ex, near ? 2.28 : 13.7, tuck);
        ey = mix(ey, near ? -17.4 : -15.5, tuck);
        wx = mix(wx, near ? 13.15 : 17.9, tuck);
        wy = mix(wy, near ? -24.8 : -26.7, tuck);
        r = mix(r, near ? -0.58 : -1.6, tuck);
        if (tuck > 0.22) open = false;
      }
      arm(sx, sy, ex, ey, wx, wy, near, r, open, device);
    }
    leg(x + 3.26, y + 1, false);
    leg(x - 3.21, y + 1, true);
    if (!activate && !watch) pose(false);
    part(x, y, lean);
    torso();
    part(
      0.42,
      -19.33 + breath * 0.07,
      -lean * 0.64 * (1 - defeat) +
        tuck * 1.47 +
        0.29 * activate * ease(0.08, 0.42, p) +
        0.12 * grab -
        0.14 * win -
        0.21 * recoil +
        (strike === "rise" ? -0.17 : strike === "dive" ? 0.29 : 0.035) * punch +
        (watch ? 0 : 0.13 * lookY + 0.065 * fatigued) +
        (watch ? 0.36 - 0.31 * raised + 0.06 * impact : 0),
    );
    face();
    end();
    end();
    if (watch) pose(false);
    pose(true);
    if (activate) pose(false);
    if (watch) {
      watchHand(elbowX, elbowY, wristX, wristY, palmAngle, release);
      if (impact > 0.01) {
        part(dialX, dialY);
        c.globalAlpha *= impact;
        c.globalAlpha *= 0.44;
        dot(0, 0, 4.5, 4.5, watch.red ? "#ff8e72" : "#ecffab");
        c.globalAlpha /= 0.44;
        line(
          "M-5.5 -3L-9.1 -6M-6.4 .6L-10.8 1.7M1.5 5.5L2 9M4 4L8.5 6.7M5 -4L8 -7.5",
          watch.red ? "#ff5b59" : "#ceff53",
          1.2,
        );
        end();
      }
    }
  }
  // Outer contact points of the tucked pose, in rig coordinates. Use the
  // projected sole, shoulder, crown or back as the pivot instead of rotating
  // about a fixed radius, which would leave the runner above the floor.
  const contacts = [
    [-9, -2],
    [4, -0.1],
    [11, -5],
    [14, -15],
    [21, -22],
    [25.4, -24],
    [24, -33],
    [21, -36.5],
    [16, -37.7],
    [7, -36.4],
    [-1, -35],
    [-9, -29],
    [-14, -23],
    [-17, -18],
    [-16, -12],
  ];
  function rollHeight(a) {
    let h = 0;
    const u = sin(a),
      v = cos(a);
    for (const [x, y] of contacts) h = max(h, (x - 3.8) * u + (y + 20) * v);
    if (look === 2) h = max(h, (26 - 3.8) * u + (-31 + 20) * v + 3.5);
    return h + 0.55;
  }
  window.paintBen = function (
    ctx,
    seconds,
    animation = "idle",
    progress = 0,
    outfit = window.Omnitrix?.skin || 0,
    motion = null,
  ) {
    look = kit[outfit] ? outfit : 0;
    [coat, shade, khaki, moss, pine, gold, trim] = kit[look];
    c = ctx;
    t = seconds;
    state = animation;
    p = max(0, min(1, progress || 0));
    locomotion =
      !!motion && ["idle", "move", "jump", "fall", "attack"].includes(state);
    const gait = locomotion ? motion.state : state,
      airProgress =
        locomotion && Number.isFinite(motion.airQ) ? motion.airQ : p;
    phase =
      locomotion && Number.isFinite(motion.phase) ? motion.phase : t * 13.9;
    const roll =
      locomotion && Number.isFinite(motion.roll)
        ? min(1, max(0, motion.roll))
        : 0;
    tuck = ease(0, 0.205, roll) * (1 - ease(0.78, 1, roll));
    watch = locomotion && !tuck ? motion.watch : null;
    impact =
      watch?.stage === "slam"
        ? ease(0.615, 0.65, watch.progress) *
          (1 - ease(0.65, 0.84, watch.progress))
        : 0;
    air = +(gait === "jump" || gait === "fall");
    apex = locomotion && air ? min(1, max(0, motion.apex || 0)) : 0;
    landing = locomotion && !air ? min(1, max(0, motion.landing || 0)) : 0;
    run =
      locomotion && !air && Number.isFinite(motion.speed)
        ? max(0, min(1, motion.speed))
        : +(gait === "move");
    // Both aerial phases converge on the same pose at the apex.
    down =
      gait === "jump"
        ? 0.47 * ease(0.12, 1, airProgress)
        : gait === "fall"
          ? 0.47 + 0.53 * ease(0, 0.83, airProgress)
          : 0;
    up = air - down;
    strike =
      state !== "attack" || watch || tuck
        ? null
        : motion?.airStrike
          ? "dive"
          : motion?.combo === 3
            ? "rise"
            : motion?.combo === 2
              ? "cross"
              : "jab";
    // Release on the same tick as the combat hit, then follow through.
    blend = strike ? ease(0, 0.179, p) * (1 - ease(0.69, 1, p)) : 0;
    brace = strike ? ease(0, 0.12, p) * (1 - ease(0.14, 0.31, p)) : 0;
    punch = strike ? ease(0.135, 0.325, p) * (1 - ease(0.46, 0.78, p)) : 0;
    follow = strike ? ease(0.31, 0.49, p) * (1 - ease(0.49, 0.72, p)) : 0;
    recover = strike ? ease(0.49, 0.69, p) * (1 - ease(0.69, 1, p)) : 0;
    activate = +(state === "change");
    press = activate * ease(0.26, 0.51, p) * (1 - ease(0.67, 0.96, p));
    recoil = state === "hurt" ? sin(PI * Math.pow(p, 0.52)) : 0;
    defeat = state === "die" ? ease(0.03, 0.74, p) : 0;
    fire = state === "shoot" ? sin(PI * ease(0.23, 0.66, p)) : 0;
    grab = state === "pickup" ? sin(PI * ease(0, 1, p)) : 0;
    win = state === "win" ? ease(0, 0.24, p) : 0;
    alert = +(motion?.alert ?? false);
    fatigued = 1 - ease(6, 36, motion?.hp ?? 100);
    lookY = alert
      ? min(1, max(-1, motion?.lookY || 0))
      : 0.66 * (down - up) - 0.46 * win;
    blink = (1 - max(punch, brace)) * max(0, 1 - abs((t % 3.64) - 2.17) * 13);
    breath = sin(t * 4.4);
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    c.scale(0.958, 0.958);
    if (tuck) {
      const turn = min(1, max(0, (roll - 0.07) / 0.86));
      const angle =
        (turn - sin(2 * PI * turn) * 0.082) *
        2 *
        PI *
        (motion.reverseRoll ? -1 : 1);
      c.translate(3.8, -mix(20, rollHeight(angle), tuck));
      c.rotate(angle);
      c.translate(-3.8, 20);
    }
    buildPose();
    c.restore();
    c = null;
  };
})();
