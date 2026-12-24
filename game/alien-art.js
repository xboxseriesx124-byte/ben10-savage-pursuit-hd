// Custom cel layers in original DragonBones coordinates. Keeps the existing
// pivots, attachment order and animated silhouettes when mirrored or rotated.
window.drawAlienPart = function (c, i, w, h) {
  c.save();
  c.lineJoin = c.lineCap = "round";
  let drawn = true;
  const ink = "#0c101d",
    white = "#fff",
    sun = "#fff69a";
  function replace() {
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }
  function paint(path, fill, stroke, weight = 1) {
    if (typeof path === "string") path = new Path2D(path);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = weight;
      c.stroke(path);
    }
  }
  function line(path, color, width) {
    paint(path, null, color, width);
  }
  function oval(x, y, rx, ry, color, stroke, lw) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(p, color, stroke, lw);
  }
  function grad(x, y, a, b, ...colors) {
    const g = c.createLinearGradient(x, y, a, b);
    colors.forEach((v, n) => g.addColorStop(n / (colors.length - 1), v));
    return g;
  }
  function badge(x, y, r, k = 1, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale((k * r) / 10, r / 10);
    oval(
      0,
      0,
      10,
      10,
      grad(0, -10, 0, 10, "#dbeef5", "#51586b", "#1b2032"),
      ink,
      1,
    );
    oval(0, 0, 8.3, 8.3, "#070917");
    paint(
      "M-6 -5.4Q0 -10.5 6 -5.4L1 0L6 5.4Q0 10.5 -6 5.4L-1 0Z",
      grad(0, -7, 0, 8, white, white, "#bef2dc"),
    );
    line("M-7 -5Q-5 -8 -2 -8.5", "#f7ffff", 0.85);
    c.restore();
  }
  c.globalCompositeOperation = "source-atop";
  if (i <= 18 || (i >= 131 && i <= 138)) {
    const bark = "#062b26",
      shadow = "#07502a",
      mint = "#ceff75",
      green = grad(0, 1, w, h, "#96db36", "#359d24", "#07532d");
    function eye(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      oval(0, 0, 2, 2.25, bark);
      oval(
        0,
        0,
        1.46,
        1.69,
        grad(0, -1.7, 0, 1.7, "#037984", "#00ffdb", "#7cffae"),
      );
      oval(-0.37, 0, 0.55, 1.42, ink);
      oval(-0.76, -0.8, 0.38, 0.4, white);
      c.restore();
    }
    switch (i) {
      case 8:
        replace();
        paint(
          "M.3 4Q.9 1.8 5.7 .25L4.8 2.3L5 8.6L3.7 9.6L1.1 9L.3 6Z",
          green,
          bark,
          0.48,
        );
        paint("M.3 6L3.4 7.1L4.8 5.8L4.8 8.6L3.4 9.4L1.4 8.7Z", shadow);
        paint("M.6 4L2 2.3L4.4 1.2L2.7 3Z", mint);
        eye(2.03, 5.1, 1.01);
        line("M1 7.7L2 8L3.8 7.55", bark, 0.39);
        break;
      case 7:
        replace();
        paint(
          "M5.6 25.5C.2 18 -1.6 4 4 2.4Q6.7 1.6 6.9 5L6.7 10L8.6 11Q10.8 1 15 .7C18.6 .5 13.8 8 14.8 14Q9 15.3 5.6 25.5Z",
          green,
          bark,
          0.56,
        );
        paint("M5.5 24Q.4 11 4.6 6L7 10L9.5 11Q6.2 15 5.5 24Z", bark);
        paint("M6.4 22C11 15 7.9 7 15.8 2Q11 6 9.3 16Z", mint);
        paint(
          "M1.2 12Q.8 6 4.6 3Q2.3 7 1.2 12M9.4 8L8.4 6.2L10.1 6.8M11.4 3.8L11 1.7L12.4 2.8",
          sun,
        );
        line("M9 16L13 11M9.6 12L12 9", shadow, 0.41);
        break;
      case 6:
        replace();
        paint(
          "M.4 8Q.7 1 4 .7L11 .3Q15 1 13.9 7L15.5 11L12 10L13.5 16.3L10 15L11.6 21.6L8 19L2.7 19Z",
          green,
          bark,
          0.56,
        );
        paint(
          "M6 1L7 7L11 3L8 7.5L9.6 11M9.7 4L12.3 3L11.5 7M10.6 15L13.6 16.7L12 13M9.1 19L11.9 21.7L11 18M13.1 9L15.8 11.3L15 8",
          bark,
        );
        paint(
          "M.6 10Q2 5 6.5 8Q9.5 11 4 16L1.8 14Z",
          grad(0, 6, 7, 14, mint, "#71b83b"),
          bark,
          0.4,
        );
        badge(3.8, 15.5, 2.35, 0.82, -0.12);
        break;
      case 9:
      case 2:
        if (i === 9) {
          replace();
          paint(
            "M.5 2Q.9 -.1 6.8 .6L5.6 4.6Q8.6 6.3 11.5 16.8Q9 19.5 6.4 14.3Q4 7 .5 6Z",
            green,
            bark,
            0.5,
          );
          paint("M.8 4Q6 5 8.4 13L5 7Z", mint);
        }
        eye(i === 9 ? 4.2 : 3.2, 2.7, 0.92);
        break;
      case 0:
        replace();
        for (const p of [
          "M4.3 2Q-.9 13 6.6 19",
          "M4.4 4C.5 7 -1.2 17 4.4 16",
          "M4.2 4C10 6 8.9 15 6.7 15",
          "M4.4 1Q5 7 4.8 11T8 17",
        ]) {
          line(p, bark, 1.85);
          line(p, green, 1.15);
        }
        break;
      case 1:
      case 10:
        replace();
        paint(
          "M.4 .7Q2 0 3.6 3L3.1 14.4Q2.4 15 .8 14L1.2 7Z",
          green,
          bark,
          0.4,
        );
        line("M1 2L2.4 5L1.8 10", mint, 0.33);
        break;
      case 15:
        drawn = false;
        break;
      default: {
        // Tapered veins follow each individual root pose on the looping tail.
        const veins = {
          3: "M3 2C1.3 16 4 19 15 23Q22 26 22 39",
          4: "M8 1L5 11L1.5 18",
          5: "M1.5 1Q0 18 6 21L10 26",
          11: "M22 2Q19 16 9 19Q3.5 21 2.5 31",
          12: "M10 1Q-.5 22 5 35Q6 39 15 44",
          17: "M6 0Q.5 25 7 31T26 39",
          18: "M6 0Q.4 20 8 29T27 39",
          131: "M8 0Q4 17 11 20T16 29Q16 31 4 32",
          132: "M10 1C11 8 0 16 13 18S22 25 17 27",
          133: "M6 0C6 8 -.5 12 3 17S11 6 16 11Q19 16 10 21",
          134: "M8 1C0 23 5 15 9 8S19 9 9 18Q2 25 2 31",
          135: "M2 0Q.6 19 11 15T16 22L9 27",
          136: "M2 1Q1 12 12 12T18 19L12 26",
          137: "M2 1C9 17 23 9 21 23L18 29",
          138: "M2 1C0 26 7 15 12 10S16 13 11 19L5 26",
        };
        if (veins[i]) {
          line(veins[i], shadow, 2.9);
          line(veins[i], green, 2.15);
          line(veins[i], grad(0, 0, 0, h, mint, "#9ffa48", "#aade2500"), 0.75);
        } else {
          paint("M0 0H10L4 6L1 12Z", green);
        }
      }
    }
  } else if (i < 44) {
    const rock = grad(7, 0, w * 0.8, h, "#ed5124", "#ae2018", "#651026"),
      crack = "#ffae30",
      shade = "#661024",
      lava = grad(0, 0, w, h, "#fffde1", "#fff386", "#ff9f20");
    switch (i) {
      case 27:
      case 43:
        replace();
        paint(
          "M21.6 .4C23 10 42 5 39 20C35 13 32 15 34 21Q29 28 38 24C38 31 46 31 44 43Q39 36 45 52L47 46C54 67 38 65 43 79Q50 87 35 97C18 111 7 93 1.6 77Q10 85 8.7 72Q5.1 65 .6 74Q.3 65 4 55C6 65 13 57 11.1 46Q7 45 5.4 52Q3 37 13 28Q9 36 19 33C14 22 23 25 19 20C31 15 18 15 21.6 .4Z",
          grad(0, 0, 0, 102, "#ff5420", "#ff9a0e", "#ffec42", "#ff9c1a"),
        );
        paint(
          "M25 7Q38 11 37 16Q29 12 29 19C32 26 27 22 37 30Q44 37 38 36Q38 44 43 55L47 53C45 65 37 68 41 82Q42 95 24 98Q9 98 6 82L12 86Q5 75 7 63C18 61 16 41 8 46L11 35C16 45 25 35 19 28C30 24 24 19 27 16Z",
          grad(0, 9, 0, 61, "#fff263", "#fff039", "#fffcc1"),
        );
        paint(
          "M22 94C12 90 8 69 16 60L14 69Q23 61 19 46L23 50Q30 41 26 32Q36 40 31 60Q37 55 35 51C46 69 26 76 35 88Z",
          "#fffde3",
        );
        paint("M5 43Q5 33 12 28Q9 36 5 43M18 23Q18 18 23 19Z", sun);
        break;
      case 29:
        replace();
        paint(
          "M.5 26L13 12L31 14L35.6 35L32 40L29 36L30 42Q17 51 .5 26Z",
          rock,
          shade,
          0.8,
        );
        paint("M6 20L14 12L32 18Q34 33 25 35Q18 37 6 20Z", lava);
        paint("M10 20L18 26L24 32Q29 33 31 26L28 35L19 34Z", crack);
        paint(
          "M13 14Q11 6 18 .6Q23 9 28 7L29 .5Q35 5 32 17L30 22L27 25L26 23L23 23L22 26L19 21L15 19Z",
          rock,
          "#ff8b1e",
          0.74,
        );
        paint(
          "M13.4 8L18 1L20 6L16 11L16 17L13.5 14ZM31 4L33 8L31.8 10L30 8Z",
          "#ff7731",
        );
        paint(
          "M16 9L23.8 14L24 18L18 16L16.9 13ZM27 14L32.6 9L32 14L28 18L26.5 17Z",
          shade,
        );
        paint(
          "M17 10L22.8 13.8L22.7 16.7Q17.3 17.2 17 10ZM27.3 14L32.2 10Q32 15.5 27.6 16.8Z",
          white,
          "#ffe236",
          0.92,
        );
        paint(
          "M21 18.3L25 19L28 17.4L26.4 21.9H23ZM21 26Q25 24 29 25.8L27 30L24 30L21 28Z",
          rock,
        );
        line("M21.4 26.7L25 26.3L28.8 26.8", shade, 1.14);
        break;
      case 26:
        replace();
        paint(
          "M.4 26Q1 17 15 5L37 .5L52 12Q65 25 51 46L48 65Q43 73 31 65H28Q20 76 16 65L14 48Z",
          lava,
          "#f98c19",
          1,
        );
        paint(
          "M.5 27L9 27L11 30L3.6 34ZM4 35L13 29L22 19L31 24L47 23L53 31L50 44L35 46L29 41L22 41L13 46ZM49 21L53 13Q63 28 52 43L54 30ZM14 48L23 43L28 43L34 49L28 65Q17 77 16 63ZM35.7 49L51 46L48 65Q44 73 32 64Z",
          rock,
        );
        paint(
          "M5 35L13 29L22 19L29 24L21 23L12 36ZM23 44L27 44L33 49L31 53L26 46L18 48Z",
          "#ff6134",
        );
        line(
          "M19 40L18 35L21 31L20 26M18 35L14 34M30 25L36 29L36 36M38 61L43 57L42 53",
          sun,
          1.2,
        );
        badge(44, 35, 8.9, 0.91, 0.08);
        break;
      case 28:
      case 39:
      case 40:
      case 41:
      case 42:
        drawn = false;
        break;
      default: {
        const cracks = {
          19: "M2 11L11 11L15 17L12 25L17 32M11 11L15 7",
          20: "M1 4L5 7L5 12L0 14M5 12L9 13L12 16M2 22L6 18L9 18",
          21: "M0 7L8 8L14 14L21 13L25 17M14 14L13 20",
          22: "M3 14L14 21L22 20L29 27L38 31M27 18L32 23L40 28",
          23: "M0 25L12 27L18 34L13 39L2 36M12 27L13 17L9 12L11 7M13 17L20 13",
          24: "M1 12L6 9L18 8L25 4M5 32L12 37L17 45L25 43L32 39M17 45L14 53L9 60M12 37L18 32L16 24",
          25: "M2 26L9 24L17 30L25 25L25 16L31 13M25 25L32 30L36 29",
          30: "M1 35L9 35L17 45L24 44L29 39M9 35L12 26L9 18L14 10M12 26L20 23L22 18M17 45L13 52L15 60L11 66",
          31: "M0 15L8 12L16 16L24 12M8 12L10 7",
          32: "M1 21L7 22L11 30L9 38M7 22L13 17L12 11M13 17L20 19",
          34: "M8 4L10 21L5 31M10 21L21 25L27 25M10 17L16 13L15 6",
          36: "M6 11L9 14L8 33L0 41M8 33L16 39L25 40M9 24L17 20L23 23M17 20L15 10",
        };
        if (cracks[i]) {
          line(cracks[i], crack, i === 20 ? 1.6 : 2.4);
          line(cracks[i], sun, i === 20 ? 0.82 : 1.25);
          if (i !== 22)
            paint(
              "M0 0L" +
                w * 0.6 +
                " 0L" +
                w * 0.38 +
                " " +
                h * 0.28 +
                "L0 " +
                h * 0.6 +
                "Z",
              "#ff69363d",
            );
        } else if (i === 33 || i === 35) {
          paint(
            "M3 20L12 17L17 21L12 29L2 28M19 12L25 5L32 10L28 18L21 17M17 33L27 27L31 32L24 39Z",
            rock,
            crack,
            1.1,
          );
          line("M4 13L14 9M34 17L33 23L37 29M11 38L14 33", crack, 1.4);
        } else line("M1 19Q15 23 40 16", "#fffbe78c", 1.25);
      }
    }
  } else if (i < 57) {
    const armor = grad(12, 3, w * 0.68, h, "#fff088", "#ffbd10", "#ea7a0c");
    const steel = grad(0, 0, w, h, "#8189a6", "#383d58", "#17172f"),
      shadow = "#9ba8c7a1";
    switch (i) {
      case 50:
        replace();
        paint(
          "M1 60Q-2 32 62 8L95 6Q123 -9 137 21Q150 53 131 53Q128 60 117 59L108 68H99L77 59Q65 62 62 52Q36 67 1 60Z",
          ink,
          ink,
          1,
        );
        paint("M98 6Q128 -8 139 26L142 43Q134 41 124 26Q110 6 98 6Z", armor);
        paint("M103 4Q125 -2 134 20Q123 8 109 8Z", "#fff495");
        paint(
          "M10 44Q22 32 66 10Q79 18 90 13L104 10Q100 14 99 19Q80 13 60 30Q36 41 10 44ZM5 60L20 45L24 45L21 59Z",
          steel,
        );
        paint(
          "M13 41L64 10L66 13ZM77 32Q107 31 98 68L79 60Q86 51 74 42ZM111 37L119 31L123 37Q116 41 116 59L108 67Q115 53 111 37Z",
          grad(70, 32, 92, 67, white, white, "#c2cfea"),
        );
        paint(
          "M67 43Q80 47 79 57Q65 57 67 43M130 43Q128 55 119 56Q120 45 130 43",
          armor,
          "#05050c",
          1.8,
        );
        paint(
          "M69 46Q77 49 77 54Q69 52 69 46M128 46L123 53L122 50Z",
          "#fff99e",
        );
        badge(106, 21, 8.5, 1, 0.43);
        break;
      case 48:
        paint(
          "M-2 48Q28 52 43 85L39 65Q74 110 115 97L124 140L49 156L-2 113Z",
          shadow,
        );
        paint("M60 61Q90 57 121 63L115 73Q93 73 66 69Z", "#7581aa69");
        paint(
          "M69 72Q75 57 94 58L118 60Q127 55 127 71L121 66Q99 71 89 65Q79 64 69 72M99 70L107 72Q90 106 94 132L90 150L80 150Q84 96 99 70",
          ink,
        );
        line("M33 88Q54 124 75 130M63 119L74 123", "#e3ebfc", 3);
        break;
      case 51:
        paint("M27 2Q67 4 74 14Q45 10 27 42L13 65Z", steel);
        paint("M16 116Q36 147 63 126L66 150L28 153Z", shadow);
        oval(25, 97, 25, 33, ink);
        oval(24, 96, 23.7, 30, armor);
        paint("M4 90Q5 63 25 68Q10 72 4 90M10 92L16 78L22 76Z", "#fff1a3");
        paint("M2 98Q15 126 44 113Q25 147 2 98", "#943f196e");
        paint(
          "M32 139Q42 145 51 157Q36 154 32 139M38 141Q61 142 65 153Q43 157 38 141M53 135Q62 133 73 145Q56 151 53 135M69 105Q76 98 79 124Q71 121 69 105",
          steel,
          ink,
          1.3,
        );
        break;
      case 44:
      case 45:
      case 47:
      case 49:
        paint(
          "M0 0Q" +
            w * 0.1 +
            " " +
            h * 0.78 +
            " " +
            w +
            " " +
            h * 0.81 +
            "V" +
            h +
            "H0Z",
          shadow,
        );
        if (i === 44) paint("M55 40Q75 40 86 58Q75 59 55 40Z", armor);
        if (i === 45)
          paint(
            "M8 20Q14 13 17 27M19 22Q27 15 30 29M30 23Q37 17 41 30",
            steel,
            ink,
            1,
          );
        break;
      case 52:
      case 46:
        if (i === 46) c.scale(0.44, 0.81);
        paint("M1 47Q-1 -1 56 0Q79 18 59 37Q39 56 1 47Z", armor, ink, 1.3);
        paint("M8 32Q14 4 49 4Q25 7 8 32ZM15 30L22 18L30 14Z", "#fff5a7");
        paint("M3 33Q32 51 62 31Q46 54 2 46Z", "#8e431c80");
        break;
      case 53:
      case 54:
      case 55:
        c.globalCompositeOperation = "source-atop";
        paint("M0 0Q0 25 23 33Q53 47 78 23V80H0Z", "#9a310951");
        paint("M5 27Q9 8 26 5Q14 11 5 27Z", "#fff5a7");
        break;
      case 56:
        replace();
        paint("M1 15Q8 1 18 3Q28 7 36 2Q24 14 26 21L10 20Z", "#321129", ink, 2);
        paint("M6 17Q9 10 19 17L20 19Z", "#ff6063");
        paint(
          "M6 10L9 7L11 14L12 6L15 5L16 10L18 5L21 6L20 10L24 6L28 6L24 13L22 9L19 11L16 10L13 11L11 14L9 12ZM9 19L12 15L13 19L17 16L19 19L23 14L24 20Z",
          white,
        );
        break;
    }
  } else if (i <= 82) {
    const dark = "#391321",
      fur = grad(8, 0, w * 0.6, h, "#ffbe39", "#fd8a13", "#db4717"),
      glint = "#ffd567",
      shade = "#bd371d",
      claw = grad(8, 14, 10, 25, "#778095", "#303041", ink);
    switch (i) {
      case 69:
      case 77:
        replace();
        if (i === 77) c.translate(-10, -1);
        paint(
          "M5 11Q9 4 21 4L13 2Q22 -2 42 5Q60 10 64 25L65 29L61 38L59 41L57 38L52 40L54 37L35 31L30 34L23 33L14 27L8 27L4 23Z",
          fur,
          dark,
          1.05,
        );
        paint("M3 22L9 8L23 3L18 18L10 27Q4 27 3 22", fur);
        paint("M.5 12Q5 6 17 5L10 9L11 8L6 10Z", fur, dark, 1.13);
        paint(
          "M9 16Q14 25 27 27L25 23L34 28L32 23Q40 28 53 21L48 17L55 18Q46 13 38 11Q57 13 62 26L51 31L41 31L34 30L28 33L22 31L14 25L19 25Z",
          shade,
        );
        paint(
          "M15 6Q34 -2 55 14L45 11L50 15L37 10L26 9L31 7L17 9L21 6Z",
          glint,
        );
        paint(
          "M42 30Q47 22 55 25L64 25L65 30L56 29L49 34L44 33ZM60 33L63 33L60 38L57 41L58 38L51 39L54 37L60 37Z",
          ink,
        );
        paint(
          "M48 29Q48 25 51 21Q51 26 54 28ZM53 26L56 25L56 28L54 28ZM59 28L62 24L62 28L65 28L63 22L62 24L61 26L60 25Z",
          white,
          ink,
          0.78,
        );
        paint("M51 31Q58 29 63 30L60 32L55 32Z", glint);
        for (let k = 0; k < 3; k++) {
          c.save();
          c.translate(k * 3, -k * 0.55);
          paint(
            "M24 17Q29 20 28 24Q29 29 33 31Q26 29 26 24Q26 21 24 17Z",
            dark,
          );
          line("M24 19Q26 21 25.3 24L27 28", glint, 0.54);
          c.restore();
        }
        line("M15 26Q20 31 30 32M37 8L42 9", dark, 0.8);
        break;
      case 73:
        badge(9.5, 7.8, 7.8, 1, 0.54);
        break;
      case 60:
      case 72:
        replace();
        paint(
          "M2 4Q6 -2 9 1Q15 7 16 14L25 16L29 22L20 21L16 19L15 24L12 23L10 20L8 20L6 24L1 23L2 17L3 13Z",
          fur,
          dark,
          0.9,
        );
        paint(
          "M2 6L6 15L9 9L9 15L16 16L19 20L15 19L12 22L10 18L6 20L3 18Z",
          shade,
        );
        paint(
          "M1 25Q2 16 5 19L4 25ZM13 18Q18 18 18 25L14 24ZM23 18Q28 15 30 24L26 23Z",
          claw,
          ink,
          1,
        );
        line("M4 5L7 10M18 15L22 16", glint, 1.1);
        break;
      case 61:
      case 67:
        paint("M7 2Q13 1 13 8L10 6M12 1Q17 1 19 6L15 5", claw, ink, 0.8);
        break;
      case 63:
      case 71:
        paint("M0 6L12 19L9 19L23 25L21 21L38 39L0 39Z", "#a9331e8a");
        paint(
          "M3 4L11 11L7 9L9 14ZM13 10L21 18L14 15ZM9 17L17 23L11 21Z",
          dark,
        );
        paint("M7 4L15 5L20 10L13 7L14 10ZM17 14L23 17L26 22Z", glint);
        break;
      case 64:
      case 76:
      case 82:
        if (i === 76) c.scale(0.81, 0.92);
        paint(
          "M4 63Q21 38 31 34L28 31L38 33L37 28L50 27L66 15L65 41L21 42L17 69Z",
          "#b1362199",
        );
        paint(
          "M13 29Q19 13 31 10L24 16L25 18L17 22ZM25 11Q32 4 44 5L36 8L37 9Z",
          dark,
        );
        paint(
          "M22 22L32 13L30 17L42 11L38 16L52 12L40 19L35 19L32 22L29 20Z",
          glint,
        );
        break;
      case 81:
        drawn = false;
        break;
      default:
        paint(
          "M0 0Q" +
            w * 0.1 +
            " " +
            h * 0.71 +
            " " +
            w +
            " " +
            h * 0.64 +
            "V" +
            h +
            "H0Z",
          "#9a291975",
        );
        paint(
          "M2 6L" +
            w * 0.75 +
            " 2L" +
            w * 0.45 +
            " 6L" +
            w * 0.6 +
            " 6L" +
            w * 0.2 +
            " 9Z",
          "#ffdf7866",
        );
    }
  } else drawn = false;
  c.restore();
  return drawn;
};
