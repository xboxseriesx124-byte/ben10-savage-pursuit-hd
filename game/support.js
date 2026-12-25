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
  function step(m, dt, progress, arena, burst) {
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
      a.throwDir = m.x < positions(a)[0] ? -1 : 1;
      say(
        a,
        ["max", "Catch, kiddo!", "That should keep you on your feet."],
        "FIRST AID   +30 HP",
        3.1,
      );
      // Damage protection ends on delivery, independently of dodge recovery.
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
  function actor(c, a, who, x, y, facing = 1) {
    const talk = a.call?.who === who;
    const act =
      who === "max"
        ? a.kit > 0
          ? (1 - a.kit) / 0.96
          : 0
        : a.shield > 0
          ? clamp((2.8 - a.shield) / 1.05)
          : talk
            ? clamp((a.call.age - 0.28) / 1.5)
            : 0;
    c.save();
    c.translate(x, y);
    c.scale(facing, 1);
    c.fillStyle = "#09182e61";
    c.beginPath();
    c.ellipse(0, 0, who === "max" ? 23 : 15, 3, 0, 0, Math.PI * 2);
    c.fill();
    paintFamilyFull(
      c,
      who,
      a.time,
      talk && a.call.age < a.call.duration - 0.35,
      act,
    );
    if (who === "gwen" && act > 0.46 && act < 0.75 && a.shield > 0)
      spark(c, 24, -43, 7 * Math.sin((Math.PI * (act - 0.46)) / 0.29));
    c.restore();
  }
  function positions(a) {
    // Leave the lower left clear for the touchscreen Omnitrix and swap button.
    if (window.TouchPad?.enabled) return a.mutant ? [237, 157] : [245, 168];
    return a.mutant ? [29, 138] : [38, 164];
  }
  function field(c, m, left) {
    const a = m.team;
    if (!a || a.bossRoom || left > 306) return;
    const [max, gwen] = positions(a);
    actor(
      c,
      a,
      "max",
      max,
      a.floor - 1,
      a.kit > 0 ? a.throwDir : m.x < max ? -1 : 1,
    );
    actor(c, a, "gwen", gwen, a.floor - 1, m.x < gwen ? -1 : 1);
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
      const g = positions(a)[1];
      if (
        !a.bossRoom &&
        left < g + 35 &&
        q > 0.48 &&
        q < 0.77 &&
        Math.abs(g - x) < 245 &&
        Math.abs(m.y - a.floor) < 110
      ) {
        const follow = (q - 0.48) / 0.29;
        const origin = g + (x < g ? -24 : 24);
        spark(
          c,
          origin + (x - origin) * follow,
          (a.floor - 44) * (1 - follow) +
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
    } else if (a.kit <= 0.52) {
      const q = 1 - a.kit / 0.52,
        home = positions(a)[0];
      const atBase =
        !a.bossRoom && left < home + 44 && Math.abs(m.y - a.floor) < 106;
      const sx = atBase ? home + 43 * a.throwDir : x - 48,
        sy = atBase ? a.floor - 66 : y - 54;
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
    const danger = sy < y + 135;
    const x = danger
      ? sx < width * 0.5
        ? width - w - 11
        : 11
      : (width - w) * 0.5;
    c.save();
    c.globalAlpha = clamp(Math.min(d.age, d.duration - d.age) * 7);
    if (danger && sx > x - 29 && sx < x + w + 29) c.globalAlpha *= 0.16;
    card(
      c,
      a,
      d,
      x,
      y - 5 * (1 - c.globalAlpha),
      w,
      a.mutant ? 1.12 : 1,
      a.bossRoom || m.x - sx > positions(a)[d.who === "gwen" ? 1 : 0] - 18,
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
