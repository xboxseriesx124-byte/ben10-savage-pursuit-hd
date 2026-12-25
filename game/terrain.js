/* Campaign scenery. The world coordinates below follow clsScreen, including
   its two-pixel gutters. Lands above another cell share one continuous edge. */
window.Terrain = (() => {
  const ink = "#12162a",
    dark = "#161c31";
  function geology(level, data) {
    const blocks = [],
      hazards = [],
      boss = level === 2 || level === 5;
    for (const [tag, cell] of Object.entries(data)) {
      const match = tag.match(/_(\d+)_(\d+)$/);
      if (!match) continue;
      const col = +match[1],
        row = +match[2];
      const dx = (col - 1) * 600 - (col > 1 ? 2 * col : 0),
        dy =
          (row - 1) * 400 -
          (row > 1 ? 2 * row : 0) -
          (tag === "mc_screen_level_01_24_3" ? 38 : 0);
      function add([x, y, w, h]) {
        x += dx;
        y += dy;
        blocks.push({ x, y, w, h, r: x + w, b: y + h });
      }
      for (const r of cell.terrain || []) add(r);
      // A halfway perch keeps the upper return route open to untransformed Ben.
      if (tag === "mc_screen_level_02_11_3") add([227, 106, 120, 20]);
      if (cell.collision_panus)
        hazards.push([
          dx + cell.collision_panus[0],
          dy + cell.collision_panus[1],
          ...cell.collision_panus.slice(2),
        ]);
      if (level === 1 && cell.mc_rock_01_15_3)
        add([109.25, 123.95, 62.2, 214.15]);
      if (level === 1 && cell.mc_rock_01_22_3) add([197, 141.75, 327, 54.15]);
      if (level === 4 && cell.barier)
        add(
          col === 10
            ? [137, 91.75, 54.15, 327]
            : [cell.barier[0] - 27, cell.barier[1] - 163, 54.15, 327],
        );
    }
    const tops = [];
    for (const a of blocks) {
      let runs = [[a.x, a.r]];
      for (const b of blocks) {
        if (
          a === b ||
          b.y >= a.y - 0.45 ||
          b.b < a.y - 4 ||
          b.r <= a.x ||
          b.x >= a.r
        )
          continue;
        runs = runs.flatMap(([x, r]) =>
          [
            [x, Math.min(r, b.x)],
            [Math.max(x, b.r), r],
          ].filter(([l, h]) => h - l > 4),
        );
      }
      for (const [x, r] of runs)
        if (r - x > 4) tops.push({ x, y: a.y, r, h: a.h });
    }
    tops.sort((a, b) => a.x - b.x);
    for (let i = 0; i < tops.length; i++) {
      const a = tops[i];
      for (let j = i + 1; j < tops.length; j++) {
        const b = tops[j];
        if (b.x > a.r + 5) break;
        if (Math.abs(b.y - a.y) < 1.3 && b.h > 24 === a.h > 24) {
          a.r = Math.max(b.r, a.r);
          tops.splice(j--, 1);
        }
      }
    }
    return { blocks, tops, hazards, boss, level };
  }
  function paint(c, geo, ox, oy, W, H) {
    const { blocks, tops, hazards, boss, level } = geo,
      jungle = level < 4,
      dusk = level === 3 || level === 6;
    const inView = (a) =>
      a.r >= ox - 42 &&
      a.x <= ox + W + 42 &&
      a.y <= oy + H + 70 &&
      a.b >= oy - 120;
    const nearby = blocks.filter(inView);
    const rect = (x, y, w, h, f) => {
      c.fillStyle = f;
      c.fillRect(x, y, w, h);
    };
    function poly(f, ...pts) {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
      c.fill();
    }
    function path(f, d, s = ink, n = 1.6) {
      const p = new Path2D(d);
      if (f) {
        c.fillStyle = f;
        c.fill(p);
      }
      if (s) {
        c.lineWidth = n;
        c.strokeStyle = s;
        c.stroke(p);
      }
    }
    function dot(x, y, r, f) {
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    function rand(k) {
      const n = Math.sin(k * 12.9898 + 11.34) * 43758.5453;
      return n - Math.floor(n);
    }
    function leaves(x, y, z, flip, bright) {
      c.save();
      c.translate(x, y);
      c.scale(z * flip, z);
      let mid = bright ? "#56a642" : jungle ? "#287354" : "#1d6b65",
        light = bright ? "#b6e546" : jungle ? "#67a838" : "#52b691";
      for (let k = 0; k < 5; k++) {
        c.save();
        c.rotate((k - 1.7) * 0.51);
        c.scale(0.8, 0.63 + rand(x + k) * 0.51);
        path(
          mid,
          "M0 0 Q-14 -17 1 -31 L4 -40 Q12 -31 10 -21 L6 -19 L10 -18 Q9 -4 0 0Z",
          "#112537",
          2,
        );
        poly(light, 1, -2, -3, -23, 4, -38, 2, -19, 5, -22);
        c.restore();
      }
      c.restore();
    }
    function vine(x, y, v, f) {
      c.save();
      c.translate(x, y);
      c.scale(f, 1);
      const d = "M0 0 L2 " + v * 0.4 + " L-3 " + v * 0.67 + " L0 " + v;
      path(null, d, ink, 3.2);
      path(null, d, "#408b50", 1.5);
      for (let l = 8; l < v - 3; l += 10) {
        const sign = l % 20 === 8 ? 1 : -1,
          u = sign * (5 + rand(x + l) * 5);
        poly("#183634", 0, l, u, l - 5, u * 0.83, l + 4, 1, l + 8);
        poly("#70b637", 0, l, u, l - 5, 0, l + 5);
      }
      c.restore();
    }
    function sigil(x, y, s, ch) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      poly("#12182b", -10, 0, 0, -10, 10, 0, 0, 11);
      poly("#e09738", -8, 0, 0, -8, 8, 0, 0, 8);
      poly("#153745", -6.3, 0, 0, -6.3, 6.3, 0, 0, 6.3);
      poly(ch, -4, -3, 4, -3, 1, 0, 4, 3, -4, 3, -1, 0);
      c.restore();
    }
    function van(x, y) {
      c.save();
      c.translate(x, y);
      c.scale(0.94, 0.94);
      const cream = "#ffeab0",
        base = "#bb7548",
        metal = "#7c92a4",
        window = "#243347";
      path(
        cream,
        "M-38 -12V-89L-32 -96H112L123 -90L143 -59L156 -52L158 -15L147 -8H-35Z",
        ink,
        3.5,
      );
      poly("#e6b982", -28, -52, 132, -56, 154, -47, 156, -12, -27, -12);
      poly("#f6e8c6", -26, -31, 121, -33, 155, -43, 155, -19, -26, -18);
      poly("#a54a25", 105, -49, 133, -58, 155, -50, 155, -25, 104, -15);
      path(
        base,
        "M-25 -83H118L122 -76H-25Z M-22 -48H138L147 -44L128 -36H-22Z",
        ink,
        1.5,
      );
      path(
        window,
        "M-12 -72H34V-53H-12Z M43 -72H81V-53H43Z M91 -73H112L119 -54H91Z M118 -74H127L140 -55H125Z",
        ink,
        2.8,
      );
      for (const x of [-7, 47, 94])
        poly(metal, x, -70, x + 12, -70, x + 2, -56, x, -56);
      rect(12, -71, 2, 18, ink);
      rect(61, -71, 2, 18, ink);
      path(null, "M38 -79V-19H84V-79M88 -79V-27H106", ink, 1.7);
      rect(44, -45, 7, 3, ink);
      rect(95, -48, 8, 2, ink);
      rect(-24, -29, 129, 4, base);
      path(
        "#4d5261",
        "M121 -32L159 -43V-25L122 -17Z M110 -16L162 -25V-15L112 -6H-20V-13Z",
        ink,
        2,
      );
      for (let j = 0; j < 3; j++)
        poly(
          ink,
          133,
          -31 + j * 4,
          151,
          -36 + j * 4,
          151,
          -34 + j * 4,
          133,
          -29 + j * 4,
        );
      path(
        "#fffadf",
        "M121 -34L129 -36V-26L121 -24Z M152 -42L158 -44V-34L152 -33Z",
      );
      for (const u of [18, 97]) {
        c.save();
        c.translate(u, -12);
        c.scale(0.82, 1);
        for (const [r, col] of [
          [17, ink],
          [12, "#393e4f"],
          [10, ink],
          [7, metal],
          [4, ink],
        ])
          dot(0, 0, r, col);
        c.restore();
      }
      // Air intake, bronzed trim, side mirrors and the reflected treeline.
      path(metal, "M31 -96L35 -102H64L68 -96Z M80 -96V-99H98V-96Z", ink, 2);
      path("#e4e6c7", "M18 -96V-102L23 -106H43L46 -97ZM66 -96L68 -100H94L99 -96Z", ink, 1.8);
      for(let i=0;i<5;i++)rect(23+i*4,-103,1.8,5,ink);
      path("#6e8891", "M10 -57L23 -70H29L17 -57ZM66 -57L75 -70H80L72 -57ZM102 -57L109 -70H112L106 -57ZM124 -72L127 -71L136 -58H134Z", null);
      path("#295768", "M4 -55L8 -60L15 -59L18 -62L25 -58L31 -60V-55ZM46 -55L53 -59L57 -58L59 -61L65 -59L68 -60L74 -57L79 -59V-55Z", null);
      path("#4f6571", "M110 -45L122 -48L125 -63L132 -65L136 -55L129 -51L125 -52L123 -45L111 -43Z",ink,1.55);
      path("#eff8d7","M126 -62L130 -63L134 -56L129 -56Z",null);
      path("#fffae2","M-16 -93H108L115 -90H-13ZM-19 -34H78L48 -32H-14Z",null);
      path("#bc5335","M1 -91H7V-87H1ZM107 -91H115L119 -87H109Z",ink,1.4);
      for(let i=0;i<4;i++)rect(45,-26+2.3*i,23,1,ink);
      for(const u of [18,97]){
        path(null,"M"+(u-19)+" -14q2 -20 19 -20t19 16",ink,2.2);
        for(let i=0;i<6;i++)dot(u+4.5*Math.cos(i*1.047),-12+5.4*Math.sin(i*1.047),.94,"#fff0bf");
      }
      if(dusk){
        poly("#ffcb824b",158,-44,304,-56,272,2,159,-32);
        poly("#fff9c26e",158,-43,241,-44,158,-36);
      }
      c.restore();
    }
    // The two gateways share the same opening but bear different carvings.
    // On the flooded route the left pier reaches down to the lower terrace.
    function gateway(){
      const deep = jungle ? "#193337" : "#1a2941",
        stone = jungle ? "#39575a" : "#3a5163",
        lit = jungle ? "#818b62" : "#719097",
        accent = jungle ? "#d7ff66" : "#7efbec",
        gold = dusk ? "#dc763d" : "#dc963d";
      for(const side of [-1,1]){
        c.save();
        c.scale(side,1);
        const base = !jungle && side<0 ? 159 : 1;
        path(deep,"M35 "+base+"L43 -128L55 -176L83 -171L92 -79L101 "+base+"Z",ink,3.5);
        poly(stone,41,base,49,-137,74,-151,79,base);
        poly(lit,42,base,50,-143,60,-148,50,base);
        poly("#14283b97",41,-148,93,-148,93,-98,81,-111,71,-103,64,-117,42,-111);
        for(let j=-129;j<base-10;j+=50){
          c.save();c.translate(0,j);
          path(deep,"M32 2L38 -7H93L99 1V13L31 16Z",ink,2);
          path(gold,"M32 4L96 2V9L32 12Z",ink,1.2);
          poly("#ffd576",35,4,94,3,91,5,38,6);
          path(stone,"M54 14L54 29L65 40L72 31L72 14Z",deep,1.45);
          path(null,jungle?"M59 18L65 24L70 18M60 26L65 31L70 25":"M64 16V23L59 27L64 32L69 27L64 23",accent,1.8);
          c.restore();
        }
        path(stone,"M20 -158L35 -180L66 -189L91 -213L111 -218L98 -190L116 -197L102 -166L82 -142L49 -138Z",ink,3);
        path(lit,"M28 -161L64 -181L90 -206L106 -212L90 -189L73 -172L101 -186L93 -174L72 -160L53 -158Z",null);
        path(deep,"M57 -154L84 -162L100 -178L87 -156L79 -148L58 -144Z",null);
        path(gold,"M16 -157L51 -157L82 -171L68 -149L24 -143Z",ink,2.1);
        poly("#ffda83",26,-156,52,-156,76,-167,65,-158,50,-153);
        lineCrack(side);
        if(jungle){
          vine(98,-175,side===1?80:62,1);
          vine(85,-152,38,-1);
          leaves(77,-189,.55,1,false);
          leaves(49,base-1,.6,-1,false);
        }else{
          path("#339290","M80 -193L83 -222L93 -234L99 -219L93 -198Z",ink,1.8);
          poly(accent,84,-204,86,-221,93,-232,90,-214);
          leaves(88,base-2,.66,1,false);
        }
        c.restore();
      }
      path(deep,"M-92 -155L-47 -204L0 -225L47 -204L92 -155L67 -143L-66 -143Z",ink,3.6);
      path(lit,"M-83 -156L-42 -201L0 -221L34 -204L-2 -214L-41 -194Z",null);
      path(stone,"M-46 -191L2 -210L46 -190L62 -159L38 -154H-56Z",null);
      path(gold,"M-71 -158H71L66 -150H-67Z",ink,1.85);
      for(let i=-2;i<=2;i++)poly(deep,i*19-4,-157,i*19+4,-157,i*19,-152);
      sigil(0,-182,4,accent);
      path(null,"M-19 -194L0 -213L20 -192M-29 -176L-17 -163M17 -164L28 -176",lit,2.1);
      function lineCrack(side){
        path(null,side===1?"M84 -52L74 -48L71 -34M40 -88L47 -84L44 -71":"M86 -104L78 -96L84 -92L72 -80M43 -49L54 -42L48 -33",deep,2);
      }
    }
    function bloom(x,y,s){
      c.save();
      c.translate(x,y);c.scale(s,s);
      const corolla = jungle ? (dusk ? "#f24569" : "#ff7937") : "#3fcfbc";
      path("#236145","M0 0Q-8 -10 -14 -9L-10 -2L-2 1L-5 -16L3 -10L15 -13L9 -3Z",ink,1.25);
      path(corolla,"M0 -5L-10 -15L-5 -14L-9 -24L-2 -20L-1 -31L5 -22L4 -16L11 -20L7 -11Z",ink,1.3);
      poly("#ffe988",-3,-13,0,-23,2,-11,7,-16,0,-6);
      c.restore();
    }
    function root(x,y,s){
      c.save();
      c.translate(x,y);c.scale(s,1);
      path("#423339","M-13 0L-7 23L12 41L17 59L8 83L24 62L29 36L57 53L33 29L7 18L5 0Z",ink,1.5);
      path("#865237","M-10 2L-5 20L14 39L18 57L21 40L27 34L47 45L31 30L8 21Z",null);
      path("#b77238","M-6 9L-3 18L17 32L22 32L8 23Z",null);
      path(null,"M11 39L-5 47L-9 63L-28 69M20 68L27 77L22 92",ink,2);
      c.restore();
    }
    c.save();
    c.translate(-ox, -oy);
    c.lineJoin = "round";
    if (!boss && ox < 160 && oy + H > 964)
      van(-14, (jungle ? 1124.95 : 1123) - 3);
    if (!boss && ox + W > 13950) {
      c.save();
      c.translate(14232, jungle ? 930 : 961);
      gateway();
      c.restore();
    }
    const silhouette = new Path2D();
    for (const a of nearby) silhouette.rect(a.x, a.y, a.w + 0.12, a.h + 0.2);
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = 4.5;
    c.stroke(silhouette);
    c.clip(silhouette);
    rect(ox, oy, W, H, ink);
    // A single grid in world space keeps the faceted seams still when the
    // camera crosses a screen border. Each stone receives its own cut and shade.
    const palette = jungle
      ? dusk ? ["#32283c","#543842","#814538","#ad6342","#db8757"] : ["#243035", "#41413a", "#63523f", "#876846", "#aa8752"]
      : dusk ? ["#17223e","#273053","#43446b","#726183","#ac92a9"] : ["#122639", "#20384b", "#32536a", "#4c7783", "#83b6b4"];
    const tw = jungle ? 62 : 72,
      th = jungle ? 46 : 39;
    for (let j = Math.floor(oy / th) - 1; j <= (oy + H) / th + 1; j++) {
      for (let i = Math.floor(ox / tw) - 1; i <= (ox + W) / tw + 1; i++) {
        const a = rand(i * 51 + j),
          b = rand(j * 193 - i),
          u = i * tw + (j & 1) * tw * 0.47,
          v = j * th;
        c.save();
        c.translate(u, v);
        c.scale(tw / 64, th / 44);
        if (a < .39) {
          c.translate(64,0);
          c.scale(-1,1);
        }
        if (jungle) {
          poly(
            palette[a > 0.65 ? 1 : 0],
            0,
            6,
            9,
            0,
            58,
            1,
            64,
            10,
            60,
            31,
            48,
            44,
            7,
            44,
            -3,
            32,
          );
          poly(palette[1], 6, 8, 12, 2, 55, 3, 60, 9, 42, 36, 10, 27);
          poly(
            palette[2],
            4,
            10,
            13,
            2,
            50,
            2,
            35 + a * 11,
            13 + 7 * b,
            13,
            16 + 14 * b,
          );
          poly(palette[3], 4, 10, 13, 2, 50, 2, 22, 6, 12, 17);
          poly(palette[0], 57, 11, 56, 29, 37, 41, 44, 27);
          if (a > 0.61) poly(ink, 21, 2, 28, 11, 24, 15, 30, 26, 21, 14, 25, 10);
          if (b > .63) {
            poly(dusk?"#736342":"#496643",0,6,9,0,52,1,43,7,31,6,24,12,20,9,10,16,8,9);
            poly(dusk?"#947443":"#698245",4,5,10,0,41,2,23,4,17,8,12,5);
          }
          if (a < .21) poly(palette[2],14,30,27,24,50,20,44,25,22,30,17,33);
          if (b < .22) poly(palette[0],3,14,9,17,7,27,16,37,34,40,6,42,0,30);
          if (a > .88) poly(palette[4],7,9,14,2,24,3,17,5,13,9);
        } else {
          poly(
            palette[1],
            2,
            4,
            6,
            1,
            58,
            1,
            63,
            5,
            62,
            40,
            56,
            43,
            6,
            43,
            1,
            38,
          );
          poly(palette[2], 3, 6, 8, 3, 58, 3, 60, 11, 47, 33, 9, 36);
          poly(palette[3], 4, 7, 9, 2, 57, 2, 39, 5, 7, 12);
          poly(palette[0], 61, 25, 61, 39, 50, 41, 19, 41, 47, 37);
          if (b < .18) {
            path(null, "M6 25L12 31H25L30 26V10M55 11L44 21V28L35 35", palette[1], 2.3);
            path(null,"M7 24L12 29H24L28 25V10M55 9L42 20V28L34 34", dusk ? "#368b97" : palette[3],1.45);
          }
          if (a > 0.89) sigil(32, 21, 1.5, dusk ? "#56cac3" : "#3a938a");
          else if (a > 0.43 && b>=.18)
            poly(ink, 47, 1, 37, 14, 41, 17, 25, 31, 37, 17, 34, 14);
        }
        if (b > 0.46) poly(palette[0], 11, 19, 16, 17, 22, 21, 17, 23);
        c.restore();
      }
    }
    for (const s of tops) {
      const { x, y, r, h } = s;
      if (r < ox - 40 || x > ox + W + 40 || y > oy + H + 40 || y < oy - 280)
        continue;
      if(jungle && h>90 && !boss){
        const u0=Math.max(x+21,ox-64);
        for(let u=x+35+Math.max(0,Math.floor((u0-x)/164))*164;u<r-18&&u<ox+W+74;u+=164){
          if(rand(u+y)>.36)root(u,y+10,rand(u)>.5?1:-1);
        }
      }
      let grad = c.createLinearGradient(0, y, 0, y + 130);
      grad.addColorStop(0, "#0b0b23b0");
      grad.addColorStop(0.62, "#07142942");
      grad.addColorStop(1, "#05122480");
      rect(x, y, r - x, Math.min(h > 58 ? 280 : h, 280), grad);
    }
    c.restore();
    for (const s of tops) {
      const { x, y, r, h } = s,
        w = r - x;
      if (r < ox - 40 || x > ox + W + 40 || y > oy + H + 50 || y < oy - 100)
        continue;
      const thin = h <= 25,
        dy = thin ? 15 : 27;
      const n = Math.max(1, Math.round(w / (jungle ? 43 : 50))),
        step = w / n;
      c.save();
      c.translate(x, y);
      for (
        let j = Math.max(0, Math.floor((ox - x - 100) / step));
        j < n && j * step + x < ox + W + 100;
        j++
      ) {
        const u = step * j,
          a = rand(x + u),
          b = rand(u + y + 6),
          v = dy * (0.72 + b * 0.48);
        c.save();
        c.translate(u, 0);
        c.scale(step / 48, 1);
        if (!thin && a > 0.74 && w > 65 && !boss)
          leaves(6, -2, 0.34 + b * 0.23, j % 2 ? 1 : -1, false);
        if(!thin && !boss && a>.82 && w>65) bloom(12,-1,.54+b*.24);
        if (jungle) {
          poly(
            ink,
            -1,
            0,
            49,
            0,
            49,
            12,
            42,
            v,
            29,
            v + 3,
            13,
            v - 1,
            5,
            v + 3,
            0,
            v * 0.6,
          );
          poly(
            "#805032",
            0,
            4,
            47,
            4,
            44,
            17,
            31,
            v - 2,
            15,
            v - 7,
            8,
            v - 2,
            3,
            13,
          );
          poly("#b67736", 2, 5, 42, 6, 36, 13, 17, 15, 12, v - 5);
          poly(
            ink,
            0,
            0,
            48,
            0,
            48,
            7,
            42,
            9,
            37,
            15,
            27,
            10,
            19,
            11,
            10,
            16,
            0,
            11,
          );
          poly(
            dusk ? "#57662c" : "#3e7f2e",
            0,
            1,
            48,
            1,
            48,
            6,
            41,
            7,
            37,
            12,
            27,
            8,
            18,
            9,
            11,
            13,
            0,
            8,
          );
          poly(
            dusk ? "#c3a932" : "#98c838",
            0,
            0,
            48,
            0,
            48,
            4,
            43,
            3,
            36,
            8,
            37,
            4,
            14,
            6,
            7,
            9,
            0,
            5,
          );
          poly(dusk?"#ffdd75":"#eaff75", 0, 0, 48, 0, 48, 2, 17, 2, 12, 4, 3, 3, 0, 2);
          if (!thin && a>.24 && a<.75) {
            poly("#294b31",12,12,24,10,32,9,28,14,23,12,17,16);
            poly("#8ab732",14,10,21,8,28,9,23,10,18,13);
          }
          if (a > 0.56 && !thin) vine(22, 8, 22 + 42 * b, 1);
          if (a < 0.3 && !thin) leaves(8, 9, 0.36, 1, true);
        } else {
          poly(ink, -1, 0, 49, 0, 49, dy * 0.66, 40, dy, 7, dy, 0, dy * 0.65);
          poly(
            "#345568",
            1,
            2,
            46,
            2,
            46,
            dy * 0.61,
            39,
            dy - 3,
            9,
            dy - 3,
            2,
            dy * 0.62,
          );
          poly(
            "#609394",
            2,
            3,
            45,
            3,
            41,
            dy * 0.43,
            15,
            dy * 0.62,
            3,
            dy * 0.49,
          );
          poly("#142c42", 0, 6, 48, 6, 48, 10, 25, 9, 9, 12, 0, 10);
          rect(0, 7, 48, 1.6, "#58f9db");
          poly("#cf8531", 0, 0, 48, 0, 48, 4, 35, 5, 28, 4, 15, 6, 0, 4);
          rect(0, 0, 48, 2.1, "#ffed90");
          if (!thin && j % 3 === 1) sigil(22, 14, 1.04, "#70ffe3");
          else if(!thin) {
            poly("#223a53",5,14,15,18,40,13,34,20,12,21);
            poly(dusk?"#4cb6bf":"#78aaa9",8,14,17,17,27,14,25,17,16,19);
          }
          if (!thin && a < 0.28) vine(44, 9, 19 + 36 * b, -1);
        }
        c.restore();
      }
      rect(0, -1.5, w, 1.5, ink);
      c.restore();
    }
    for (const [x, y, w, h] of hazards)
      for (let u = x; u < x + w - 6; u += 12) {
        poly(ink, u - 1, y + h, u + 5, y - 1, u + 13, y + h);
        poly("#f14356", u + 1, y + h - 1, u + 5, y + 2, u + 10, y + h - 1);
        poly("#ffdfa7", u + 2, y + h - 4, u + 5, y + 2, u + 6, y + 10);
      }
    c.restore();
  }
  return { geology, paint };
})();
