/* The Tennysons keep one radio channel. Plot beats come from actual stage
   progress. Urgent assists interrupt chatter and never wait on the HUD. */
window.FamilyTeam = (() => {
  const story = [
    [
      [
        "max",
        "I found tracks by the Rust Bucket.",
        "Animo's mutants beat us here.",
      ],
      [
        "gwen",
        "Those tracks all head for the ridge.",
        "Something big is guarding the first part.",
      ],
      ["max", "Ben, you're almost there.", "I'll keep the engine running."],
    ],
    [
      [
        "gwen",
        "It's a hamster. A really big hamster.",
        "Wait for it to tire out, then hit it!",
      ],
      [
        "max",
        "That part is still transmitting.",
        "Grab it and get back to the RV!",
      ],
    ],
    [
      [
        "max",
        "I'm picking up a second signal.",
        "Head left. I'll meet you at the RV.",
      ],
      [
        "gwen",
        "I traced it to the ruins!",
        "Animo needs both parts to fire the ray.",
      ],
      ["max", "I see you, Ben!", "Bring that part straight to me."],
    ],
    [
      [
        "gwen",
        "The second signal keeps moving.",
        "I think something's carrying the part.",
      ],
      ["max", "I found claw marks on the stone.", "Keep an eye on the sky."],
      [
        "gwen",
        "That noise is coming from the cave.",
        "Grandpa, turn down the scanner!",
      ],
    ],
    [
      ["max", "That bat has the last part!", "Move when it lines up a dive."],
      [
        "gwen",
        "I've got a fix on the last part.",
        "Pick it up before that bat comes back!",
      ],
    ],
    [
      [
        "gwen",
        "I can silence the transmitter.",
        "I need both parts here at the RV.",
      ],
      ["max", "I'm rerouting power to Gwen's gear.", "Keep going left, kiddo!"],
      [
        "gwen",
        "There you are! Toss me the part.",
        "Let's shut Animo out for good.",
      ],
    ],
  ];
  const missions = [
    [
      [
        "gwen",
        "I found a strange pulse on the coast.",
        "Grab samples. I'll check the DNA.",
      ],
      [
        "max",
        "The tide washed up a metal collar.",
        "There's a receiver inside.",
      ],
      [
        "gwen",
        "Carapace is wearing one too!",
        "Break it and I can trace the signal.",
      ],
      ["gwen", "The collar went quiet.", "The next signal is in Spore Woods."],
    ],
    [
      [
        "max",
        "The spores are carrying that signal.",
        "I'll seal the air vents in the RV.",
      ],
      [
        "gwen",
        "These spores are nearly identical.",
        "Somebody grew them in a lab.",
      ],
      ["max", "The Mist Queen is spreading them.", "Watch for her dive."],
      [
        "max",
        "The air's clear again.",
        "Gwen found the lab that started this.",
      ],
    ],
    [
      [
        "gwen",
        "Animo left a trail of DNA here.",
        "I'm checking it against our samples.",
      ],
      [
        "max",
        "This lab has a backup transmitter.",
        "The cable runs right under the floor.",
      ],
      ["gwen", "Steel Titan powers the transmitter.", "Cut the connection!"],
      [
        "gwen",
        "The lab is offline, but three relays",
        "are still active. First up, the caldera.",
      ],
    ],
    [
      [
        "max",
        "The first relay runs on volcanic heat.",
        "I'll cool it down from the control room.",
      ],
      [
        "gwen",
        "The temperature just dropped.",
        "Grandpa, whatever you did, it worked!",
      ],
      [
        "max",
        "Basalt is blocking the shutoff valve.",
        "Give me an opening, Ben!",
      ],
      [
        "max",
        "One relay down. Pack a warm coat.",
        "The next one's buried in ice.",
      ],
    ],
    [
      [
        "gwen",
        "The second relay is under the fjord.",
        "I'll use a spell to mark its location.",
      ],
      [
        "max",
        "I can see the marker through the ice.",
        "Get Frostwing away from it.",
      ],
      ["gwen", "Here comes Frostwing!", "Watch the gaps in the blizzard."],
      [
        "gwen",
        "Two down! The last signal is coming",
        "from the middle of Electric City.",
      ],
    ],
    [
      [
        "max",
        "That last relay feeds on the city grid.",
        "I'll switch the hospital to backup power.",
      ],
      [
        "gwen",
        "I've isolated Animo's frequency.",
        "Ben, you can hit the relay now!",
      ],
      ["max", "Dynamo is the relay!", "Watch the floor when it charges up."],
      [
        "gwen",
        "The city's back online. No more pulse.",
        "Grandpa says you owe him a new fuse.",
      ],
    ],
  ];
  const ink = "#05181e",
    mint = "#aaff76",
    blue = "#8bdfff",
    ember = "#ffb667";
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const kitFlight = 0.52;
  function start(m, index, mutant = false, floor = 0) {
    const bossRoom = !mutant && (index === 1 || index === 4);
    m.team = {
      time: 0,
      index,
      mutant,
      bossRoom,
      back: !mutant && (index === 2 || index === 5),
      floor: mutant ? floor : index < 3 ? 1124.95 : 1123,
      lines: (mutant ? missions : story)[index],
      next: 0,
      call: null,
      shield: 0,
      shieldUsed: false,
      delivered: false,
      kit: 0,
      delay: 2.15,
    };
    window.Companions?.start(m.team);
  }
  function say(a, line, tag = "FIELD COMMS", duration = 4.25) {
    const [who, one, two] = line;
    a.call = { who, one, two, tag, age: 0, duration };
  }
  function intercept(m) {
    const a = m.team;
    if (a.shield > 0) return true;
    if (a.shieldUsed || m.hp > 60 || m.hp <= 0 || a.kit > 0) return false;
    a.shieldUsed = true;
    a.shield = 2.8;
    say(
      a,
      ["gwen", "I've got you, Ben!", "Move while the shield holds."],
      "SHIELD",
      2.8,
    );
    Frontier.sound(3, 0.25);
    return true;
  }
  function step(m, dt, progress, arena, burst, ctx) {
    const a = m.team;
    if (!a || m.hp <= 0) return;
    a.time += dt;
    a.delay -= dt;
    a.shield = Math.max(0, a.shield - dt);
    if (a.kit > 0) {
      a.kit = Math.max(0, a.kit - dt);
      if (!a.kit) {
        m.hp = Math.min(100, m.hp + 30);
        burst(m.x, m.y - 28, mint, 15, 85);
        Frontier.sound(23, 0.27);
      }
    }
    if (!a.delivered && m.hp <= 30 && !a.shield) {
      a.delivered = true;
      a.kit = 1;
      a.throwDir = m.x < (a.allies?.[1]?.x ?? m.x) ? -1 : 1;
      say(
        a,
        ["max", "Catch, kiddo!", "That should keep you on your feet."],
        "FIRST AID   +30 HP",
        3.1,
      );
      // Damage protection ends on delivery, independently of dodge recovery.
    }
    if (ctx) Companions.step(m, dt, { ...ctx, mutant: a.mutant, burst });
    // Snapshot Max's throwing hand only once, after this tick's movement.
    // The kit keeps its release point even if he changes direction or jumps.
    if (a.kit > 0 && a.kit <= kitFlight && !a.kitOrigin) {
      const max = a.allies?.[1];
      const nearby =
        max &&
        !max.regroup &&
        Math.abs(m.x - max.x) < 325 &&
        Math.abs(m.y - max.y) < 155;
      a.kitOrigin = nearby
        ? { x: max.x + 43 * a.throwDir, y: max.y - 66 }
        : { x: m.x - 48 * a.throwDir, y: m.y - 82 };
    }
    if (a.call) {
      if (!Wrist.active) a.call.age += dt;
      if (a.call.age >= a.call.duration) {
        a.call = null;
        a.delay = 1.1;
      }
    }
    if (a.call || a.delay > 0 || Wrist.active) return;
    if (!a.mutant && !a.hinted) {
      const trapped =
        (a.index === 0 && m.x > 7480 && m.x < 8480 && m.y > 1280) ||
        (a.index === 3 && m.x > 4800 && m.x < 5520 && m.y > 1380) ||
        (a.index === 5 && m.x > 4340 && m.x < 4810 && m.y > 1380);
      if (trapped) {
        say(
          a,
          [
            "max",
            "There's a lift on your left, Ben.",
            "Ride it up to the higher path.",
          ],
          "ROUTE UPDATE",
        );
        a.hinted = true;
        return;
      }
    }
    const cue = a.bossRoom
      ? arena
        ? 1
        : 0
      : a.mutant
        ? arena
          ? 2
          : progress >= 0.46
            ? 1
            : 0
        : progress >= 0.9
          ? 2
          : progress >= 0.45
            ? 1
            : 0;
    if (a.next <= cue) {
      say(a, a.lines[cue]);
      a.next = cue + 1;
    }
  }
  function ring(c, x, y, r, col, w) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function spark(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.fillStyle = "#52caff79";
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#eeffff";
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-r * 0.26, 0);
      c.lineTo(0, r * 1.35);
      c.lineTo(r * 0.26, 0);
      c.fill();
      c.rotate(Math.PI * 0.5);
    }
    c.restore();
  }
  function actor(c, a, who, x, y, facing = 1, b = null) {
    const talk = a.call?.who === who;
    const act =
      who === "max"
        ? a.kit > 0
          ? (1 - a.kit) / (2 * (1 - kitFlight))
          : 0
        : a.shield > 0
          ? clamp((2.8 - a.shield) / 1.05)
          : talk && !b
            ? clamp((a.call.age - 0.28) / 1.5)
            : 0;
    c.save();
    c.translate(x, y);
    c.scale(facing, 1);
    if (!b || b.ground) {
      c.fillStyle = "#09182e61";
      c.beginPath();
      c.ellipse(0, 0, who === "max" ? 23 : 15, 3, 0, 0, Math.PI * 2);
      c.fill();
    }
    paintFamilyFull(
      c,
      who,
      a.time,
      talk && a.call.age < a.call.duration - 0.35,
      act,
      b?.motion,
    );
    if (who === "gwen" && act > 0.46 && act < 0.75 && a.shield > 0)
      spark(c, 24, -43, 7 * Math.sin((Math.PI * (act - 0.46)) / 0.29));
    c.restore();
  }
  function field(c, m, left) {
    const t = m.team;
    if (!t?.allies) return;
    for (const b of t.allies) {
      if (b.x == null || b.regroup || b.x < left - 78 || b.x > left + 845)
        continue;
      c.save();
      if (b.appear > 0) c.globalAlpha *= clamp(1 - b.appear / 0.26);
      if (Math.abs(b.x - m.x) < 33 && Math.abs(b.y - m.y) < 60)
        c.globalAlpha *= 0.62;
      actor(c, t, b.who, b.x, b.y - 1, b.face, b);
      c.restore();
    }
    for (const p of t.bolts) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(Math.atan2(p.vy, p.vx));
      const color = p.b.color;
      c.lineCap = "round";
      for (const w of [8, 4, 1.6]) {
        c.strokeStyle = w === 8 ? color + "55" : w === 4 ? color : "#fffce9";
        c.beginPath();
        c.moveTo(-Math.min(p.age * 530, p.g ? 15 : 23), 0);
        c.lineTo(2, 0);
        c.lineWidth = w;
        c.stroke();
      }
      if (p.g) {
        ring(c, 0, 0, 6 + Math.sin(p.age * 25), color, 1.4);
        spark(c, 0, 0, 5);
      }
      c.restore();
    }
  }
  function effects(c, m, left, size) {
    const a = m.team;
    if (!a || (!a.shield && !a.kit)) return;
    const x = m.x,
      y = m.y - size.height * 0.52;
    c.save();
    if (a.shield) {
      const q = 2.8 - a.shield,
        r = Math.max(30, size.height * 0.65) * (0.95 + 0.05 * Math.sin(q * 8));
      const gw = a.allies?.[0],
        g = gw?.x;
      if (
        gw &&
        !gw.regroup &&
        left < g + 35 &&
        q > 0.48 &&
        q < 0.77 &&
        Math.abs(g - x) < 245 &&
        Math.abs(m.y - gw.y) < 110
      ) {
        const follow = (q - 0.48) / 0.29;
        const origin = g + (x < g ? -24 : 24);
        spark(
          c,
          origin + (x - origin) * follow,
          (gw.y - 44) * (1 - follow) +
            y * follow -
            11 * Math.sin(follow * Math.PI),
          6,
        );
      }
      c.globalAlpha = clamp(a.shield * 4);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = "#42bbff22";
      c.fill();
      ring(c, x, y, r, blue, 1.5);
      c.setLineDash([r * 0.52, r * 0.26]);
      c.lineDashOffset = q * 30;
      ring(c, x, y, r - 4, "#75baffbd", 2);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + q * 2.2;
        spark(c, x + Math.cos(angle) * r, y + Math.sin(angle) * r, 3.4);
      }
    } else if (a.kit <= kitFlight && a.kitOrigin) {
      const q = 1 - a.kit / kitFlight,
        { x: sx, y: sy } = a.kitOrigin;
      c.translate(
        sx + (x - sx) * q,
        sy + (y - sy) * q - 29 * Math.sin(q * Math.PI),
      );
      c.rotate(0.34 * Math.sin(q * Math.PI * 2));
      c.fillStyle = ink;
      c.fillRect(-7, -5.5, 14, 11);
      c.fillStyle = "white";
      c.fillRect(-6, -4.5, 12, 9);
      c.fillStyle = "#14a456";
      c.fillRect(-3, -1, 6, 2);
      c.fillRect(-1, -3, 2, 6);
    }
    c.restore();
  }
  function card(c, a, d, x, y, width, scale = 1, remote = false) {
    const g = d.who === "gwen",
      accent = g ? blue : ember;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    const w = width / scale;
    c.beginPath();
    c.moveTo(8, 0);
    c.lineTo(w, 0);
    c.lineTo(w, 47);
    c.lineTo(w - 9, 56);
    c.lineTo(0, 56);
    c.lineTo(0, 8);
    c.closePath();
    c.fillStyle = "#05181ef5";
    c.fill();
    c.strokeStyle = accent + "95";
    c.lineWidth = 0.85;
    c.stroke();
    c.clip();
    c.fillStyle = g ? "#214a68" : "#673337";
    c.fillRect(0, 0, 56, 56);
    c.save();
    if (remote && (g ? a.shield > 1.66 : a.kit > 0)) {
      c.beginPath();
      c.rect(0, 0, 55, 56);
      c.clip();
      c.translate(g ? 20 : 17, 56);
      c.scale(g ? 0.88 : 0.64, g ? 0.88 : 0.64);
      actor(c, a, d.who, 0, 0);
    } else {
      c.scale(56 / 120, 56 / 120);
      paintFamily(c, d.who, a.time, d.age < d.duration - 0.35);
    }
    c.restore();
    c.fillStyle = accent;
    c.fillRect(55, 0, 1.6, 56);
    c.font = "11px Cond, sans-serif";
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillText(g ? "GWEN" : "GRANDPA MAX", 65, 14);
    c.textAlign = "right";
    c.fillText(d.tag, w - 12, 14);
    c.textAlign = "left";
    c.font = "13px Body, sans-serif";
    c.fillStyle = "#f3ffff";
    c.fillText(d.one, 65, 31, w - 76);
    c.fillText(d.two, 65, 47, w - 76);
    c.fillStyle = accent;
    c.fillRect(57, 54, (w - 57) * (1 - clamp(d.age / d.duration)), 2);
    c.restore();
  }
  function radio(c, m, sx, sy) {
    const a = m.team,
      d = a?.call;
    if (!d || Wrist.active) return;
    const width = a.mutant ? 768 : 600,
      w = a.mutant ? 356 : 316;
    const y = a.bossRoom ? 77 : a.mutant ? 69 : 57;
    const scale = a.mutant ? 1.12 : 1;
    // Project the allies using the same camera offset as Ben. Include the
    // extra reach of arms and hair, and give Ben priority when both edges fill.
    const center = (width - w) * 0.5,
      right = width - w - 11;
    const risk = (left) => {
      const overlap = (x, feet, r, h) =>
        clamp((Math.min(x - left, left + w - x) + r) / 16) *
        clamp(Math.min(feet - y + 10, y + 56 * scale + h - feet) / 16);
      let score = 3 * overlap(sx, sy, 46, 90);
      for (const b of a.allies || []) {
        if (b.x == null || b.regroup) continue;
        score += overlap(
          sx + b.x - m.x,
          sy + b.y - m.y,
          b.half + 32,
          b.height + 18,
        );
      }
      return score;
    };
    let x = center,
      blocked = risk(center);
    if (blocked > 0) {
      const leftRisk = risk(11),
        rightRisk = risk(right);
      const preferLeft =
        leftRisk === rightRisk ? sx > width * 0.5 : leftRisk < rightRisk;
      if (Math.min(leftRisk, rightRisk) <= blocked) {
        x = preferLeft ? 11 : right;
        blocked = preferLeft ? leftRisk : rightRisk;
      }
    }
    c.save();
    const fade = clamp(Math.min(d.age, d.duration - d.age) * 7);
    c.globalAlpha *= fade * (1 - 0.86 * clamp(blocked));
    card(
      c,
      a,
      d,
      x,
      y - 5 * (1 - fade),
      w,
      scale,
      !a.allies || a.allies[d.who === "gwen" ? 0 : 1].regroup > 0,
    );
    c.restore();
  }
  function debrief(c, m) {
    const a = m.team,
      [who, one, two] = a.lines[3];
    card(
      c,
      a,
      { who, one, two, tag: "MISSION REPORT", age: 1, duration: Infinity },
      227,
      9,
      314,
    );
  }
  return { start, intercept, step, field, effects, radio, debrief };
})();
