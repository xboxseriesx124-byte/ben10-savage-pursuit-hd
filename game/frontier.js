/* Operação Mutante. Coordinates are in the 768 x 432 action space. Physics
   steps at a fixed frequency even when the desktop display runs faster. */
(() => {
  "use strict";
  const el = document.querySelector("#frontier"),
    c = el.getContext("2d", { alpha: false });
  const W = 768,
    H = 432,
    ink = "#06191d",
    lime = "#baff14",
    ice = "#eafffc",
    red = "#ff6549",
    tau = 2 * Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    abs = Math.abs,
    sgn = (v) => (v < 0 ? -1 : 1);
  const terrain = [
    {
      name: "Costa de âmbar",
      tag: "COSTA",
      boss: "crusher",
      title: "Carapaça",
      color: "#ffb842",
      floor: ["#ffdc75", "#be6140", "#672f34", "#3c2830"],
      accent: "#ffe48c",
      blocks: [
        [0, 358, 565],
        [650, 321, 295],
        [1030, 363, 545],
        [1665, 328, 340],
        [2100, 351, 505],
        [2710, 314, 277],
        [3090, 358, 445],
        [3615, 358, 1120],
      ],
      ledges: [
        [323, 260, 145],
        [775, 226, 135],
        [1175, 277, 178],
        [1390, 192, 114],
        [1802, 226, 173],
        [2250, 250, 169],
        [2470, 172, 145],
        [3140, 254, 145],
        [3340, 194, 154],
      ],
      foes: [
        ["beetle", 387, 0],
        ["pod", 848, 1],
        ["wasp", 1135, 184],
        ["beetle", 1430, 2],
        ["beetle", 1890, 3],
        ["pod", 2450, 4],
        ["wasp", 2610, 195],
        ["beetle", 2890, 5],
        ["guard", 3335, 6],
        ["wasp", 3630, 170],
      ],
      dna: [
        [842, 189],
        [1450, 154],
        [2540, 135],
      ],
      heals: [
        [1240, 246],
        [1910, 197],
        [3410, 164],
      ],
      arena: 3967,
    },
    {
      name: "Bosque de esporos",
      tag: "BOSQUE",
      boss: "queen",
      title: "Rainha da névoa",
      color: "#e49bff",
      floor: ["#abffdc", "#387393", "#392857", "#211a39"],
      accent: "#79ffe8",
      blocks: [
        [0, 358, 425],
        [520, 302, 322],
        [930, 345, 310],
        [1350, 296, 400],
        [1860, 342, 395],
        [2360, 295, 242],
        [2700, 248, 283],
        [3093, 308, 510],
        [3720, 350, 350],
        [4170, 358, 1150],
      ],
      ledges: [
        [232, 258, 127],
        [631, 193, 161],
        [1120, 238, 146],
        [1460, 190, 183],
        [1945, 243, 180],
        [2170, 164, 142],
        [2804, 153, 120],
        [3260, 216, 164],
        [3505, 145, 150],
        [3910, 252, 166],
      ],
      foes: [
        ["wasp", 379, 181],
        ["beetle", 725, 1],
        ["pod", 1130, 2],
        ["wasp", 1310, 155],
        ["guard", 1610, 3],
        ["beetle", 2110, 4],
        ["wasp", 2260, 182],
        ["pod", 2530, 5],
        ["wasp", 2860, 142],
        ["guard", 3340, 7],
        ["wasp", 3540, 154],
        ["pod", 3990, 8],
        ["beetle", 4315, 9],
      ],
      dna: [
        [721, 161],
        [2240, 131],
        [3570, 110],
      ],
      heals: [
        [1185, 204],
        [1990, 203],
        [3970, 218],
      ],
      arena: 4552,
    },
    {
      name: "Núcleo do laboratório",
      tag: "NÚCLEO",
      boss: "titan",
      title: "Titã de aço",
      color: "#baff14",
      floor: ["#baff56", "#508083", "#243e51", "#0b232d"],
      accent: "#aeff35",
      blocks: [
        [0, 358, 570],
        [660, 310, 340],
        [1100, 267, 260],
        [1450, 322, 552],
        [2105, 357, 345],
        [2550, 314, 322],
        [2975, 273, 350],
        [3430, 318, 500],
        [4050, 355, 416],
        [4580, 313, 225],
        [4890, 358, 1150],
      ],
      ledges: [
        [383, 260, 156],
        [714, 202, 130],
        [1520, 228, 135],
        [1750, 165, 155],
        [2245, 256, 143],
        [2540, 208, 165],
        [3075, 176, 145],
        [3565, 218, 163],
        [3800, 147, 140],
        [4220, 250, 164],
        [5010, 248, 133],
      ],
      foes: [
        ["guard", 428, 0],
        ["wasp", 733, 155],
        ["beetle", 842, 1],
        ["pod", 1290, 2],
        ["beetle", 1690, 3],
        ["wasp", 1800, 170],
        ["guard", 1930, 3],
        ["pod", 2360, 4],
        ["wasp", 2530, 145],
        ["guard", 2760, 5],
        ["beetle", 3220, 6],
        ["wasp", 3350, 159],
        ["pod", 3820, 7],
        ["guard", 4230, 8],
        ["wasp", 4490, 213],
        ["beetle", 4670, 9],
        ["guard", 5070, 10],
      ],
      dna: [
        [777, 168],
        [1810, 133],
        [3860, 115],
      ],
      heals: [
        [1565, 196],
        [3150, 142],
        [4300, 217],
      ],
      arena: 5272,
    },
  ];
  const forms = [
    {
      name: "Ben",
      id: 1,
      color: lime,
      skill: "Soco duplo",
      speed: 250,
      jump: 548,
      reach: 57,
      damage: 3,
      rate: 0.32,
      sfx: 10,
    },
    {
      name: "Chama",
      id: 4,
      color: "#ffae31",
      skill: "Bola de fogo",
      speed: 238,
      jump: 548,
      damage: 4,
      rate: 0.39,
      sfx: 4,
    },
    {
      name: "Bala de Canhão",
      id: 3,
      color: "#ffdc48",
      skill: "Rolagem blindada",
      speed: 225,
      jump: 550,
      damage: 8,
      rate: 0.63,
      sfx: 6,
    },
    {
      name: "Besta",
      id: 2,
      color: "#ff8542",
      skill: "Salto com garras",
      speed: 298,
      jump: 603,
      reach: 83,
      damage: 6,
      rate: 0.37,
      sfx: 12,
    },
    {
      name: "Cipó Selvagem",
      id: 5,
      color: "#6aff9c",
      skill: "Chicote de vinhas",
      speed: 241,
      jump: 570,
      reach: 184,
      damage: 6,
      rate: 0.48,
      sfx: 31,
    },
  ];
  forms.push(
    {
      name: "Diamante",
      id: 6,
      color: "#66ffe6",
      skill: "Salva de cristais",
      speed: 230,
      jump: 560,
      damage: 2,
      rate: 0.48,
      sfx: 4,
    },
    {
      name: "XLR8",
      id: 7,
      color: "#48e2ff",
      skill: "Arrancada",
      speed: 365,
      jump: 532,
      damage: 7,
      rate: 0.55,
      sfx: 26,
    },
    {
      name: "Quatro Braços",
      id: 8,
      color: "#ff6053",
      skill: "Onda de impacto",
      speed: 219,
      jump: 570,
      reach: 94,
      damage: 9,
      rate: 0.59,
      sfx: 11,
    },
    {
      name: "Massa Cinzenta",
      id: 9,
      color: "#cdf34e",
      skill: "Pulso paralisante",
      speed: 273,
      jump: 580,
      damage: 4,
      rate: 0.48,
      sfx: 30,
    },
    {
      name: "Insectoide",
      id: 10,
      color: "#daff5f",
      skill: "Gosma • segure ↑ para voar",
      speed: 256,
      jump: 476,
      damage: 3,
      rate: 0.32,
      sfx: 18,
    },
    {
      name: "Aquático",
      id: 11,
      color: "#92f9e2",
      skill: "Mordida regeneradora",
      speed: 274,
      jump: 576,
      reach: 74,
      damage: 8,
      rate: 0.48,
      sfx: 28,
    },
    {
      name: "Ultra T",
      id: 12,
      color: "#69ff39",
      skill: "Raio óptico",
      speed: 247,
      jump: 556,
      damage: 5,
      rate: 0.48,
      sfx: 4,
    },
    {
      name: "Fantasmático",
      id: 13,
      color: "#d297ff",
      skill: "Travessia espectral",
      speed: 252,
      jump: 552,
      damage: 7,
      rate: 0.65,
      sfx: 17,
    },
  );
  const drawAlien = (ctx, id, tm, st, q) =>
    id === 1
      ? paintBen(ctx, tm, st, q)
      : (id === 2 || id === 5
          ? window.paintSetE || Heroes.draw
          : id === 3 || id === 4
            ? window.paintSetD || Heroes.draw
            : id < 6
              ? Heroes.draw
              : id < 9
                ? window.paintSetA
                : id < 12
                  ? window.paintSetB
                  : window.paintSetC)?.(ctx, id, tm, st, q);
  const specs = {
    beetle: [46, 32, 6],
    wasp: [48, 38, 5],
    pod: [44, 58, 8],
    guard: [52, 72, 13],
    crusher: [135, 105, 66],
    queen: [164, 126, 76],
    titan: [140, 155, 102],
  };
  const sounds = [
    "Ben jump",
    "Alien jump",
    "snd_loop_menu",
    "snd_loopGame",
    "alien-projectile-2007-1-23",
    "animo-die-2007-1-24",
    "ball-mode-2007-02-19",
    "bat-defeated-2007-1-23.wav",
    "bat-flying-2007-02-19",
    "ben-dies-2007-1-24",
    "ben-punch-2007-1-29",
    "crater-2007-02-19",
    "enemy-bite-2007-02-19",
    "enemy-destoyed-2007-1-23",
    "enemy-projectile-2007-02-19",
    "frog-defeated-2007-1-23",
    "frog-jumps-2007-02-19",
    "frog-whip-2007-02-19",
    "hamster-acid-2007-02-02",
    "hamster-call-2007-1-24",
    "hamster-defeated-2007-1-24",
    "hamster-walk-2007-2-2",
    "hamster2-2007-02-02",
    "item-bonus-2007-02-19",
    "land-warn-2007-02-02",
    "mine-2007-02-19",
    "stampede2-2007-02-19",
    "transformation-2007-1-24",
    "trex-bite2-2007-03-27",
    "Trex-die-2007-02-19",
    "wildmutt-radar-2007-1-23",
    "wildvine-liana-2007-02-19",
  ];
  const sound = (i, vol = 0.3) =>
    TProject.SoundMixer.play(
      (i < 4 ? "" : "Tenacious-snd-") + sounds[i],
      vol,
      i === 2 || i === 3,
    );
  const backdrop = new Image();
  backdrop.src = "assets/hd/frontier.png";
  const held = new Set(),
    taps = new Set();
  const pressed = (...k) => k.some((x) => held.has(x)),
    tap = (...k) => k.some((x) => taps.has(x));
  let mode = "closed",
    sel = 0,
    opt,
    leave,
    mute,
    ratio = 2,
    frameTime,
    accum = 0,
    uiTime = 0,
    arena,
    lv,
    cam,
    me,
    boss,
    battle,
    t,
    foes,
    shots,
    loot,
    fx,
    score,
    respawn,
    freeze,
    shake,
    headline,
    showUntil,
    wonAt,
    progress = [],
    stage,
    turn,
    activePad = {},
    rects = [],
    winner = 0;
  const key = "pursuit.mutante.v2";
  const announce = (str, duration = 1.7) => {
    headline = str;
    showUntil = t + duration;
  };
  function start(which, checkpoint = null) {
    stage = sel = which;
    lv = terrain[stage];
    arena = lv.arena;
    t = 0;
    battle = false;
    boss = null;
    shots = [];
    fx = [];
    wonAt = 0;
    score = checkpoint?.score || 0;
    respawn = checkpoint || {
      x: 78,
      y: lv.blocks[0][1],
      points: [],
      form: 1,
      score: 0,
    };
    me = {
      ...respawn,
      hp: 100,
      vx: 0,
      vy: 0,
      face: 1,
      jump: 0,
      grace: 0.105,
      ground: true,
      cool: 0,
      inv: 0,
      swing: 0,
      change: 0,
      rate: 0,
      dash: 0,
      counter: 0,
      flash: 0,
      lastZ: 0,
    };
    cam = clamp(me.x - 215, 0, arena);
    foes = lv.foes
      .filter((a) => a[1] > me.x - 72)
      .map(([type, x, id], i) => create(type, x, id, i));
    loot = lv.dna
      .concat(lv.heals)
      .map(([x, y], i) => ({ x, y, i, got: respawn.points.includes(i) }));
    freeze = shake = turn = 0;
    mode = "play";
    held.clear();
    taps.clear();
    BenAudio.duck(false);
    sound(3, 0.29);
    announce(checkpoint ? "Ponto de controle" : lv.name, 1.85);
  }
  function create(type, x, id, i = 0) {
    const [w, h, max] = specs[type],
      isBoss = ["queen", "titan", "crusher"].includes(type),
      air = type === "wasp" || type === "queen";
    const base = isBoss ? [arena, 358, W] : lv.blocks[id];
    let y = air ? id : base[1];
    return {
      type,
      x,
      y,
      w,
      h,
      spawn: x,
      alt: y,
      hp: max,
      max,
      air,
      isBoss,
      left: air && !isBoss ? x - 130 : base[0] + w * 0.39,
      right: air && !isBoss ? x + 130 : base[0] + base[2] - w * 0.39,
      face: -1,
      step: i * 2.62,
      cd: isBoss ? 0.9 : 0.46 + (i % 3) * 0.21,
      state: "idle",
      rem: 0,
      dur: 0.8,
      hurt: 0,
      phase: 1,
      cycle: 0,
      act: "",
      last: "",
      vx: 0,
    };
  }
  function state(e, st, d) {
    e.state = st;
    e.dur = e.rem = d;
  }
  function burst(x, y, color, n = 10, s = 110) {
    if (!opt.fx) n = Math.min(n, 3);
    for (let i = 0; i < n; i++) {
      let a = Math.random() * tau,
        r = s * (0.28 + Math.random() * 0.87);
      fx.push({
        x,
        y,
        vx: Math.cos(a) * r,
        vy: Math.sin(a) * r - 48,
        age: 0,
        max: 0.26 + Math.random() * 0.34,
        color,
        r: 1 + Math.random() * 2.8,
      });
    }
  }
  function change(i) {
    if (!forms[i] || i === me.form || me.change > 0.13 || me.hp <= 0) return;
    me.form = i;
    me.change = 0.32;
    me.cool = Math.max(0.13, me.cool);
    me.swing = me.dash = 0;
    burst(me.x, me.y - 29, lime, 23, 160);
    sound(27, 0.27);
  }
  function shoot(
    x,
    y,
    vx,
    vy,
    r,
    color,
    damage,
    enemy = true,
    type = "bolt",
    life = 2.2,
  ) {
    shots.push({ x, y, vx, vy, r, color, damage, enemy, type, life });
  }
  function strike(e, dmg, color) {
    if (e.hp <= 0 || e.state === "dead") return;
    e.hp -= dmg;
    e.hurt = 0.115;
    if (!e.isBoss) e.x = clamp(e.x + sgn(e.x - me.x) * 10, e.left, e.right);
    burst(e.x, e.y - e.h * 0.53, color, e.isBoss ? 14 : 7);
    if (e.hp <= 0) {
      score += e.isBoss ? 1500 : 100;
      state(e, "dead", e.isBoss ? 1.05 : 0.34);
      burst(e.x, e.y - e.h * 0.5, lv.color, e.isBoss ? 50 : 16, 190);
      sound(e.isBoss ? 29 : 13);
      shake = e.isBoss ? 10 : 2;
      if (e.isBoss) {
        wonAt = t + 1.18;
        shots.length = 0;
        me.inv = 2;
      }
    } else sound(10, 0.13);
  }
  function damage(n, x) {
    if (me.inv > 0 || me.hp <= 0 || wonAt || me.dash > 0) return;
    me.hp = Math.max(0, me.hp - n);
    me.inv = 1.03;
    me.flash = 0.25;
    me.vx = sgn(me.x - x) * 178;
    me.vy = -194;
    me.ground = false;
    burst(me.x, me.y - 25, red);
    shake = 5;
    sound(12, 0.24);
    if (me.hp <= 0) end(false);
  }
  function end(win) {
    if (win) {
      const dna = loot.filter((q) => q.got && q.i < 3).length;
      score += Math.ceil(me.hp) * 5;
      progress[stage] = {
        score: Math.max(score, progress[stage]?.score || 0),
        dna: Math.max(dna, progress[stage]?.dna || 0),
      };
      try {
        localStorage.setItem(key, JSON.stringify(progress));
      } catch {}
      sound(23);
    } else sound(9);
    mode = win ? "win" : "fail";
    winner = 0;
    held.clear();
    taps.clear();
    BenAudio.duck(true);
  }
  function closest(x, y, dir, range, dh) {
    let target = null,
      best = Infinity;
    for (const e of foes) {
      if (e.hp <= 0) continue;
      const dx = (e.x - x) * dir,
        dy = e.y - e.h * 0.48 - y;
      if (dx < -e.w * 0.4 || dx > range || abs(dy) > dh) continue;
      let rank = dx + abs(dy) * 0.63;
      if (rank < best) {
        best = rank;
        target = e;
      }
    }
    return target;
  }
  function attack(f) {
    const m = me,
      x = m.x,
      d = m.face,
      y = m.y - (f.id === 9 ? 18 : f.id === 12 ? 53 : 34);
    const aim = closest(x, y, d, 510, 219);
    const ang = aim
      ? Math.atan2(aim.y - aim.h * 0.46 - y, Math.max(4, abs(aim.x - x)))
      : 0;
    function shot(speed, angle, r, type, life = 1.05) {
      shoot(
        x + d * (f.id === 6 ? 40 : f.id === 4 ? 34 : 19),
        y,
        d * speed * Math.cos(angle),
        speed * Math.sin(angle),
        r,
        f.color,
        f.damage,
        false,
        type,
        life,
      );
    }
    sound(f.sfx, 0.22);
    switch (f.id) {
      case 4:
        shot(490, ang, 9, "fire");
        break;
      case 6:
        for (let a of [-0.18, 0, 0.18]) shot(535, ang + a, 5, "shard");
        break;
      case 9:
        shot(436, ang, 8, "shock");
        break;
      case 10:
        shot(440, ang, 8, "goo");
        break;
      case 12:
        shot(940, ang, 5, "ray", 0.56);
        break;
      case 3:
      case 7:
      case 13:
        m.dash = f.id === 3 ? 0.32 : f.id === 7 ? 0.2 : 0.31;
        m.hit = new Set();
        break;
      default: {
        if (f.id === 8 && m.ground) {
          shoot(
            x + d * 30,
            m.y - 10,
            d * 369,
            0,
            13,
            f.color,
            5,
            false,
            "wave",
            0.63,
          );
          shake = 4;
        }
        if (f.id === 2) m.vx = 335 * d;
        for (const e of foes) {
          if (e.hp <= 0) continue;
          const dx = (e.x - m.x) * d;
          if (
            dx > f.reach + e.w * 0.38 ||
            dx < -e.w * 0.38 - 12 ||
            e.y - e.h > m.y + 5 ||
            e.y < m.y - (f.id === 5 ? 99 : 76)
          )
            continue;
          strike(e, f.damage, f.color);
          if (f.id === 11) m.hp = Math.min(100, m.hp + 4);
        }
      }
    }
  }
  function heroStep(dt) {
    const m = me,
      f = forms[m.form],
      go = +pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
    for (let k of [
      "cool",
      "inv",
      "flash",
      "swing",
      "change",
      "grace",
      "jump",
      "dash",
    ])
      m[k] = Math.max(0, m[k] - dt);
    if (tap("ArrowUp", "KeyW", "KeyK")) m.jump = 0.156;
    if (m.ground) {
      m.grace = 0.105;
      m.fly = 0.95;
    }
    if (m.jump && m.grace && m.flash < 0.15) {
      m.ground = false;
      m.grace = m.jump = 0;
      m.vy = -f.jump;
      sound(m.form ? 1 : 0, 0.24);
      burst(m.x, m.y, lv.accent, 5, 50);
    }
    if (
      (pressed("KeyJ", "Space") || m.buffer > 0) &&
      !m.cool &&
      m.flash < 0.11 &&
      !m.change
    ) {
      m.buffer = 0;
      m.cool = m.rate = f.rate;
      m.swing = f.rate;
      m.fired = false;
    }
    if (tap("KeyJ", "Space")) m.buffer = 0.14;
    m.buffer = (m.buffer || 0) - dt;
    if (m.swing && !m.fired && m.swing <= m.rate * 0.7) {
      attack(f);
      m.fired = true;
    }
    if (m.dash) {
      m.vx = m.face * (f.id === 7 ? 782 : 465);
      for (const e of foes) {
        if (
          e.hp <= 0 ||
          m.hit.has(e) ||
          abs(e.x - m.x) > e.w * 0.39 + 33 ||
          e.y - e.h > m.y ||
          e.y < m.y - 67
        )
          continue;
        m.hit.add(e);
        strike(e, f.damage, f.color);
      }
    } else if (m.flash < 0.15) {
      if (go && !m.swing) m.face = go;
      const v = f.speed * go;
      m.vx += clamp(v - m.vx, -dt * 2500, dt * 2500);
    }
    m.x = clamp(m.x + m.vx * dt, battle ? arena + 17 : 14, arena + W - 18);
    const prior = m.y;
    m.vy = Math.min(880, m.vy + dt * 1300);
    if (
      (f.id === 10 || f.id === 13) &&
      m.fly > 0 &&
      pressed("ArrowUp", "KeyW", "KeyK") &&
      m.vy > -100
    ) {
      m.vy = f.id === 10 ? -87 : Math.min(55, m.vy);
      m.fly -= dt;
    }
    m.y += m.vy * dt;
    if (m.y < 79) {
      m.y = 79;
      m.vy = Math.max(m.vy, 0);
    }
    m.ground = false;
    if (m.vy >= 0) {
      for (const [x, y, w] of [...lv.blocks, ...lv.ledges]) {
        if (m.x < x - 8 || m.x > x + w + 8 || prior > y + 0.2 || m.y < y)
          continue;
        if (m.vy > 400) burst(m.x, y, lv.accent, 5, 54);
        m.vy = 0;
        m.y = y;
        m.ground = true;
      }
    }
    if (m.y > H + 70) {
      end(false);
      return;
    }
    for (const k of loot) {
      if (!k.got && abs(m.x - k.x) < 25 && abs(m.y - 30 - k.y) < 39) {
        if (k.i >= 3 && m.hp >= 100) continue;
        k.got = true;
        if (k.i < 3) {
          score += 300;
          announce(
            "Amostra de DNA    " +
              loot.filter((q) => q.got && q.i < 3).length +
              " / 3",
            1,
          );
        } else m.hp = Math.min(100, m.hp + 30);
        burst(k.x, k.y, k.i < 3 ? lime : red, 20);
        sound(23, 0.29);
      }
    }
    if (!battle && m.x >= arena + 75) {
      battle = true;
      cam = arena;
      foes = [];
      shots = [];
      m.hp = Math.min(100, m.hp + 40);
      boss = create(lv.boss, arena + 611, lv.boss === "queen" ? 236 : 358);
      foes.push(boss);
      announce(lv.title, 1.25);
      sound(24);
    }
    if (!battle && m.ground) {
      for (let ix of [Math.floor(lv.blocks.length / 2), lv.blocks.length - 1]) {
        const [x, y] = lv.blocks[ix];
        if (m.x >= x + 35 && m.x < x + 245 && respawn.x < x + 30 && m.y === y) {
          respawn = {
            x: x + 58,
            y,
            score,
            form: m.form,
            points: loot.filter((q) => q.got).map((q) => q.i),
          };
          m.hp = Math.min(100, m.hp + 21);
          sound(23, 0.28);
          announce("Ponto de controle", 1.15);
        }
      }
    }
    const target = clamp(
      m.x - 258 + Math.max(0, m.x - arena + 265) * 0.58,
      0,
      arena,
    );
    cam = battle ? arena : cam + (target - cam) * (1 - Math.exp(-dt * 9));
  }
  function beginMove(e) {
    const dx = me.x - e.x,
      dist = abs(dx),
      h = me.y - 28,
      phase = e.phase;
    e.face = sgn(dx);
    let act;
    if (e.isBoss) {
      const pool = {
        crusher:
          dist < 178
            ? ["shockwave", "leap", "charge"]
            : ["charge", "fan", "leap"],
        queen: me.y < 261 ? ["fan", "dive", "storm"] : ["dive", "storm", "fan"],
        titan:
          dist < 212
            ? ["shockwave", "charge", "storm"]
            : ["storm", "fan", "leap"],
      }[e.type];
      let idx = (e.cycle + (phase === 3 ? 1 : 0)) % pool.length;
      if (pool[idx] === e.last) idx = (idx + 1) % pool.length;
      act = pool[idx];
      e.cycle++;
    } else
      act = {
        wasp: "dart",
        beetle: "charge",
        guard: dist < 135 ? "shockwave" : "dart",
        pod: "dart",
      }[e.type];
    e.act = e.last = act;
    const lead = clamp(me.vx * (e.isBoss ? 0.18 : 0.09), -61, 61);
    e.tx = clamp(
      me.x + lead,
      e.isBoss ? arena + 40 : 0,
      e.isBoss ? arena + W - 40 : arena + W,
    );
    e.ty = h;
    e.sx = e.x;
    e.sy = e.y;
    e.zones = [e.tx, e.tx - 147, e.tx + 147];
    if (e.phase === 3) e.zones.push(e.tx + (dx < 0 ? -268 : 268));
    state(
      e,
      "windup",
      e.isBoss
        ? (act === "storm" ? 1.08 : 0.82) - (phase - 1) * 0.087
        : e.type === "beetle"
          ? 0.33
          : 0.57,
    );
    if (e.isBoss) sound(24, 0.23);
  }
  function fire(e) {
    const x = e.x,
      y = e.y - e.h * 0.59;
    const dir = e.face,
      b = e.isBoss;
    let dur = 0.37;
    if (e.act === "charge") dur = b ? 0.86 : 0.42;
    if (e.act === "dive" || e.act === "leap") dur = 0.87;
    if (e.act === "storm") {
      for (const x of e.zones)
        shoot(x, 6, 0, 550, 15, red, 17, true, "drop", 0.77);
    }
    if (e.act === "shockwave") {
      for (let d of [-1, 1])
        shoot(
          x,
          e.y - 14,
          d * (b ? 310 + e.phase * 27 : 248),
          0,
          b ? 16 : 11,
          red,
          b ? 16 : 10,
          true,
          "wave",
          b ? 2.1 : 0.94,
        );
      shake = b ? 8 : 3;
      burst(x, e.y, red, 24, 255);
    }
    if (["fan", "dart"].includes(e.act)) {
      const angle = Math.atan2(e.ty - y, e.tx - x);
      let n = b ? (e.phase === 3 ? 2 : 1) : 0,
        s = b ? 275 + e.phase * 19 : 222;
      for (let j = -n; j <= n; j++) {
        let a = angle + 0.246 * j;
        shoot(
          x,
          y,
          Math.cos(a) * s,
          Math.sin(a) * s,
          b ? 10 : 7,
          e.type === "pod" ? "#f6ff51" : red,
          b ? 13 : 9,
        );
      }
    }
    state(e, "attack", dur);
    sound(["charge", "leap", "shockwave"].includes(e.act) ? 11 : 14, 0.21);
  }
  function enemyStep(e, dt) {
    if (e.x > cam + W + 90 || e.x < cam - 150) return;
    if (e.hurt > 0) e.hurt -= dt;
    if (e.state === "dead") {
      e.rem -= dt;
      return;
    }
    if (e.stop > 0) {
      e.stop -= dt;
      return;
    }
    if (e.goo > 0) {
      e.goo -= dt;
      dt *= 0.51;
    }
    const b = e.isBoss,
      dx = me.x - e.x,
      dist = abs(dx),
      dy = me.y - e.y;
    const phase = e.hp / e.max > 0.65 ? 1 : e.hp / e.max > 0.32 ? 2 : 3;
    if (b && phase > e.phase) {
      e.phase = phase;
      burst(e.x, e.y - e.h * 0.6, lv.color, 28, 170);
      shake = 5;
    }
    e.step += dt;
    e.rem -= dt;
    e.cd -= dt;
    if (e.state === "windup") {
      if (e.rem <= 0) fire(e);
    } else if (e.state === "attack") {
      const q = clamp(1 - e.rem / e.dur, 0, 1);
      if (e.act === "charge")
        e.x += dt * e.face * (b ? 606 + e.phase * 38 : 314);
      if (e.act === "dive") {
        const a = Math.sin(q * Math.PI);
        e.x = e.sx + (e.tx - e.sx) * a;
        e.y = e.sy + (355 - e.sy) * a;
      }
      if (e.act === "leap") {
        e.x = e.sx + (e.tx - e.sx) * q;
        e.y = 358 - Math.sin(Math.PI * q) * 185;
      }
      if (e.rem <= 0) {
        if (e.act === "leap") {
          burst(e.x, 358, lv.color, 24, 160);
          shake = 7;
          if (phase >= 2)
            for (let d of [-1, 1])
              shoot(e.x, 343, d * 269, 0, 11, red, 12, true, "wave", 1.25);
        }
        e.cd = b ? 1.36 - e.phase * 0.22 : 1.47;
        state(e, "idle", e.cd);
        e.act = "";
      }
    } else {
      const aggro =
        b ||
        (dist < 365 && abs(dy) < 227 && e.x < cam + W - 10 && e.x > cam + 8);
      let v = 0;
      if (aggro) {
        e.face = sgn(dx);
        if (!e.air && e.type !== "pod")
          v = e.face * (dist > (b ? 240 : 84) ? (b ? 86 : 67) : 0);
        if (e.air) {
          v = e.face * (dist > 255 ? 70 : dist < 131 ? -72 : 0);
          e.y = e.alt + 22 * Math.sin(e.step * 2.15);
        }
        const canHit =
          b || (e.type === "beetle" ? dist < 175 && abs(dy) < 48 : dist < 335);
        if (canHit && e.cd <= 0) beginMove(e);
      } else if (e.type !== "pod") {
        if (e.x <= e.left + 1 || e.x >= e.right - 1)
          e.face = e.x < e.spawn ? 1 : -1;
        v = e.face * 27;
      }
      if (e.state !== "windup") {
        e.state = v ? "move" : "idle";
        e.x += v * dt;
      }
    }
    e.x = clamp(e.x, e.left, e.right);
    if (
      abs(me.x - e.x) < e.w * (e.air ? 0.3 : 0.39) + 10 &&
      me.y > e.y - e.h * 0.82 &&
      me.y - (me.form === 8 ? 29 : 51) < e.y
    ) {
      if (me.vy > 190 && me.y < e.y - e.h * 0.47 && !b) {
        strike(e, 5, lime);
        me.vy = -382;
        me.ground = false;
      } else damage(b ? 17 : 9, e.x);
    }
  }
  function update(dt) {
    if (mode !== "play") return;
    t += dt;
    if (wonAt && t > wonAt) return end(true);
    if (!wonAt) heroStep(dt);
    if (mode !== "play") return;
    for (const e of foes) enemyStep(e, dt);
    foes = foes.filter((e) => e.hp > 0 || e.rem > 0);
    for (const s of shots) {
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      s.life -= dt;
      if (s.enemy) {
        if (
          abs(s.x - me.x) < s.r + 12 &&
          s.y >= me.y - (me.form === 8 ? 32 : 53) - s.r &&
          s.y <= me.y + s.r
        ) {
          damage(s.damage, s.x);
          s.life = 0;
        }
      } else
        for (const e of foes) {
          if (
            e.hp <= 0 ||
            abs(e.x - s.x) > e.w * 0.41 + s.r ||
            s.y < e.y - e.h - s.r ||
            s.y > e.y + s.r
          )
            continue;
          let amt = s.damage;
          if (s.type === "shock") {
            e.stop = e.isBoss ? 0.11 : 0.99;
            if (e.type === "guard") amt += 5;
          }
          if (s.type === "goo") e.goo = e.isBoss ? 0.45 : 1.2;
          if (s.type === "ray" && ["guard", "titan"].includes(e.type)) amt += 2;
          strike(e, amt, s.color);
          s.life = 0;
          break;
        }
    }
    shots = shots.filter(
      (s) =>
        s.life > 0 &&
        s.y < H + 16 &&
        s.y > -30 &&
        s.x > cam - 80 &&
        s.x < cam + W + 80,
    );
    for (const p of fx) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += dt * 370;
    }
    fx = fx.filter((p) => p.age < p.max);
    shake = Math.max(0, shake - dt * 27);
  }
  // Layered world renderer. No time advance or gameplay changes in this pass.
  function poly(color, ...a) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
    c.closePath();
    c.fill();
  }
  function rect(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function oval(x, y, rx, ry, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    c.fill();
  }
  function dot(x, y, r, fill) {
    oval(x, y, r, r, fill);
  }
  function stroke(x, y, X, Y, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function ring(x, y, r, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.stroke();
  }
  function txt(
    s,
    x,
    y,
    size,
    color = ice,
    align = "left",
    font = "Cond",
    maxWidth = 900,
  ) {
    c.fillStyle = color;
    c.textAlign = align;
    c.font = size + "px " + font;
    c.textBaseline = "middle";
    c.fillText(s, x, y, maxWidth);
  }
  function plate(x, y, w, h, col, s = 6) {
    poly(
      col,
      x + s,
      y,
      x + w,
      y,
      x + w,
      y + h - s,
      x + w - s,
      y + h,
      x,
      y + h,
      x,
      y + s,
    );
  }
  function dna(x, y, color) {
    dot(x, y, 10, ink);
    ring(x, y, 9.5, 1.6, color);
    poly(
      color,
      x - 5,
      y - 6,
      x + 5,
      y - 6,
      x + 1.6,
      y,
      x + 5,
      y + 6,
      x - 5,
      y + 6,
      x - 1.6,
      y,
    );
  }
  function glow(x, y, r, color) {
    if (!opt.fx) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + "bc");
    g.addColorStop(1, color + "00");
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  function art(i, x, y, w, h, p = 0.5) {
    const dh = 413,
      dw = Math.min(1249, (dh * w) / h);
    if (backdrop.naturalWidth)
      c.drawImage(backdrop, (1254 - dw) * p, 2 + i * 418, dw, dh, x, y, w, h);
    else rect(x, y, w, h, ink);
  }
  function bg() {
    art(stage, 0, 0, W, H, 0.16 + (0.71 * cam) / arena);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#06111773");
    g.addColorStop(0.3, "#09162305");
    g.addColorStop(0.71, "#0f1f3020");
    g.addColorStop(1, "#000e16cc");
    rect(0, 0, W, H, g);
    if (opt.fx) {
      for (let i = 0; i < 44; i++) {
        const x =
            ((((70 + i * 234.68 - cam * 0.23 + t * 10) % 834) + 834) % 834) -
            35,
          y = 390 - ((i * 82 + t * (11 + (i % 15))) % 364);
        oval(x, y, 1 + (i % 3) * 0.5, 0.93, lv.accent + "be");
      }
    }
  }
  function platform([x, y, w], floating = false) {
    if (x > cam + W + 3 || x + w < cam - 3) return;
    const [light, mid, dark, edge] = lv.floor,
      lab = stage === 2;
    const depth = floating ? 24 : 462 - y;
    c.save();
    c.translate(x, y);
    poly(
      ink,
      -2,
      -1,
      w + 2,
      -1,
      w + 2,
      depth - 8,
      w - 9,
      depth + 2,
      10,
      depth + 2,
      -2,
      depth - 8,
    );
    poly(
      edge,
      1,
      1,
      w - 1,
      1,
      w - 1,
      depth - 9,
      w - 10,
      depth,
      11,
      depth,
      1,
      depth - 9,
    );
    const n = Math.ceil(w / (lab ? 65 : 47)),
      u = w / n;
    for (let j = 0; j < n; j++) {
      const X = u * j;
      if (X + x < cam - u - 3 || X + x > cam + W + 4) continue;
      const r = Math.sin(j * 783 + x * 0.3) * 0.5 + 0.5,
        h = floating ? 14 : 24 + r * 13;
      if (lab) {
        rect(X + 2, 9, u - 4, depth - 20, dark);
        if (!floating) {
          poly(
            mid,
            X + 6,
            14,
            X + 17,
            14,
            X + u - 5,
            depth - 24,
            X + u - 5,
            depth - 10,
          );
          rect(X + 4, 15, 3, depth - 28, ink);
          rect(X + 19, 25, u - 26, 5, ink);
          rect(X + 21, 26, u - 32, 2, light);
          for (let l = 0; l < 4; l++)
            rect(X + 8 + l * 6, depth - 39, 3, 18, ink);
        }
        rect(X + 1, 2, u - 2, 7, mid);
        rect(X + 4, 2, u - 7, 2, ice);
        rect(X + 5, 11, u * 0.28, 2, light);
        dot(X + u - 7, 6, 1.4, ink);
      } else {
        if (!floating) {
          poly(
            dark,
            X + 1,
            8,
            X + u + 2,
            8,
            X + u - 3,
            depth * (0.5 + r * 0.27),
            X + 13,
            depth * 0.82,
            X + 4,
            depth * 0.55,
          );
          poly(mid, X + 4, 12, X + u - 3, 12, X + u - 12, h + 13, X + 8, h + 5);
          poly(edge, X + u - 12, h, X + u - 6, h + 4, X + 12, h + 32);
          poly(edge, X + 19, h + 16, X + 23, h + 8, X + 12, h - 3);
        }
        poly(
          dark,
          X + 1,
          0,
          X + u - 1,
          0,
          X + u - 4,
          10,
          X + 8,
          h,
          X + 1,
          h - 8,
        );
        poly(
          mid,
          X + 1,
          1,
          X + u - 2,
          1,
          X + u - 4,
          9,
          X + 12,
          h * 0.61,
          X + 1,
          9,
        );
        poly(
          light,
          X,
          0,
          X + u,
          0,
          X + u - 3,
          4,
          X + u * 0.66,
          5,
          X + u * 0.45,
          8,
          X + u * 0.4,
          5,
          X + 2,
          5,
        );
        stroke(X + 4, 1, X + u - 5, 1, 1.7, ice);
        if (r > 0.66) {
          for (let z = 0; z < 4; z++) {
            const m = X + u * 0.5;
            poly(
              stage
                ? ["#4799a7", "#7cece9"][z % 2]
                : ["#4b8d43", "#a4d646"][z % 2],
              m,
              3,
              m - 23 + z * 13,
              -3 - r * (z % 2 ? 14 : 9),
              m + 7,
              3,
            );
          }
        }
        if (stage === 1 && r > 0.53 && !floating) {
          for (let z = 1; z < 4; z++) {
            stroke(X + z * 8, 10, X + z * 8, 18 + z * 11, 2.4, "#288472");
            dot(X + z * 8, 19 + z * 11, 2, light);
          }
        }
      }
    }
    rect(1, -0.8, w - 2, 1.55, light);
    c.restore();
  }
  function warnings(e) {
    const k = clamp(1 - e.rem / e.dur, 0, 1),
      x = e.x,
      y = e.y - e.h - 15,
      d = e.face;
    const warn = "#ff6638",
      glint = "#ffda5c";
    if (e.act === "storm" || e.act === "leap" || e.act === "dive") {
      for (const a of e.act === "storm" ? e.zones : [e.tx]) {
        let r = e.act === "storm" ? 18 : 43;
        if (e.act === "storm") {
          rect(a - r, 0, 2 * r, 358, "#ff43393a");
          stroke(a, 0, a, 358, 1.2, warn);
        }
        oval(a, 354, r + 5, 6, "#30081294");
        oval(a, 354, r, 4, warn);
        oval(a, 354, (1 - k) * r, 3, ink);
        poly(
          glint,
          a - 8,
          332,
          a,
          339,
          a + 8,
          332,
          a + 8,
          338,
          a,
          345,
          a - 8,
          338,
        );
      }
    } else if (e.act === "dart" || e.act === "fan") {
      c.setLineDash([6, 4]);
      stroke(x, e.y - e.h * 0.59, e.tx, e.ty, 1.3, "#ff5b3ce5");
      c.setLineDash([]);
      ring(e.tx, e.ty, 5 + (1 - k) * 7, 1.2, "#ffb493");
    } else {
      for (const v of e.act === "shockwave" ? [-1, 1] : [d]) {
        let wide = v > 0 ? e.right - x : x - e.left;
        if (e.act === "shockwave") wide = 185;
        const w = Math.min(e.isBoss ? 500 : 131, wide);
        rect(x, e.y - 10, v * w, 9, "#ff572276");
        for (let j = 22; j < w - 6; j += 25) {
          let u = x + v * (j + 8 * k);
          poly(
            glint,
            u,
            e.y - 14,
            u + 7 * v,
            e.y - 8,
            u,
            e.y - 2,
            u - 4 * v,
            e.y - 2,
            u + 2 * v,
            e.y - 8,
            u - 4 * v,
            e.y - 14,
          );
        }
      }
    }
    dot(x, y, 10, ink);
    ring(x, y, 9, k * 3 + 1, warn);
    txt("!", x, y + 0.5, 13, glint, "center", "Title");
  }
  function foe(e) {
    if (e.x < cam - 137 || e.x > cam + W + 125) return;
    if (!e.air) oval(e.x, e.y + 1, e.w * 0.43, 4.2, "#050d19a0");
    if (e.state === "windup") warnings(e);
    c.save();
    c.translate(e.x, e.y);
    c.scale(e.face, 1);
    const hit = e.hurt > 0 && e.hp > 0;
    drawFoe(
      c,
      e.type,
      t + e.spawn * 0.01,
      hit ? "hurt" : e.state,
      hit ? 1 - e.hurt / 0.115 : clamp(1 - e.rem / e.dur, 0, 1),
    );
    c.restore();
    if (!e.isBoss && e.hp > 0 && e.hp < e.max && e.state !== "windup") {
      rect(e.x - 15, e.y - e.h - 9, 30, 4, ink);
      rect(e.x - 14, e.y - e.h - 8, (28 * e.hp) / e.max, 2, red);
    }
    if (e.stop > 0 || e.goo > 0)
      ring(
        e.x,
        e.y - e.h * 0.55,
        e.w * 0.52,
        1.7,
        e.stop > 0 ? "#dcfc5f" : "#92ff33",
      );
  }
  function player() {
    const m = me,
      f = forms[m.form],
      st =
        m.flash > 0.07
          ? "hurt"
          : m.swing || m.dash
            ? "attack"
            : !m.ground
              ? m.vy < 0
                ? "jump"
                : "fall"
              : abs(m.vx) > 28
                ? "move"
                : "idle";
    const q =
      st === "attack"
        ? clamp(1 - m.swing / m.rate, 0, 1)
        : st === "hurt"
          ? 1 - m.flash / 0.25
          : st === "fall"
            ? clamp(m.vy / 600, 0, 1)
            : st === "jump"
              ? clamp(1 + m.vy / f.jump, 0, 1)
              : (t * 2) % 1;
    if (m.ground) oval(m.x, m.y + 1, 22, 4, "#100c1d94");
    c.save();
    c.translate(m.x, m.y);
    c.scale(m.face, 1);
    if (m.dash) {
      for (let j = 0; j < 6; j++)
        stroke(
          -13,
          -7 - j * 8,
          -37 - (j % 3) * 26,
          -7 - j * 8,
          2,
          f.color + "a9",
        );
      if (f.id === 13) c.globalAlpha = 0.48;
    }
    if (m.inv > 0 && Math.floor(t * 13) % 2) c.globalAlpha *= 0.58;
    if (m.change > 0) glow(0, -28, 67, lime);
    if (f.id === 5 && st === "attack" && q > 0.16) {
      const ext = Math.max(0, Math.sin(((q - 0.16) / 0.84) * Math.PI)) ** 0.5;
      for (const w of [6, 3]) {
        c.beginPath();
        c.moveTo(8, -30);
        c.bezierCurveTo(48, -53, 80, -24, 178 * ext, -42);
        c.strokeStyle = w === 6 ? ink : "#82f441";
        c.lineWidth = w;
        c.stroke();
      }
      poly("#baff44", 178 * ext, -46, 194 * ext, -42, 178 * ext, -37);
    }
    drawAlien(c, f.id, t, st, q);
    if (m.change > 0)
      ring(0, -31, 56 * (1 - m.change / 0.32), 10 * m.change, lime);
    c.restore();
  }
  function drawShot(s) {
    const { x, y, r, color } = s;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(s.vy, s.vx));
    glow(0, 0, r * 2.9, color);
    if (s.type === "shard") {
      poly(ink, 14, 0, -6, -6, -13, 0, -6, 6);
      poly(color, 12, 0, -6, -4, -11, 0, -6, 4);
      poly(ice, 10, 0, -5, -3, -7, 0);
    } else if (s.type === "ray") {
      rect(-47, -3, 52, 6, color);
      rect(-47, -1, 54, 2, ice);
    } else {
      poly(color + "a4", 0, -r, -3.8 * r, 0, 0, r);
      dot(0, 0, r + 1.3, ink);
      dot(0, 0, r, color);
      dot(1, -1, r * 0.58, s.enemy ? "#ffe79a" : ice);
      if (s.type === "fire")
        poly(
          "#ffed60",
          0,
          -r * 0.5,
          -r * 2.55,
          -r * 0.81,
          -r,
          1,
          -r * 2.9,
          r,
          0,
          r * 0.56,
        );
      if (s.type === "shock") ring(0, 0, 11 + Math.sin(t * 44), 1.5, ice);
    }
    c.restore();
  }
  function hud() {
    const f = forms[me.form];
    plate(17, 15, 203, 47, ink + "f3", 9);
    plate(19, 17, 39, 43, "#345448", 7);
    c.save();
    c.beginPath();
    c.rect(19, 17, 39, 43);
    c.clip();
    c.translate(37, 64);
    c.scale(0.65, 0.65);
    drawAlien(c, f.id, t, "idle", 0);
    c.restore();
    txt(f.name.toUpperCase(), 67, 28, 13.3, f.color, "left", "Title", 126);
    txt("" + me.hp, 210, 28, 11, ice, "right", "Digits");
    rect(67, 39, 143, 9, "#365053");
    rect(67, 39, me.hp * 1.43, 9, me.hp < 30 ? red : lime);
    rect(67, 39, me.hp * 1.43, 2, "#ffffff6b");
    rect(67, 51, 143, 3, "#456065");
    rect(67, 51, 143 * (1 - me.cool / (me.rate || 1)), 3, "#76e6ea");
    plate(600, 15, 113, 34, ink + "ed");
    dna(618, 32, lime);
    txt(loot.filter((q) => q.i < 3 && q.got).length + "/3", 634, 33, 13);
    txt(String(score).padStart(5, "0"), 701, 33, 12, ice, "right", "Digits");
    plate(719, 15, 33, 34, ink + "ed");
    rect(730, 25, 4, 14, ice);
    rect(737, 25, 4, 14, ice);
    hot(719, 15, 33, 34, pause);
    if (boss) {
      const a = boss;
      plate(212, 382, 344, 36, ink + "f7", 8);
      txt(lv.title.toUpperCase(), 226, 394, 12, ice, "left", "Cond");
      const msg = {
        charge: "INVESTIDA",
        leap: "SALTO",
        fan: "RAJADA",
        dive: "MERGULHO",
        storm: "CHUVA ÁCIDA",
        shockwave: "IMPACTO",
      }[a.act];
      txt(
        (msg ? msg + "    /    " : "") + "ESTÁGIO 0" + a.phase,
        542,
        394,
        11.2,
        msg ? "#ffb261" : lv.color,
        "right",
      );
      rect(226, 403, 316, 6, "#522d3f");
      rect(226, 403, 316 * clamp(a.hp / a.max, 0, 1), 6, red);
      for (let x of [0.32, 0.65]) rect(225.5 + 316 * x, 403, 2, 6, ink);
    } else {
      plate(17, 388, 167, 29, ink + "e6");
      txt("0" + (stage + 1) + "   /   " + lv.tag, 29, 399, 10.5, ice);
      txt(
        Math.floor(clamp(me.x / arena, 0, 1) * 100) + "%",
        171,
        399,
        10.5,
        lv.accent,
        "right",
        "Digits",
      );
      rect(29, 406, 142, 3, "#ffffff44");
      rect(29, 406, 142 * clamp(me.x / arena, 0, 1), 3, lv.accent);
      plate(585, 388, 167, 29, ink + "e6");
      dna(602, 402, lime);
      txt("Z    TROCAR ALIEN", 621, 403, 12, ice);
      txt("›", 738, 401, 20, lime, "right");
      hot(585, 388, 167, 29, wheel);
    }
    if (t < showUntil) {
      c.save();
      c.globalAlpha = Math.min(1, (showUntil - t) * 4);
      c.font = "18px Title";
      let w = c.measureText(headline.toUpperCase()).width + 42;
      plate(384 - w / 2, 68, w, 37, ink + "ea", 8);
      txt(headline.toUpperCase(), 384, 88, 18, lime, "center", "Title");
      c.restore();
    }
  }
  function world() {
    bg();
    c.save();
    let hit = opt.fx ? shake : 0;
    c.translate(-cam + hit * Math.sin(t * 70), hit * 0.52 * Math.cos(t * 95));
    for (const b of lv.blocks) platform(b);
    for (const b of lv.ledges) platform(b, true);
    for (let i of [Math.floor(lv.blocks.length / 2), lv.blocks.length - 1]) {
      const [x, y] = lv.blocks[i];
      stroke(x + 58, y, x + 58, y - 45, 4, ink);
      const g = respawn.x >= x + 38 ? lime : ice;
      poly(
        g,
        x + 59,
        y - 45,
        x + 90,
        y - 45,
        x + 82,
        y - 37,
        x + 90,
        y - 29,
        x + 59,
        y - 29,
      );
      dna(x + 58, y - 46, g);
    }
    for (const k of loot) {
      if (k.got || k.x < cam - 25 || k.x > cam + W + 25) continue;
      let x = k.x,
        y = k.y + 4 * Math.sin(t * 4 + k.x);
      glow(x, y, 23, k.i < 3 ? lime : "#ff4049");
      if (k.i < 3) {
        dna(x, y, lime);
        ring(x, y, 13.8 + Math.cos(4 * t), 1.4, ice);
      } else {
        dot(x, y, 10, ink);
        dot(x, y, 8, red);
        rect(x - 5, y - 1.6, 10, 3.2, ice);
        rect(x - 1.6, y - 5, 3.2, 10, ice);
      }
    }
    for (const e of foes) foe(e);
    for (const s of shots) drawShot(s);
    player();
    for (const p of fx) {
      c.globalAlpha = 1 - p.age / p.max;
      dot(p.x, p.y, p.r, p.color);
    }
    c.restore();
    if (mode !== "choose") hud();
  }
  function hot(x, y, w, h, run, focus) {
    rects.push({ x, y, w, h, run, focus });
  }
  function map() {
    art(sel, 0, 0, W, H, 0.5);
    rect(0, 0, W, H, "#04151bf0");
    for (let j = 0; j < 19; j++)
      stroke(j * 64 - 63, 0, j * 64 - 256, H, 1, "#9de4b00b");
    txt("CAMPANHA EXTRA    /    SELEÇÃO DE FASE", 43, 39, 12, lime);
    txt("OPERAÇÃO MUTANTE", 42, 77, 40, ice, "left", "Title");
    txt(
      "Destrua os três mutantes e recupere as amostras de DNA.",
      44,
      115,
      13.4,
      ice,
      "left",
      "Body",
    );
    plate(633, 29, 93, 27, "#25423e");
    txt("ESC   VOLTAR", 679, 43, 11.5, ice, "center");
    hot(633, 29, 93, 27, exit);
    for (let i = 0; i < 3; i++) {
      const l = terrain[i],
        active = i === sel,
        x = 43 + 231 * i,
        y = active ? 139 : 147,
        w = 220,
        h = 200;
      const col = active ? lime : "#355354";
      plate(x - 2, y - 2, w + 4, h + 4, col, 10);
      c.save();
      c.beginPath();
      c.moveTo(x + 9, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w, y + h - 9);
      c.lineTo(x + w - 9, y + h);
      c.lineTo(x, y + h);
      c.lineTo(x, y + 9);
      c.closePath();
      c.clip();
      art(i, x, y, w, 143, i === 1 ? 0.86 : 0.5);
      const sh = c.createLinearGradient(x, y + 55, x, y + 142);
      sh.addColorStop(0, "#03101700");
      sh.addColorStop(1, ink);
      rect(x, y + 55, w, 87, sh);
      c.save();
      c.translate(x + 116, y + 134);
      const scale = [1.09, 0.91, 0.8][i];
      c.scale(-scale, scale);
      drawFoe(c, l.boss, uiTime, active ? "move" : "idle", 0.14);
      c.restore();
      rect(x, y + 141, w, 59, active ? lime : "#102c30");
      txt(
        l.name.toUpperCase(),
        x + 14,
        y + 159,
        18,
        active ? ink : ice,
        "left",
        "Title",
        w - 24,
      );
      txt(
        "CHEFE   /   " + l.title.toUpperCase(),
        x + 14,
        y + 183,
        11.3,
        active ? ink : l.color,
      );
      plate(x + 9, y + 9, 34, 26, ink);
      txt("0" + (1 + i), x + 26, y + 23, 13, ice, "center", "Digits");
      if (progress[i]) {
        plate(x + w - 68, y + 9, 60, 26, ink);
        dna(x + w - 54, y + 22, lime);
        txt(progress[i].dna + "/3", x + w - 37, y + 23, 12, ice);
      }
      if (!active) rect(x, y, w, 141, "#08121f4a");
      c.restore();
      hot(
        x,
        y,
        w,
        h,
        () => start(i),
        () => (sel = i),
      );
    }
    txt(
      "A / D   Mover       W   Pular       J   Atacar       Z   Omnitrix       Esc   Pausa",
      43,
      386,
      13.5,
      "#d3eade",
    );
    plate(566, 368, 160, 35, lime, 8);
    txt("ENTER    JOGAR   ›", 646, 386, 15, ink, "center", "Title");
    hot(566, 368, 160, 35, () => start(sel));
  }
  const shortcuts = [
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "Q",
    "E",
    "R",
  ];
  const classicOrder = [1, 3, 5, 6, 8, 7, 9, 10, 11, 12, 2, 4];
  function wheel() {
    turn = classicOrder.indexOf(me.form);
    if (turn < 0) turn = 0;
    held.clear();
    taps.clear();
    mode = "choose";
    BenAudio.duck(true);
  }
  let classicPick = null;
  function selectClassic(game, options, current, callback, onMute) {
    opt = options;
    mute = onMute;
    activePad = null;
    Heroes.load(game);
    ratio = options.hd ? 2.5 : 1.5;
    el.width = W * ratio;
    el.height = H * ratio;
    el.hidden = false;
    el.focus();
    classicPick = callback;
    mode = "choose";
    turn = Math.max(
      0,
      classicOrder.findIndex((i) => forms[i].id === current),
    );
    frameTime = performance.now();
    requestAnimationFrame(frame);
  }
  function choose(i) {
    if (classicPick) {
      const cb = classicPick;
      classicPick = null;
      mode = "closed";
      el.hidden = true;
      held.clear();
      taps.clear();
      cb(i);
      return;
    }
    mode = "play";
    BenAudio.duck(false);
    change(i);
    held.clear();
    taps.clear();
  }
  function selector() {
    rect(0, 0, W, H, "#041419ed");
    txt("OMNITRIX", 43, 42, 33, ice, "left", "Title");
    txt("12 FORMAS", 198, 48, 13.5, lime);
    plate(584, 23, 139, 35, "#34534a");
    txt("0   VOLTAR AO BEN", 654, 41, 12.5, ice, "center");
    hot(584, 23, 139, 35, () => choose(0));
    for (let j = 0; j < 12; j++) {
      const id = classicOrder[j],
        f = forms[id],
        x = 43 + (j % 6) * 115,
        y = 77 + Math.floor(j / 6) * 132,
        on = j === turn;
      plate(x, y, 106, 123, on ? lime : "#3d625e", 8);
      plate(x + 2, y + 2, 102, 119, on ? "#2e4935" : "#112e30", 7);
      glow(x + 53, y + 62, 44, f.color);
      c.save();
      c.translate(x + 52 + (id === 6 ? 6 : 0), y + 94);
      const scale = id === 8 ? 1.67 : id === 7 ? 0.96 : 1.05;
      c.scale(scale, scale);
      drawAlien(c, f.id, uiTime, on ? "move" : "idle", 0);
      c.restore();
      plate(x + 6, y + 6, 20, 19, on ? lime : ink, 4);
      txt(
        shortcuts[id],
        x + 16,
        y + 16.5,
        11,
        on ? ink : ice,
        "center",
        "Digits",
      );
      rect(x + 2, y + 98, 102, 18, on ? lime : ink);
      txt(
        f.name.toUpperCase(),
        x + 53,
        y + 107.5,
        11.7,
        on ? ink : ice,
        "center",
        "Cond",
        96,
      );
      hot(
        x,
        y,
        106,
        123,
        () => choose(id),
        () => (turn = j),
      );
    }
    const f = forms[classicOrder[turn]];
    txt(f.name.toUpperCase(), 44, 366, 20, f.color, "left", "Title");
    txt(
      classicPick
        ? {
            8: "Onda de impacto",
            9: "Pulso de energia",
            11: "Mordida",
            13: "Avanço espectral",
          }[f.id] || f.skill
        : f.skill,
      44,
      394,
      14,
      ice,
      "left",
      "Body",
    );
    txt(
      classicPick
        ? "SETAS   Selecionar        ENTER   Transformar        TAB   Voltar"
        : "SETAS   Selecionar        ENTER   Transformar        Z   Voltar",
      723,
      389,
      12.5,
      ice,
      "right",
    );
  }
  function menuItems() {
    if (mode === "pause")
      return [
        ["Continuar", resume],
        ["Reiniciar do ponto salvo", () => start(stage, respawn)],
        ["Escolher fase", toMap],
        ["Menu principal", exit],
      ];
    if (mode === "fail")
      return [
        ["Tentar novamente", () => start(stage, respawn)],
        ["Escolher fase", toMap],
        ["Menu principal", exit],
      ];
    return [
      [
        stage < 2 ? "Próxima fase" : "Escolher fase",
        stage < 2 ? () => start(stage + 1) : toMap,
      ],
      ["Jogar de novo", () => start(stage)],
      ["Menu principal", exit],
    ];
  }
  function panel() {
    rect(0, 0, W, H, "#02111bbb");
    plate(227, 72, 314, 291, ink + "fa", 17);
    const win = mode === "win",
      fail = mode === "fail";
    txt(
      "0" + (stage + 1) + "   /   " + lv.name.toUpperCase(),
      384,
      105,
      13,
      lv.color,
      "center",
    );
    txt(
      win ? "FASE CONCLUÍDA" : fail ? "TENTE DE NOVO" : "PAUSA",
      384,
      143,
      29,
      ice,
      "center",
      "Title",
    );
    txt(
      win
        ? "DNA   " +
            loot.filter((q) => q.i < 3 && q.got).length +
            " / 3      •      " +
            score +
            " PONTOS"
        : fail
          ? "Você volta ao último ponto de controle."
          : "Z troca de alien    •    M controla o som",
      384,
      177,
      12,
      ice,
      "center",
      "Body",
    );
    menuItems().forEach(([s, run], i) => {
      let y = 202 + i * 36;
      plate(257, y, 254, 30, i === winner ? lime : "#183531");
      txt(s.toUpperCase(), 384, y + 16, 13, i === winner ? ink : ice, "center");
      hot(257, y, 254, 30, run, () => (winner = i));
    });
  }
  function pause() {
    if (classicPick) return;
    if (mode !== "play" && mode !== "choose") return;
    mode = "pause";
    winner = 0;
    held.clear();
    taps.clear();
    BenAudio.duck(true);
  }
  function resume() {
    mode = "play";
    held.clear();
    taps.clear();
    BenAudio.duck(false);
  }
  function toMap() {
    mode = "map";
    BenAudio.duck(false);
    sound(2);
    held.clear();
    taps.clear();
  }
  function exit() {
    mode = "closed";
    el.hidden = true;
    held.clear();
    taps.clear();
    BenAudio.duck(false);
    leave();
  }
  function keyDown(k) {
    const enter = ["Space", "Enter", "NumpadEnter"].includes(k),
      back = k === "Escape" || k === "KeyP";
    const move = ["KeyW", "ArrowUp"].includes(k)
      ? -1
      : ["KeyS", "ArrowDown"].includes(k)
        ? 1
        : 0;
    const side = ["KeyA", "ArrowLeft"].includes(k)
      ? -1
      : ["KeyD", "ArrowRight"].includes(k)
        ? 1
        : 0;
    if (k === "KeyM") {
      mute();
      return;
    }
    if (mode === "map") {
      if (back) exit();
      else if (enter) start(sel);
      else sel = (sel + (side || move) + 3) % 3;
    } else if (mode === "play" || mode === "choose") {
      const id = shortcuts.indexOf(k.replace(/^(Digit|Numpad|Key)/, ""));
      if (mode === "choose") {
        if (back || k === "KeyZ" || k === "Tab")
          classicPick ? choose(null) : resume();
        else if (id >= 0) choose(id);
        else if (enter) choose(classicOrder[turn]);
        else turn = (turn + side + move * 6 + 12) % 12;
      } else if (back) pause();
      else if (k === "KeyZ" || k === "Tab") wheel();
      else if (id >= 0) change(id);
      else {
        held.add(k);
        taps.add(k);
      }
    } else if (mode !== "loading") {
      if (back) {
        mode === "pause" ? resume() : toMap();
        return;
      }
      const items = menuItems();
      if (enter) items[winner][1]();
      else winner = (winner + (move || side) + items.length) % items.length;
    }
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        mode === "closed" ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.code === "F11"
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) keyDown(e.code);
    },
    true,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      held.delete(e.code);
    },
    true,
  );
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  function target(e) {
    const r = el.getBoundingClientRect(),
      x = ((e.clientX - r.left) * W) / r.width,
      y = ((e.clientY - r.top) * H) / r.height;
    return rects.find(
      (a) => x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h,
    );
  }
  el.onpointermove = (e) => {
    const a = target(e);
    el.style.cursor = a ? "pointer" : "default";
    a?.focus?.();
  };
  el.onclick = (e) => target(e)?.run();
  function pad() {
    const p = Array.from(navigator.getGamepads?.() || []).find(
      (p) => p?.mapping === "standard",
    );
    if (!p) return;
    const b = (i) => p.buttons[i]?.pressed;
    const a = {
      ArrowUp: b(12) || p.axes[1] < -0.52,
      ArrowDown: b(13) || p.axes[1] > 0.52,
      ArrowLeft: b(14) || p.axes[0] < -0.52,
      ArrowRight: b(15) || p.axes[0] > 0.52,
      KeyZ: b(3),
      KeyK: b(0) && mode === "play",
      Enter: b(0) && mode !== "play",
      KeyJ: b(2),
      Escape: b(9) || b(1),
    };
    if (activePad)
      for (const k in a) {
        if (a[k] && !activePad[k] && !(k === "KeyK" && activePad.Enter))
          keyDown(k);
        else if (!a[k] && activePad[k]) held.delete(k);
      }
    activePad = a;
  }
  function frame(now) {
    if (mode === "closed") return;
    const dt = Math.min(0.1, (now - frameTime) / 1000);
    frameTime = now;
    uiTime += dt;
    pad();
    if (mode === "closed") return;
    if (mode === "play") {
      accum += dt;
      while (accum >= 1 / 60) {
        update(1 / 60);
        taps.clear();
        accum -= 1 / 60;
      }
    } else accum = 0;
    rects = [];
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (classicPick) {
      rect(0, 0, W, H, ink);
      selector();
    } else if (mode === "map") map();
    else if (mode === "loading") {
      rect(0, 0, W, H, ink);
      txt("CARREGANDO…", 384, 216, 22, lime, "center", "Title");
    } else {
      world();
      if (mode === "choose") {
        rects = [];
        selector();
      } else if (mode !== "play") {
        rects = [];
        panel();
      }
    }
    requestAnimationFrame(frame);
  }
  async function open(game, options, onLeave, onMute) {
    opt = options;
    leave = onLeave;
    mute = onMute;
    mode = "loading";
    activePad = null;
    ratio = options.hd ? 2.5 : 1.5;
    el.width = W * ratio;
    el.height = H * ratio;
    el.hidden = false;
    el.focus();
    try {
      progress = JSON.parse(localStorage.getItem(key)) || [];
    } catch {}
    sel = Math.max(
      0,
      terrain.findIndex((q, i) => !progress[i]),
    );
    frameTime = performance.now();
    requestAnimationFrame(frame);
    await Promise.allSettled([
      HDCharacters.ready,
      backdrop.decode(),
      document.fonts.ready,
    ]);
    Heroes.load(game);
    mode = "map";
  }
  window.Frontier = Object.freeze({
    open,
    selectClassic,
    forms,
    drawAlien,
    get mode() {
      return mode;
    },
  });
})();
