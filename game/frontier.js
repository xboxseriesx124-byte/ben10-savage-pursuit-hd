/* Operation Mutant. Coordinates are in the 768 x 432 action space. Physics
   steps at a fixed frequency even when the desktop display runs faster. */
(() => {
  "use strict";
  const el = document.querySelector("#frontier");
  let c = el.getContext("2d", { alpha: false });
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
      name: "Amber Coast",
      tag: "COAST",
      boss: "crusher",
      title: "Carapace",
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
      name: "Spore Woods",
      tag: "WOODS",
      boss: "queen",
      title: "Mist Queen",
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
      name: "Lab Core",
      tag: "CORE",
      boss: "titan",
      title: "Steel Titan",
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
    ...Expedition.levels,
  ];
  const forms = [
    {
      name: "Ben",
      id: 1,
      color: lime,
      skill: "Triple Strike",
      speed: 250,
      jump: 548,
      reach: 57,
      damage: 3,
      rate: 0.32,
      sfx: 10,
    },
    {
      name: "Heatblast",
      id: 4,
      color: "#ffae31",
      skill: "Fireball",
      speed: 238,
      jump: 548,
      damage: 4,
      rate: 0.39,
      sfx: 4,
    },
    {
      name: "Cannonbolt",
      id: 3,
      color: "#ffdc48",
      skill: "Armored Roll",
      speed: 225,
      jump: 550,
      damage: 8,
      rate: 0.63,
      sfx: 6,
    },
    {
      name: "Wildmutt",
      id: 2,
      color: "#ff8542",
      skill: "Claw Pounce",
      speed: 298,
      jump: 603,
      reach: 83,
      damage: 6,
      rate: 0.37,
      sfx: 12,
    },
    {
      name: "Wildvine",
      id: 5,
      color: "#6aff9c",
      skill: "Vine Whip",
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
      name: "Diamondhead",
      id: 6,
      color: "#66ffe6",
      skill: "Crystal Barrage",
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
      skill: "Speed Dash",
      speed: 365,
      jump: 532,
      damage: 7,
      rate: 0.55,
      sfx: 26,
    },
    {
      name: "Four Arms",
      id: 8,
      color: "#ff6053",
      skill: "Shockwave",
      speed: 219,
      jump: 570,
      reach: 94,
      damage: 9,
      rate: 0.59,
      sfx: 11,
    },
    {
      name: "Grey Matter",
      id: 9,
      color: "#cdf34e",
      skill: "Stun Pulse",
      speed: 273,
      jump: 580,
      damage: 4,
      rate: 0.48,
      sfx: 30,
    },
    {
      name: "Stinkfly",
      id: 10,
      color: "#daff5f",
      skill: "Goo Shot • hold ↑ to fly",
      speed: 256,
      jump: 476,
      damage: 3,
      rate: 0.32,
      sfx: 18,
    },
    {
      name: "Ripjaws",
      id: 11,
      color: "#92f9e2",
      skill: "Healing Bite",
      speed: 274,
      jump: 576,
      reach: 74,
      damage: 8,
      rate: 0.48,
      sfx: 28,
    },
    {
      name: "Upgrade",
      id: 12,
      color: "#69ff39",
      skill: "Optic Beam",
      speed: 247,
      jump: 556,
      damage: 5,
      rate: 0.48,
      sfx: 4,
    },
    {
      name: "Ghostfreak",
      id: 13,
      color: "#d297ff",
      skill: "Phase Shift",
      speed: 252,
      jump: 552,
      damage: 7,
      rate: 0.65,
      sfx: 17,
    },
  );
  const drawAlien = (ctx, id, tm, st, q, motion) =>
    id === 1
      ? paintBen(ctx, tm, st, q, undefined, motion)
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
                  : window.paintSetC)?.(ctx, id, tm, st, q, motion);
  const drawHostile = (ctx, type, ...args) =>
    (Expedition.specs[type] ? window.ExpeditionFoe : window.drawFoe)(
      ctx,
      type,
      ...args,
    );
  const specs = {
    ...Expedition.specs,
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
  const fingers = new Set(),
    held = new Set(),
    taps = new Set();
  const pressed = (...k) => k.some((x) => held.has(x) || fingers.has(x)),
    tap = (...k) => k.some((x) => taps.has(x));
  let mode = "closed",
    sel = 0,
    opt = { fx: true },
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
    surfaces,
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
    Wrist.reset();
    stage = sel = which;
    lv = terrain[stage];
    surfaces = WorldPhysics.missions(lv);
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
    FamilyTeam.start(me, stage, true, lv.blocks[0][1]);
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
    fingers.clear();
    taps.clear();
    BenAudio.duck(false);
    sound(3, 0.29);
    announce(checkpoint ? "Checkpoint" : lv.name, 1.85);
  }
  function create(type, x, id, i = 0) {
    const [w, h, max] = specs[type],
      isBoss = [
        "queen",
        "titan",
        "crusher",
        "basalt",
        "frost",
        "coil",
      ].includes(type),
      air = ["wasp", "queen", "kite", "frost"].includes(type);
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
    const pos = WorldPhysics.fit(me.x, me.y, surfaces, heroBounds(i), 13);
    if (!pos) {
      announce("Find room to transform", 1);
      return;
    }
    Object.assign(me, pos);
    Omni.cancelRoll(me);
    AlienMoves.reset(me);
    me.previous = me.form;
    me.form = i;
    me.change = Omnitrix.active ? 0.075 : 0.32;
    me.cool = Omnitrix.active ? 0.04 : Math.max(0.13, me.cool);
    me.lock = null;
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
    if (!enemy && !WorldPhysics.clearPath(surfaces, me.x, y, x, y)) return;
    shots.push({ x, y, vx, vy, r, color, damage, enemy, type, life });
  }
  function strike(e, dmg, color, source) {
    if (e.hp <= 0 || e.state === "dead") return;
    dmg += Combat.bonus(me, source);
    const before = e.hp;
    e.hp -= dmg;
    if (source !== "ally" && dmg > 0)
      Combat.hit(
        me,
        e,
        before,
        forms[me.form],
        opt.fx && opt.finishers !== false,
      );
    e.hurt = 0.115;
    if (!e.isBoss) {
      const x = e.x;
      e.x = clamp(x + sgn(x - me.x) * 10, e.left, e.right);
      resolveEnemy(e, x, e.y);
    }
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
    if (!wonAt) Combat.evade(me, burst);
    if (me.inv > 0 || me.hp <= 0 || wonAt || me.dash > 0) return;
    if (me.team.kit > 0 || FamilyTeam.intercept(me)) return;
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
  let justUnlocked = false;
  function end(win) {
    Wrist.reset();
    justUnlocked = false;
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
      justUnlocked = Omnitrix.record(progress);
      sound(23);
    } else sound(9);
    mode = win ? "win" : "fail";
    winner = 0;
    held.clear();
    fingers.clear();
    taps.clear();
    BenAudio.duck(true);
  }
  function heroBounds(i) {
    const size = WorldPhysics.body(forms[i].id);
    return {
      ...size,
      left: battle ? arena + Math.max(17, size.half) : size.half,
      right: arena + W - Math.max(size.half, 18),
      top: 79,
      stick: 2,
      step: 2,
    };
  }
  function heroStep(dt) {
    const m = me;
    const oldX = m.x,
      bounds = heroBounds(m.form);
    const prior = Omni.move(m, dt, {
      autoFire: !!opt.autoFire,
      viewLeft: cam,
      viewRight: cam + W,
      foes: foes.filter((e) =>
        WorldPhysics.clearPath(
          surfaces,
          m.x,
          m.y - bounds.height * 0.55,
          e.x,
          e.y - e.h * 0.46,
        ),
      ),
      pressed,
      tap,
      forms,
      sound,
      burst,
      shoot,
      strike,
      accent: lv.accent,
      shake: (v) => (shake = v),
      left: bounds.left,
      right: bounds.right,
    });
    const speed = m.vy;
    const contact = WorldPhysics.resolve(m, oldX, prior, surfaces, bounds);
    if (contact.floor && speed > 400) burst(m.x, m.y, lv.accent, 5, 54);
    if (contact.wall && m.dash) {
      m.dash = 0;
      burst(m.x, m.y - 18, lv.accent, 5);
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
            "DNA sample    " +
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
      boss = create(
        lv.boss,
        arena + 611,
        ["queen", "frost"].includes(lv.boss) ? 236 : 358,
      );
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
          announce("Checkpoint", 1.15);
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
  function beginMove(e, follow = "") {
    const dist = abs(me.x - e.x),
      close = dist < 185,
      high = me.y < 258;
    let act = follow;
    if (!act && e.isBoss) {
      const pool = {
        crusher: close
          ? ["shockwave", "leap", "charge"]
          : ["charge", "fan", "leap"],
        queen: high ? ["fan", "dive", "storm"] : ["dive", "storm", "fan"],
        titan: close
          ? ["shockwave", "charge", "storm"]
          : ["storm", "fan", "leap"],
        basalt: high
          ? ["leap", "shockwave", "charge"]
          : ["leap", "charge", "shockwave"],
        frost: close ? ["dive", "fan", "storm"] : ["fan", "storm", "dive"],
        coil: close
          ? ["shockwave", "charge", "fan", "storm"]
          : ["charge", "fan", "storm", "shockwave"],
      }[e.type];
      let i = (e.cycle + (e.phase === 3 ? 1 : 0)) % pool.length;
      if (pool[i] === e.last) i = (i + 1) % pool.length;
      act = pool[i];
    } else if (!act) {
      act = {
        wasp: "dart",
        pod: "dart",
        beetle: "charge",
        guard: dist < 135 ? "shockwave" : "dart",
        scorpion:
          close && abs(me.y - e.y) < 70 && e.last !== "charge"
            ? "charge"
            : "dart",
        kite: e.cycle % 2 && dist > 147 ? "fan" : "dart",
        sentry: close && abs(me.y - e.y) < 73 ? "shockwave" : "fan",
      }[e.type];
    }
    // Commit to the pattern of the current phase even if the player
    // damages the enemy halfway through its warning.
    if (!follow) e.cycle++;
    e.act = e.last = act;
    e.tier = e.phase;
    e.follow = follow;
    e.locked = false;
    e.sx = e.x;
    e.sy = e.y;
    e.tint =
      e.type === "pod"
        ? "#f6ff51"
        : e.type === "frost" || e.type === "kite"
          ? "#65eaff"
          : e.type === "coil" || e.type === "sentry"
            ? "#ffd546"
            : red;
    const wind = follow
      ? 0.63
      : e.isBoss
        ? (act === "storm" ? 1.06 : 0.86) - 0.072 * (e.tier - 1)
        : e.type === "beetle"
          ? 0.43
          : 0.65;
    state(e, "windup", wind);
    trackMove(e);
    if (e.isBoss) sound(24, 0.23);
  }
  function trackMove(e) {
    if (e.locked) return;
    const b = e.isBoss,
      dx = me.x - e.x;
    e.face = sgn(dx);
    e.speed = b ? 271 + 19 * e.tier : e.type === "scorpion" ? 266 : 230;
    const horizon = clamp(
      0.08 + (abs(dx) / e.speed) * 0.21,
      0.1,
      b ? 0.32 : 0.24,
    );
    const lead = clamp(me.vx * horizon, b ? -88 : -59, b ? 88 : 59);
    const vTime = Math.min(0.19, horizon);
    const lift = me.ground
      ? 0
      : clamp(me.vy * vTime + 650 * vTime * vTime, -54, 60);
    e.tx = clamp(
      me.x + lead,
      b ? arena + 17 : cam + 12,
      b ? arena + W - 17 : cam + W - 12,
    );
    if (e.act === "leap" || e.act === "dive")
      e.tx = clamp(e.tx, e.left, e.right);
    e.ty = clamp(me.y - (me.form === 8 ? 16 : 28) + lift, 45, 345);
    if (e.act === "charge") {
      const travel = clamp(
        abs(e.tx - e.x) + (b ? 147 : 42),
        b ? 224 : 96,
        b ? 538 : 172,
      );
      e.endX = clamp(e.x + e.face * travel, e.left, e.right);
    } else if (e.act === "dive") {
      e.endX =
        e.type === "frost" ? clamp(e.tx + e.face * 233, e.left, e.right) : e.x;
    } else if (e.act === "storm") {
      const gap = e.type === "coil" ? 123 : 148;
      const side = e.tx < arena + W / 2 ? 1 : -1;
      e.zones = [0, -1, 1, side * 2]
        .slice(0, e.tier === 3 ? 4 : 3)
        .map((n) => e.tx + n * gap)
        .filter((x) => x > arena + 11 && x < arena + W - 11);
    }
    // Subdued lines track briefly, then become solidly colored. The last
    // 450+ ms for aimed shots are fixed, leaving room to dodge the salvo.
    e.locked =
      e.dur - e.rem >=
      (e.act === "shockwave" || e.type === "beetle" ? 0 : b ? 0.22 : 0.17);
  }
  // A volley has one geometry for both warnings and real projectiles.
  function volley(e, emit) {
    const y = e.y - e.h * 0.59;
    const rays =
      e.act === "dart"
        ? 0
        : e.isBoss && (e.tier === 3 || (e.type === "frost" && e.tier >= 2))
          ? 2
          : 1;
    const spread =
      e.type === "sentry" ? 0.32 : e.type === "frost" ? 0.19 : 0.252;
    const aim = Math.atan2(e.ty - y, e.tx - e.x);
    const life = e.isBoss ? 2.45 : 1.92;
    for (let i = -rays; i <= rays; i++) {
      const a = aim + i * spread;
      emit(e.x, y, Math.cos(a) * e.speed, Math.sin(a) * e.speed, life);
    }
  }
  function wave(e, landing, emit) {
    const speed = landing ? 268 : e.isBoss ? 302 + e.tier * 26 : 244;
    const duration = landing ? 1.33 : e.isBoss ? 2.1 : 1.06;
    const x = landing ? e.tx : e.x;
    for (let d of [-1, 1]) emit(x, e.y - 14, d * speed, duration);
  }
  function landingWave(e) {
    return e.act === "leap" && (e.tier >= 2 || e.type === "basalt");
  }
  // Return the same body path used for telegraphing and hit detection.
  function arc(e, q) {
    const lift = Math.sin(Math.PI * q);
    if (e.act === "dive") {
      const edge = q < 0.5 ? e.sx : e.endX;
      return [edge + (e.tx - edge) * lift, e.sy + (354 - e.sy) * lift];
    }
    return [
      e.sx + (e.tx - e.sx) * q,
      e.sy - lift * (e.type === "basalt" ? 196 : 185),
    ];
  }
  function fire(e) {
    const b = e.isBoss;
    let dur = 0.36;
    if (e.act === "charge") {
      e.sx = e.x;
      const speed = b
        ? (e.type === "coil" ? 722 : 596) + e.tier * 30
        : e.type === "scorpion"
          ? 390
          : 310;
      dur = Math.max(0.24, abs(e.endX - e.x) / speed);
    }
    if (e.act === "dive" || e.act === "leap")
      dur = e.type === "basalt" ? 1.04 : 0.91;
    if (e.act === "storm") {
      for (const x of e.zones)
        shoot(x, 6, 0, 538, 15, e.tint, 16, true, "drop", 0.76);
    }
    if (e.act === "shockwave") {
      wave(e, false, (x, y, vx, life) =>
        shoot(
          x,
          y,
          vx,
          0,
          b ? 15 : 11,
          e.tint,
          b ? 15 : 10,
          true,
          "wave",
          life,
        ),
      );
      shake = b ? 8 : 3;
      burst(e.x, e.y, e.tint, 20, 230);
    }
    if (e.act === "fan" || e.act === "dart") {
      volley(e, (x, y, vx, vy, life) =>
        shoot(x, y, vx, vy, b ? 10 : 7, e.tint, b ? 13 : 9, true, "bolt", life),
      );
    }
    state(e, "attack", dur);
    sound(["charge", "leap", "shockwave"].includes(e.act) ? 11 : 14, 0.21);
  }
  function finishMove(e) {
    if (e.act === "leap") {
      burst(e.x, e.y, e.tint, 24, 160);
      shake = 7;
      if (landingWave(e))
        wave(e, true, (x, y, vx, life) =>
          shoot(x, y, vx, 0, 11, e.tint, 12, true, "wave", life),
        );
    }
    // A chained attack has its own explicit warning, never a silent hit.
    if (e.isBoss && !e.follow && e.tier >= 2) {
      if (e.type === "coil" && e.act === "charge")
        return beginMove(e, "shockwave");
      if (e.type === "frost" && e.act === "dive") return beginMove(e, "fan");
      if (e.type === "basalt" && e.act === "shockwave" && e.tier === 3)
        return beginMove(e, "leap");
    }
    if (e.type === "kite") {
      // Cross high above the player before changing sides, respecting patrol limits.
      e.flank = clamp(me.x + e.face * 123, e.left, e.right);
      e.flankUntil = t + 1.18;
    }
    e.cd = e.isBoss ? 1.38 - e.phase * 0.21 + (e.follow ? 0.22 : 0) : 1.51;
    e.rest = e.isBoss ? 0.52 : e.act === "charge" ? 0.25 : 0;
    state(e, "idle", e.cd);
    e.act = "";
  }
  function resolveEnemy(e, x, y) {
    const hit = WorldPhysics.resolve(e, x, y, surfaces, {
      half: e.w * 0.37,
      height: e.h * 0.87,
      oneWay: false,
      left: e.left,
      right: e.right,
    });
    if (hit.wall && !e.isBoss) e.face = -hit.wall;
  }
  function enemyStep(e, dt) {
    const ox = e.x,
      oy = e.y;
    if (e.hurt > 0) e.hurt -= dt;
    if (e.state === "dead") {
      e.rem -= dt;
      return;
    }
    const onScreen = e.x > cam + 6 && e.x < cam + W - 6;
    if (!e.isBoss && !onScreen && e.state === "windup") {
      state(e, "idle", 0.42);
      e.act = "";
      e.cd = 0.42;
    }
    if (e.x > cam + W + 90 || e.x < cam - 150) return;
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
    e.rest = Math.max(0, (e.rest || 0) - dt);
    if (e.state === "windup") {
      trackMove(e);
      if (e.rem <= 0) fire(e);
    } else if (e.state === "attack") {
      const q = clamp(1 - e.rem / e.dur, 0, 1);
      if (e.act === "charge") e.x = e.sx + (e.endX - e.sx) * q;
      if (e.act === "leap" || e.act === "dive") [e.x, e.y] = arc(e, q);
      if (e.rem <= 0) finishMove(e);
    } else if (!e.rest) {
      const aggro = b || (dist < 377 && abs(dy) < 241 && onScreen);
      let v = 0;
      if (aggro) {
        e.face = sgn(dx);
        if (e.air) {
          const flank = e.type === "kite" && e.flankUntil > t;
          const goal = e.alt + 22 * Math.sin(e.step * 2.15) - (flank ? 53 : 0);
          e.y += clamp(goal - e.y, -dt * 151, dt * 151);
          v = flank
            ? clamp((e.flank - e.x) / dt, -214, 214)
            : e.face * (dist > 255 ? 70 : dist < 131 ? -72 : 0);
        } else if (e.type !== "pod") {
          const wait = e.type === "sentry" ? 209 : b ? 240 : 84;
          v =
            e.face *
            (dist > wait
              ? b
                ? 86
                : 67
              : e.type === "sentry" && dist < 123
                ? -70
                : 0);
        }
        const canHit =
          b || (e.type === "beetle" ? dist < 175 && abs(dy) < 48 : dist < 349);
        // Neighbours cannot wind up on the same beat. An offscreen unit
        // never holds a slot or releases a stored shot as the camera returns.
        if (
          canHit &&
          e.cd <= 0 &&
          !foes.some(
            (o) => o !== e && o.state === "windup" && o.dur - o.rem < 0.44,
          )
        )
          beginMove(e);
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
    resolveEnemy(e, ox, oy);
    if (b && e.rest > 0) return;
    if (
      abs(me.x - e.x) < e.w * (e.air ? 0.3 : 0.39) + 10 &&
      me.y > e.y - e.h * 0.82 &&
      me.y - (me.form === 8 ? 29 : 51) < e.y
    ) {
      if (me.vy > 65 && me.y < e.y - e.h * 0.4 && !b) {
        strike(e, 5, lime);
        me.vy = pressed("ArrowUp", "KeyW", "KeyK") ? -475 : -382;
        me.inv = Math.max(me.inv, 0.18);
        me.y = e.y - e.h * 0.84;
        sound(1, 0.16);
        me.ground = false;
      } else damage(b ? 17 : 9, e.x);
    }
  }
  function update(dt) {
    if (mode !== "play") return;
    if (Combat.advance(me, dt, opt.fx && opt.finishers !== false)) return;
    t += dt;
    if (wonAt && t > wonAt) return end(true);
    const oldX = me.x;
    if (!wonAt) heroStep(dt);
    if (mode !== "play") return;
    if (!wonAt)
      FamilyTeam.step(me, dt, me.x / arena, battle, burst, {
        surfaces,
        foes,
        strike,
        arena: battle,
        left: 0,
        right: arena + W,
        top: 79,
        bottom: H,
        viewLeft: cam,
        viewTop: 0,
        viewRight: cam + W,
        height: H,
        vertical: 1,
      });
    for (const e of foes) enemyStep(e, dt);
    if (!wonAt) Omni.animate(me, forms[me.form], oldX, dt);
    if (!wonAt) Wrist.step(me, dt, "mutant");
    else Wrist.close();
    foes = foes.filter((e) => e.hp > 0 || e.rem > 0);
    for (const s of shots) {
      if (
        !WorldPhysics.clearPath(
          surfaces,
          s.x,
          s.y,
          s.x + dt * s.vx,
          s.y + dt * s.vy,
        )
      ) {
        s.life = 0;
        burst(s.x, s.y, s.color, 3, 40);
        continue;
      }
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
    if (i >= 3)
      return ExpeditionArt(
        c,
        i - 3,
        x,
        y,
        w,
        h,
        p,
        opt.fx ? (mode === "map" ? uiTime : t) : 0,
      );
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
      lab = stage === 2 || stage === 5;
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
        if (stage === 5) {
          for (let q = 0; q < 3; q++) {
            const xx = X + 13 + q * 12;
            stroke(xx, 12, xx + 4, 16, 1.7, light);
            stroke(xx + 4, 16, xx, 20, 1.7, light);
          }
          if (!floating && r > 0.35) rect(X + 9, 35, 4, depth - 43, "#72eaff");
        }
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
        if (stage === 3) {
          if (r > 0.43) {
            const bottom = floating ? 18 : 54 + r * 28;
            poly(
              "#ff613a",
              X + 8,
              4,
              X + 18,
              16,
              X + 16,
              24,
              X + 24,
              bottom,
              X + 13,
              22,
              X + 14,
              15,
            );
            stroke(X + 9, 5, X + 16, 16, 1, light);
          }
          if (!floating && r < 0.33)
            poly(dark, X, 0, X + 7, -9, X + 16, -6, X + 23, 0);
        } else if (stage === 4) {
          for (let q = 0; q < 3; q++) {
            const pos = X + q * 13 + 3;
            poly("#62deff", pos, 5, pos + 10, 5, pos + 3, 14 + r * 14 + q * 4);
            poly("#cdffff", pos, 5, pos + 4, 5, pos + 3, 13 + r * 14 + q * 4);
          }
        } else if (r > 0.66) {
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
      y = e.y - e.h - 15;
    const warn = "#ff6638",
      glint = "#ffda5c";
    c.save();
    if (!e.locked) c.globalAlpha *= 0.57;
    function lane(x, y, dx) {
      const d = sgn(dx),
        width = abs(dx);
      rect(x, y - 5, dx, 10, "#ff572282");
      for (let j = 18 + 8 * k; j < width - 8; j += 38) {
        const u = x + d * j;
        poly(
          glint,
          u - 4 * d,
          y - 5,
          u + 2 * d,
          y,
          u - 4 * d,
          y + 5,
          u + 1 * d,
          y + 5,
          u + 7 * d,
          y,
          u + 1 * d,
          y - 5,
        );
      }
    }
    if (e.act === "storm" || e.act === "leap" || e.act === "dive") {
      const storm = e.act === "storm";
      if (!storm) {
        c.setLineDash([5, 6]);
        c.lineDashOffset = -k * 26;
        c.beginPath();
        for (let i = 0; i <= 44; i++) {
          const [ax, ay] = arc(e, i / 44);
          c.lineTo(ax, ay - e.h * 0.41);
        }
        c.lineWidth = 3.7;
        c.strokeStyle = ink;
        c.stroke();
        c.lineWidth = 1.55;
        c.strokeStyle = glint;
        c.stroke();
        c.setLineDash([]);
      }
      if (landingWave(e))
        wave(e, true, (x, y, v, life) => lane(x, y, v * life));
      for (const a of storm ? e.zones : [e.tx]) {
        const r = storm ? 20 : e.w * (e.air ? 0.3 : 0.39);
        if (storm) {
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
      c.setLineDash([6, 5]);
      c.lineDashOffset = -22 * k;
      volley(e, (x, y, vx, vy, life) => {
        const X = x + life * vx,
          Y = y + life * vy;
        stroke(x, y, X, Y, 3.6, "#401421bd");
        stroke(x, y, X, Y, 1.45, "#ffb475");
      });
      c.setLineDash([]);
      ring(e.tx, e.ty, 5 + (1 - k) * 7, 3.6, ink);
      ring(e.tx, e.ty, 5 + (1 - k) * 7, 1.55, glint);
    } else if (e.act === "shockwave") {
      wave(e, false, (x, y, v, life) => lane(x, y, v * life));
    } else if (e.act === "charge") {
      lane(x, e.y - e.h * 0.34, e.endX - x);
    }
    c.restore();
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
    drawHostile(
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
  // Tuck the pose back from a nearby wall, then mask only overhanging art
  // (arms, tails or attack trails). The physical foot anchor stays unchanged.
  function poseOrigin(m, id, blocks) {
    const reach = [0, 23, 34, 33, 24, 27, 28, 33, 41, 14, 25, 24, 25, 27][id];
    const height = WorldPhysics.body(id).height;
    let l = -Infinity,
      r = Infinity,
      top = -Infinity;
    for (const b of blocks) {
      if (b.thin || b.y >= m.y - 1 || b.y + b.h < m.y - height - 28) continue;
      if (b.y + b.h <= m.y - height + 0.02) {
        if (b.x < m.x + reach && b.r > m.x - reach)
          top = Math.max(top, b.y + b.h);
      } else if (b.r <= m.x) l = Math.max(l, b.r);
      else if (b.x >= m.x) r = Math.min(r, b.x);
    }
    if (l > m.x - 205 || r < m.x + 205 || top > m.y - height - 27) {
      c.beginPath();
      const start = Math.max(m.x - 220, l);
      c.rect(
        start,
        Math.max(m.y - 136, top),
        Math.min(m.x + 220, r) - start,
        156,
      );
      c.clip();
    }
    return r - l < reach * 2 ? (r + l) / 2 : clamp(m.x, l + reach, r - reach);
  }
  function player(m = me, tick = t, blocks = surfaces) {
    const t = tick,
      f = forms[m.form],
      motion = m.motion;
    const st =
      m.flash > 0.07
        ? "hurt"
        : m.swing || m.dash
          ? "attack"
          : motion?.state || "idle";
    const q =
      st === "attack"
        ? clamp(1 - m.swing / (m.rate || 1), 0, 1)
        : st === "hurt"
          ? clamp(1 - m.flash / 0.25, 0, 1)
          : !m.ground
            ? motion?.airQ || 0
            : (t * 2) % 1;
    c.save();
    const x = poseOrigin(m, f.id, blocks);
    AlienDisplay.field(c, m, f, t, drawAlien);
    if (m.ground) oval(x, m.y + 1, 22, 4, "#100c1d94");
    c.translate(x, m.y);
    c.scale(m.face, 1);
    if (m.dash || (m.dodge && !m.rolling)) {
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
    if (
      m.inv > 0 &&
      !m.rolling &&
      !m.dodge &&
      !m.special &&
      Math.floor(t * 13) % 2
    )
      c.globalAlpha *= 0.58;
    if (m.change > 0) glow(0, -28, 67, lime);
    if (
      f.id === 5 &&
      !motion?.special &&
      !motion?.combo &&
      st === "attack" &&
      q > 0.16
    ) {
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
    drawAlien(c, f.id, t, st, q, motion);
    if (m.change > 0)
      ring(0, -31, 56 * (1 - m.change / 0.32), 10 * m.change, lime);
    c.restore();
  }
  function drawShot(s, tick = t) {
    const t = tick;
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
    plate(19, 17, 39, 43, Omnitrix.active ? "#754234" : "#345448", 7);
    plate(20, 18, 37, 41, f.color + "33", 7);
    if (Omnitrix.active) {
      plate(20, 62, 109, 16, "#ffdc67", 3);
      txt(
        me.extraJump ? "MASTER   /   +1 JUMP" : "MASTER   /   AIRBORNE",
        74,
        70.5,
        10.5,
        ink,
        "center",
      );
    }
    c.save();
    c.beginPath();
    c.rect(19, 17, 39, 43);
    c.clip();
    c.translate(37, 64);
    c.scale(0.65, 0.65);
    drawAlien(c, f.id, t, "idle", 0);
    c.restore();
    txt(f.name.toUpperCase(), 67, 28, 13.3, f.color, "left", "Title", 126);
    txt("" + me.hp, 210, 28, 11, me.hp <= 30 ? red : ice, "right", "Digits");
    rect(67, 39, 143, 9, "#365053");
    rect(67, 39, me.hp * 1.43, 9, me.hp < 30 ? red : lime);
    rect(67, 39, me.hp * 1.43, 2, "#ffffff6b");
    for (let j = 1; j < 10; j++) rect(66.4 + j * 14.3, 39, 1.2, 9, "#041719b7");
    rect(67, 51, 143, 3, "#456065");
    rect(67, 51, 143 * clamp(1 - me.cool / (me.rate || 1), 0, 1), 3, "#76e6ea");
    if (!Wrist.active) {
      plate(600, 15, 113, 34, ink + "ed");
      dna(618, 32, lime);
      txt(loot.filter((q) => q.i < 3 && q.got).length + "/3", 634, 33, 13);
      txt(String(score).padStart(5, "0"), 701, 33, 12, ice, "right", "Digits");
    }
    plate(719, 15, 33, 34, ink + "ed");
    rect(730, 25, 4, 14, ice);
    rect(737, 25, 4, 14, ice);
    hot(708, 5, 57, 55, pause);
    hot(17, 12, 203, 53, () => Wrist.toggle("mutant"));
    if (me.hp <= 30) {
      const v = c.createRadialGradient(W / 2, H / 2, 208, W / 2, H / 2, 420);
      v.addColorStop(0, "#fa332500");
      v.addColorStop(1, "#fa33253d");
      rect(0, 0, W, H, v);
    }
    if (boss) {
      const a = boss;
      plate(212, 382, 344, 36, ink + "f7", 8);
      txt(lv.title.toUpperCase(), 226, 394, 12, ice, "left", "Cond");
      const msg =
        a.rest > 0
          ? "ATTACK!"
          : {
              charge: "CHARGE",
              leap: "LEAP",
              fan: "BURST",
              dive: "DIVE",
              storm:
                a.type === "frost"
                  ? "BLIZZARD"
                  : a.type === "coil"
                    ? "STORM"
                    : "ACID RAIN",
              shockwave: "SHOCKWAVE",
            }[a.act];
      txt(
        (msg ? msg + "    /    " : "") + "PHASE 0" + a.phase,
        542,
        394,
        11.2,
        a.rest > 0 ? lime : msg ? "#ffb261" : lv.color,
        "right",
      );
      rect(226, 403, 316, 6, "#522d3f");
      rect(
        226,
        403,
        316 * clamp((a.hp + (a.hurt > 0 ? 4 : 0)) / a.max, 0, 1),
        6,
        "#ffe3b5",
      );
      rect(226, 403, 316 * clamp(a.hp / a.max, 0, 1), 6, red);
      if (a.rest > 0) rect(226, 414, 316 * clamp(a.rest / 0.52, 0, 1), 2, lime);
      for (let x of [0.32, 0.65]) rect(225.5 + 316 * x, 403, 2, 6, ink);
    } else {
      c.save();
      if (TouchPad.enabled) c.translate(283, 0);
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
      for (const ix of [
        Math.floor(lv.blocks.length / 2),
        lv.blocks.length - 1,
      ]) {
        const px = lv.blocks[ix][0] + 58,
          X = 29 + (142 * px) / arena;
        poly(
          respawn.x >= px ? lime : ice,
          X - 3,
          407.5,
          X,
          404,
          X + 3,
          407.5,
          X,
          411,
        );
      }
      c.restore();
      if (!TouchPad.enabled) {
        plate(585, 388, 167, 29, ink + "e6");
        dna(602, 402, lime);
        txt("Z    SWITCH ALIEN", 621, 403, 12, ice);
        txt("›", 738, 401, 20, lime, "right");
        hot(585, 388, 167, 29, () => Wrist.toggle("mutant"));
      }
    }
    if (t < showUntil && !Wrist.active) {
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
    if (mode === "play" && me.cinema) {
      Combat.draw(c, me, W, H);
      return;
    }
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
    FamilyTeam.field(c, me, cam);
    for (const e of foes) foe(e);
    for (const s of shots) drawShot(s);
    player();
    FamilyTeam.effects(c, me, cam, WorldPhysics.body(forms[me.form].id));
    Omni.reticle(c, me, t);
    for (const p of fx) {
      c.globalAlpha = 1 - p.age / p.max;
      dot(p.x, p.y, p.r, p.color);
    }
    c.restore();
    if (mode !== "choose") hud();
    if (mode === "play") {
      Combat.counter(c, me, W);
      AlienDisplay.hud(c, me, forms[me.form], W, H);
    }
    if (mode === "play" && !wonAt && t >= showUntil)
      FamilyTeam.radio(c, me, me.x - cam, me.y);
  }
  function hot(x, y, w, h, run, focus) {
    rects.push({ x, y, w, h, run, focus });
  }
  function map() {
    art(sel, 0, 0, W, H, 0.5);
    rect(0, 0, W, H, "#04151bf0");
    for (let j = 0; j < 19; j++)
      stroke(j * 64 - 63, 0, j * 64 - 256, H, 1, "#9de4b00b");
    txt("BONUS CAMPAIGN    /    LEVEL SELECT", 43, 39, 12, lime);
    txt("OPERATION MUTANT", 42, 77, 40, ice, "left", "Title");
    const page = Math.floor(sel / 3);
    for (let j = 0; j < 2; j++) {
      const x = 43 + j * 196,
        on = page === j;
      plate(x, 99, 188, 29, on ? lime : "#294446");
      txt(
        j ? "02   /   RUPTURE    ›" : "01   /   ORIGIN",
        x + 94,
        114,
        13.4,
        on ? ink : ice,
        "center",
        "Cond",
      );
      hot(x, 94, 188, 40, () => {
        sel = j * 3;
      });
    }
    txt(
      "DNA   " + Omnitrix.dna + " / 18",
      721,
      114,
      13,
      lime,
      "right",
      "Digits",
    );
    plate(633, 29, 93, 27, "#25423e");
    txt(TouchPad.enabled ? "BACK" : "ESC   BACK", 679, 43, 11.5, ice, "center");
    hot(622, 16, 115, 52, exit);
    for (let j = 0; j < 3; j++) {
      const i = page * 3 + j;
      const l = terrain[i],
        active = i === sel,
        x = 43 + 231 * j,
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
      const scale = [1.09, 0.91, 0.8, 0.84, 0.82, 0.82][i];
      c.scale(-scale, scale);
      drawHostile(c, l.boss, uiTime, active ? "move" : "idle", 0.14);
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
        "BOSS   /   " + l.title.toUpperCase(),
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
      TouchPad.enabled
        ? "Tap a mission to start."
        : "A / D   Move     W   Jump     J   Attack     L   Dodge     Z   Omnitrix",
      43,
      386,
      13.5,
      "#d3eade",
    );
    plate(566, 368, 160, 35, lime, 8);
    txt(
      TouchPad.enabled ? "PLAY   ›" : "ENTER    PLAY   ›",
      646,
      386,
      15,
      ink,
      "center",
      "Title",
    );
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
    Wrist.close();
    turn = classicOrder.indexOf(me.form);
    if (turn < 0) turn = 0;
    held.clear();
    fingers.clear();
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
    ratio = options.hd ? (TouchPad.enabled ? 2 : 2.5) : 1.5;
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
    MoveList.close();
    if (classicPick) {
      const cb = classicPick;
      classicPick = null;
      mode = "closed";
      el.hidden = true;
      held.clear();
      fingers.clear();
      taps.clear();
      cb(i);
      return;
    }
    mode = "play";
    BenAudio.duck(false);
    Wrist.activate("mutant", i);
    held.clear();
    fingers.clear();
    taps.clear();
  }
  let viewStep = 0;
  function selector() {
    if (MoveList.open)
      return MoveList.draw(
        c,
        classicOrder.map((i) => forms[i]),
        viewStep,
        hot,
        drawAlien,
        drawShot,
      );
    rect(0, 0, W, H, "#041419ed");
    const master = Omnitrix.active,
      free = Omnitrix.unlocked;
    const accent = master ? "#ffdf65" : lime;
    for (const r of [158, 166, 226, 244, 269, 273, 314, 344]) {
      ring(372, 218, r, 2, accent + "0b");
    }
    for (let j = 0; j < 72; j++) {
      let a = (tau * j) / 72,
        rx = Math.cos(a),
        ry = Math.sin(a);
      stroke(
        372 + rx * 242,
        218 + ry * 242,
        372 + rx * 262,
        218 + ry * 262,
        j % 3 ? 1.4 : 4,
        accent + "0d",
      );
    }
    txt("OMNITRIX", 43, 42, 33, ice, "left", "Title");
    plate(197, 19, 264, 44, master ? accent : "#26504a", 7);
    plate(199, 21, 260, 40, master ? "#362d20" : "#0b2427", 6);
    txt("MASTER CONTROL", 211, 35, 14.4, free ? accent : ice, "left", "Cond");
    txt(
      free ? (master ? "ACTIVE" : "ENABLE") : Omnitrix.dna + " / 9 DNA",
      446,
      35,
      13,
      accent,
      "right",
    );
    if (free) {
      txt(
        master ? "Tap to disable" : "Tap to enable",
        211,
        51,
        11.5,
        ice,
        "left",
        "Body",
      );
      plate(414, 44, 31, 12, master ? accent : "#375553", 4);
      dot(master ? 438 : 421, 50, 4.1, master ? ink : ice);
      hot(197, 12, 264, 56, () => {
        Omnitrix.toggle();
        sound(23, 0.15);
      });
    } else {
      for (let j = 0; j < 9; j++)
        plate(
          211 + j * 26.5,
          48,
          23,
          6,
          Omnitrix.dna > j ? lime : "#395958",
          2,
        );
    }
    plate(584, 23, 139, 35, "#34534a");
    txt(
      TouchPad.enabled ? "BACK TO BEN" : "0   BACK TO BEN",
      654,
      41,
      12.5,
      ice,
      "center",
    );
    hot(580, 13, 158, 54, () => choose(0));
    if (TouchPad.enabled) {
      plate(475, 23, 99, 35, "#243d3b");
      txt("CLOSE", 525, 41, 13, ice, "center");
      hot(466, 13, 112, 54, () => keyDown("Escape"));
    }
    for (let j = 0; j < 12; j++) {
      const id = classicOrder[j],
        f = forms[id],
        x = 43 + (j % 6) * 115,
        y = 77 + Math.floor(j / 6) * 132,
        on = j === turn;
      plate(x, y, 106, 123, on ? lime : "#3d625e", 8);
      plate(x + 2, y + 2, 102, 119, on ? "#2e4935" : "#112e30", 7);
      plate(x + 2, y + 2, 102, 95, f.color + (on ? "2c" : "10"), 7);
      poly(
        f.color,
        x + 79,
        y + 2,
        x + 104,
        y + 2,
        x + 104,
        y + 6,
        x + 75,
        y + 6,
      );
      ring(x + 53, y + 55, 38, 1, f.color + "36");
      glow(x + 53, y + 62, 44, f.color);
      oval(x + 53, y + 92, 30, 3, "#0313168c");
      c.save();
      c.translate(x + 52 + (id === 6 ? 6 : 0), y + 94);
      const scale = id === 8 ? 1.67 : id === 7 ? 0.96 : 1.05;
      c.scale(scale, scale);
      drawAlien(c, f.id, uiTime, on ? "move" : "idle", 0);
      c.restore();
      if (!TouchPad.enabled) {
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
      }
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
      free
        ? master
          ? (TouchPad.enabled ? "QUICK SWAP" : "C   QUICK SWAP") +
            "   /   DOUBLE JUMP   /   QUICK DODGE"
          : "ENABLE MASTER CONTROL ABOVE"
        : "FINISH THE CAMPAIGN OR COLLECT 9 DNA SAMPLES",
      723,
      362,
      12.8,
      accent,
      "right",
      "Cond",
      435,
    );
    txt(
      (TouchPad.enabled ? f.skill.replace("↑", "Jump") : f.skill) +
        "   /   " +
        (TouchPad.enabled ? "SPECIAL" : "U") +
        "   " +
        AlienMoves.moves[f.id].name,
      44,
      394,
      14,
      ice,
      "left",
      "Body",
      370,
    );
    plate(579, 377, 144, 36, lime, 6);
    txt(
      TouchPad.enabled ? "MOVE LIST" : "I   MOVE LIST",
      651,
      396,
      15,
      ink,
      "center",
      "Cond",
    );
    hot(574, 374, 155, 42, () => MoveList.begin(turn));
    txt(
      TouchPad.enabled ? "TAP TO TRANSFORM" : "ENTER    Transform",
      563,
      395,
      12.5,
      ice,
      "right",
      "Cond",
      138,
    );
  }
  function menuItems() {
    if (mode === "pause")
      return [
        ["Resume", resume],
        ["Restart from checkpoint", () => start(stage, respawn)],
        ["Level select", toMap],
        ["Main menu", exit],
      ];
    if (mode === "fail")
      return [
        ["Retry", () => start(stage, respawn)],
        ["Level select", toMap],
        ["Main menu", exit],
      ];
    return [
      [
        stage < terrain.length - 1 ? "Next level" : "Level select",
        stage < terrain.length - 1 ? () => start(stage + 1) : toMap,
      ],
      ["Play again", () => start(stage)],
      ["Main menu", exit],
    ];
  }
  function panel() {
    rect(0, 0, W, H, "#02111bbb");
    plate(227, 72, 314, 291, ink + "fa", 17);
    const win = mode === "win",
      fail = mode === "fail";
    if (win) FamilyTeam.debrief(c, me);
    txt(
      "0" + (stage + 1) + "   /   " + lv.name.toUpperCase(),
      384,
      105,
      13,
      lv.color,
      "center",
    );
    txt(
      win ? "LEVEL COMPLETE" : fail ? "TRY AGAIN" : "PAUSED",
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
            " POINTS"
        : fail
          ? "You’ll return to the last checkpoint."
          : TouchPad.enabled
            ? "Tap the Omnitrix to switch aliens"
            : "Z   Switch aliens    •    M   Toggle sound",
      384,
      177,
      12,
      ice,
      "center",
      "Body",
    );
    if (win)
      txt(
        justUnlocked
          ? "MASTER CONTROL UNLOCKED • ENABLE IT IN THE OMNITRIX"
          : Omnitrix.unlocked
            ? "DNA SAVED    " + Omnitrix.dna + " / 18"
            : "MASTER CONTROL    " + Omnitrix.dna + " / 9 DNA",
        384,
        335,
        11.4,
        lime,
        "center",
        "Cond",
        277,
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
    Wrist.close();
    mode = "pause";
    winner = 0;
    held.clear();
    fingers.clear();
    taps.clear();
    BenAudio.duck(true);
  }
  function resume() {
    mode = "play";
    held.clear();
    fingers.clear();
    taps.clear();
    BenAudio.duck(false);
  }
  function toMap() {
    mode = "map";
    BenAudio.duck(false);
    sound(2);
    held.clear();
    fingers.clear();
    taps.clear();
  }
  function exit() {
    mode = "closed";
    el.hidden = true;
    held.clear();
    fingers.clear();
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
      else sel = (sel + (side || move) + terrain.length) % terrain.length;
    } else if (mode === "play" || mode === "choose") {
      const id = shortcuts.indexOf(k.replace(/^(Digit|Numpad|Key)/, ""));
      if (mode === "choose") {
        if (MoveList.open) return MoveList.key(k, side, move);
        if (k === "KeyI") return MoveList.begin(turn);
        if (back || k === "KeyZ" || k === "Tab")
          classicPick ? choose(null) : resume();
        else if (id >= 0) choose(id);
        else if (enter) choose(classicOrder[turn]);
        else turn = (turn + side + move * 6 + 12) % 12;
      } else if (back) pause();
      else if (k === "KeyZ") Wrist.toggle("mutant");
      else if (k === "Tab") wheel();
      else if (k === "padPrev" || k === "padNext")
        Wrist.turn(k === "padPrev" ? -1 : 1);
      else if (k === "KeyC") Frontier.quick();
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
  // A touch can open an overlay before Android dispatches its synthetic
  // click. Only accept a choice if the press began on this same screen.
  let pressedMode = null;
  el.onpointerdown = () => {
    pressedMode = mode;
  };
  el.onpointercancel = () => {
    pressedMode = null;
  };
  el.onclick = (e) => {
    const fromHere = pressedMode === mode;
    pressedMode = null;
    if (fromHere || e.detail === 0) target(e)?.run();
  };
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
      padPrev: b(6) && mode === "play",
      padNext: b(7) && mode === "play",
      Tab: b(4) && mode === "play",
      KeyK: b(0) && mode === "play",
      Enter: b(0) && mode !== "play",
      KeyJ: b(2),
      KeyI: mode === "choose" && b(2),
      KeyU: mode === "play" && b(13),
      KeyL: b(5) && mode === "play",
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
    viewStep = dt;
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
      txt("LOADING…", 384, 216, 22, lime, "center", "Title");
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
  async function open(game, options, onLeave, onMute, secondSector = false) {
    opt = options;
    leave = onLeave;
    mute = onMute;
    mode = "loading";
    activePad = null;
    ratio = options.hd ? (TouchPad.enabled ? 2 : 2.5) : 1.5;
    el.width = W * ratio;
    el.height = H * ratio;
    el.hidden = false;
    el.focus();
    try {
      progress = JSON.parse(localStorage.getItem(key)) || [];
    } catch {}
    sel = secondSector
      ? 3
      : Math.max(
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
    drawHostile,
    sound,
    configure(options) {
      opt = options;
    },
    paintCampaign(ctx, hero, shots, clock, showPlayer) {
      const other = c;
      try {
        c = ctx;
        for (const s of shots) drawShot(s, clock);
        if (showPlayer)
          player(hero, clock, WorldPhysics.campaign(TProject.Global));
        Omni.reticle(c, hero, clock);
      } finally {
        c = other;
      }
    },
    quick() {
      if (mode === "play" && Omnitrix.active)
        change(me.previous ?? (me.form ? 0 : 1));
    },
    get form() {
      return me?.form ?? 0;
    },
    get watchAvailable() {
      return !!(mode === "play" && me?.hp > 0 && !wonAt);
    },
    equip(i) {
      if (mode === "play") change(i);
    },
    get finishing() {
      return !!me?.cinema;
    },
    get skill() {
      return me && AlienMoves.status(me, forms[me.form].id);
    },
    get canRoll() {
      return !!(me && me.form === 0 && me.ground);
    },
    get viewportPosition() {
      return me ? { x: (me.x - cam) / W, y: me.y / H } : null;
    },
    get dodgeReady() {
      return Omni.dodgeReady(me);
    },
    back() {
      keyDown("Escape");
    },
    touch(action, down) {
      if (action === "watch" && down && mode === "play") {
        wheel();
        return;
      }
      const code = {
        left: "ArrowLeft",
        right: "ArrowRight",
        jump: "KeyK",
        attack: "KeyJ",
        special: "KeyU",
        dodge: "KeyL",
      }[action];
      if (!code) return;
      if (!down) fingers.delete(code);
      else if (mode === "play" && !fingers.has(code)) {
        fingers.add(code);
        taps.add(code);
      }
    },
    get mode() {
      return mode;
    },
  });
})();
