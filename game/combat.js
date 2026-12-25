// One combat timeline for both engines. Only a confirmed player hit can
// start a cut-in. The replay never writes back poses, health or positions.
window.Combat = (() => {
  "use strict";
  const { min, max, sin, cos, PI } = Math;
  const unit = (x) => min(1, max(0, x)),
    smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x));
  const moves = [
    "",
    "RISING STRIKE",
    "FANG BREAKER",
    "METEOR ROLL",
    "SOLAR FLARE",
    "VINE CRUSH",
    "CRYSTAL STORM",
    "FLASH RUSH",
    "QUAKE FIST",
    "STATIC SURGE",
    "VENOM BURST",
    "TIDAL BITE",
    "OVERDRIVE",
    "PHANTOM RUSH",
  ];
  // Only an actual incoming hit in the opening frames of the evade qualifies.
  function evade(m, burst) {
    if (!(m.precision > 0 && m.dodge > 0 && m.inv > 0 && m.hp > 0))
      return false;
    m.precision = 0;
    m.counterTime = 1.35;
    burst(m.x, m.y - 30, "#74edff", 9, 130);
    Frontier.sound(30, 0.17);
    return true;
  }
  function bonus(m, source) {
    return source !== "ally" && m.counterTime > 0 ? 3 : 0;
  }
  function hit(m, e, before, f, fx) {
    if (!(before > e.hp) || m.hp <= 0) return;
    const counter = m.counterTime > 0;
    m.counterTime = 0;
    m.streak = (m.hitTime ? m.streak || 0 : 0) + 1;
    m.hitTime = 1.55;
    m.hitFlash = 0.16;
    m.lastHit = e;
    if (
      e.hp > 0 ||
      !fx ||
      window.Wrist?.active ||
      e.type === "runner" ||
      m.cinema
    )
      return;
    const boss = !!e.isBoss;
    // Routine auto-fire kills should not repeatedly stop a platforming run.
    if (
      !boss &&
      (m.finishCooldown > 0 ||
        m.autoAttack ||
        (m.didFinish && m.streak < 2 && !counter && m.combo !== 3 && !m.dash))
    )
      return;
    const id = f.id,
      style = [4, 6, 9, 10, 12].includes(id)
        ? "energy"
        : [2, 3, 7, 13].includes(id)
          ? "rush"
          : "melee";
    m.didFinish = true;
    m.finishCooldown = 8;
    m.cinema = {
      id,
      style,
      boss,
      color: f.color,
      q: 0,
      dir: Math.sign(e.x - m.x) || m.face || 1,
      kind: e.kind,
      type: e.type,
      air: e.air,
      h: e.h,
      span: boss ? 1.14 : 0.83,
    };
  }
  function advance(m, dt, fx) {
    const a = m?.cinema;
    if (!a) return false;
    const p = a.q;
    a.q += dt / a.span;
    if (!fx || a.q >= 1) {
      m.cinema = null;
      return false;
    }
    if (p < 0.21 && a.q >= 0.21) Frontier.sound(4, 0.18);
    if (p < 0.46 && a.q >= 0.46) Frontier.sound(11, a.boss ? 0.5 : 0.33);
    return true;
  }
  function counter(c, m, w) {
    if (m.counterTime > 0) {
      c.save();
      c.translate(w - 16, w === 600 ? 124 : 135);
      c.font = "15px Cond";
      c.textAlign = "right";
      c.lineJoin = "round";
      c.strokeStyle = "#081825";
      c.lineWidth = 4;
      c.fillStyle = "#84fbff";
      const label = m.counterTime > 0.91 ? "PERFECT DODGE" : "COUNTER READY";
      c.strokeText(label, 0, 0);
      c.fillText(label, 0, 0);
      c.fillRect(-78, 5, (78 * m.counterTime) / 1.35, 2.6);
      c.restore();
    }
    if (!m.hitTime || m.streak < 3) return;
    c.save();
    c.globalAlpha = unit(m.hitTime * 4);
    c.translate(w - 15, w === 600 ? 97 : 109);
    const s = 1 + (m.hitFlash || 0) * 0.65;
    c.scale(s, s);
    c.transform(1, 0, -0.14, 1, 0, 0);
    c.textAlign = "right";
    c.font = "16px Cond";
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = "#071629";
    c.fillStyle = "#ecffbe";
    c.strokeText("HITS", 0, 0);
    c.fillText("HITS", 0, 0);
    c.fillStyle = "#c5ff32";
    c.font = "28px Title";
    c.strokeText(m.streak, -32, 1);
    c.fillText(m.streak, -32, 1);
    c.restore();
  }
  function ray(c, x, y, tx, ty, p, color, width) {
    if (p <= 0 || p >= 1.55) return;
    const line = (u) => [x + (tx - x) * unit(u), y + (ty - y) * unit(u)];
    c.save();
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(...line((p - 0.5) * 0.96));
    c.lineTo(...line(p));
    for (const [k, ink] of [
      [2.3, color + "42"],
      [1, color],
      [0.36, "#ffffea"],
    ]) {
      c.lineWidth = k * width;
      c.strokeStyle = ink;
      c.stroke();
    }
    c.restore();
  }
  function foe(c, a, t, k) {
    const kind = a.kind;
    c.save();
    if (kind === "hamsterBoss") {
      c.scale(1.24, 1.24);
      paintHamster(c, t, k ? "AGONIZE" : "STAND", k, 3);
    } else if (kind === "batBoss") {
      c.translate(-27, -91);
      c.scale(1.64, 1.64);
      paintBat(c, t, k ? "AGONIZE" : "STAND", k, 3);
    } else if (kind && ClassicWildlife.types.includes(kind)) {
      c.translate(0, a.air ? -83 : -54);
      c.scale(2.18, 2.18);
      ClassicWildlife.draw(c, kind, t, k ? "DIE" : "STAND", k * 0.58);
    } else if (a.type !== "minion" && a.type !== "boss") {
      const size = min(2.6, (a.boss ? 174 : 112) / max(30, a.h));
      c.translate(0, a.air ? -29 : 0);
      c.scale(-size, size);
      Frontier.drawHostile(c, a.type, t, k ? "hurt" : "idle", k);
    }
    c.restore();
  }
  function draw(c, m, w, h, background) {
    const a = m.cinema,
      p = a.q,
      dir = a.dir,
      boss = a.boss,
      energy = a.style === "energy",
      rush = a.style === "rush";
    // Hold the attacking pose for three to six ticks while the ink keeps moving.
    const wind = smooth(p / 0.46),
      flight = smooth((p - 0.53) / 0.47),
      kick = unit((p - 0.46) / 0.08) * (1 - smooth((p - 0.54) / 0.22));
    const t = 2 + min(p, 0.46) + max(0, p - 0.56),
      lift = sin(PI * flight);
    const zoom =
      (h / 400) * (0.89 + 0.15 * wind + 0.052 * kick - 0.07 * flight);
    const dx = w * 0.5 + dir * (kick * 5 * sin(p * 112) - 18 * wind),
      dy = h * 0.5 + kick * 3 * cos(107 * p);
    const x = 90,
      y = 4,
      feet = 85,
      focus = x + (boss ? 65 : 48);
    c.save();
    if (w === 600) {
      c.fillStyle = "#142240";
      c.fillRect(0, 0, w, h);
      if (background)
        c.drawImage(background, -0.09 * w, -0.09 * h, w * 1.18, h * 1.18);
    }
    const wash = c.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, "#060b1bfd");
    wash.addColorStop(0.53, "#0b193888");
    wash.addColorStop(0.75, "#081e30dc");
    wash.addColorStop(1, "#040b17");
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(dx, dy);
    c.scale(dir * zoom, zoom);
    const glow = c.createRadialGradient(x, y, 7, x, y, 285);
    glow.addColorStop(0, a.color + "b9");
    glow.addColorStop(0.5, a.color + "26");
    glow.addColorStop(1, a.color + "00");
    c.fillStyle = glow;
    c.fillRect(-480, -300, 960, 600);
    c.fillStyle = "#0b1526d9";
    c.fillRect(-500, feet - 19, 1000, 220);
    for (let i = 0; i < 28; i++) {
      const left = ((854 + i * 119 - p * 225) % 910) - 454;
      c.fillStyle = i % 3 ? a.color + "2d" : "#a4deff2e";
      c.fillRect(left, feet - 19 + ((i * 59) % 85), 22 + i * 4, 1 + (i % 2));
    }
    const shadow = (px, py, width) => {
      c.fillStyle = "#030818a0";
      c.beginPath();
      c.ellipse(px, py, width, 7, 0, 0, 2 * PI);
      c.fill();
    };
    const recoil = (boss ? 62 : 150) * flight;
    shadow(focus + recoil, feet, 54);
    c.save();
    c.translate(focus + recoil, feet - lift * (boss ? 26 : 66));
    c.rotate(flight * (boss ? 0.21 : 1.17));
    foe(c, a, t, unit((p - 0.46) / 0.54));
    c.restore();
    // Gwen's leap and Max's grounded shot converge at the same moment.
    for (const gwen of [false, true]) {
      const who = gwen ? "gwen" : "max",
        z = gwen ? 1.92 : 1.69;
      const ax = (gwen ? -157 : -246) + 15 * wind,
        ay =
          feet - (gwen ? 8 : 15) - (gwen ? sin(PI * unit(p * 1.09)) * 75 : 0);
      const motion = {
        state: gwen ? (p < 0.45 ? "jump" : "fall") : "idle",
        phase: 0,
        speed: 0,
        attack: unit(p * (gwen ? 1.47 : 1.95)),
        aim: gwen ? 0.29 : 0.066,
      };
      shadow(ax, feet - (gwen ? 8 : 15), gwen ? 30 : 39);
      c.save();
      c.translate(ax, ay);
      c.scale(z, z);
      paintFamilyFull(c, who, t, false, 0, motion);
      c.restore();
      const tip = familyMuzzle(who, motion),
        start = gwen ? 0.333 : 0.25;
      ray(
        c,
        ax + z * tip.x,
        ay + z * tip.y,
        x,
        y,
        (p - start) / (0.46 - start),
        gwen ? "#46ddff" : "#ffaf32",
        gwen ? 7 : 4,
      );
    }
    const dash = smooth((p - 0.19) / 0.27);
    // Match each rig's extended limb to the same point of impact.
    const reach = { 2: 109, 13: 78, 3: 22, 7: 36, 8: 33, 11: 23 }[a.id] || 0;
    const bx =
      -81 +
      dash * ((energy ? 68 : rush ? 151 : 101) - reach) +
      flight * (rush ? 98 : -12);
    const by =
      feet - (a.id === 9 ? 44 : 0) - (rush ? sin(PI * unit(p * 1.14)) * 18 : 0);
    const size = a.id === 1 ? 2.39 : a.id === 8 ? 1.86 : 2.09;
    const strike = 0.34 * dash + 0.66 * flight;
    const motion = {
      state: "idle",
      ground: true,
      speed: 0,
      phase: 0,
      combo: a.id === 1 ? 3 : 0,
      alert: true,
      landing: 0,
      hp: 100,
    };
    shadow(bx, feet, 51);
    for (let i = rush ? 3 : 1; i >= 0; i--) {
      if (i && (dash < 0.03 || flight > 0.72)) continue;
      c.save();
      c.translate(bx - i * (rush ? 31 : 17), by);
      c.scale(size, size);
      if (i) c.globalAlpha = (0.25 / i) * unit((0.76 - p) * 4);
      Frontier.drawAlien(c, a.id, t, "attack", strike, motion);
      c.restore();
    }
    if (energy)
      ray(
        c,
        bx + (a.id === 12 ? 24 : a.id === 4 ? 87 : 45),
        by - (a.id === 12 ? 108 : a.id === 9 ? 40 : a.id === 4 ? 61 : 73),
        x,
        y,
        (p - 0.29) / 0.17,
        a.color,
        15,
      );
    c.restore();
    // Leave both allies' faces visible under the long horizontal rush lines.
    c.save();
    if (rush) {
      c.beginPath();
      c.rect(0, 0, w, h);
      const gx = dx + dir * zoom * (-157 + 15 * wind);
      const gy = dy + zoom * (feet - 8 - sin(PI * unit(p * 1.09)) * 75 - 98);
      c.moveTo(gx + zoom * 22, gy);
      c.arc(gx, gy, zoom * 22, 0, PI * 2);
      c.clip("evenodd");
    }
    ImpactArt.draw(c, {
      w,
      h,
      x: dx + dir * x * zoom,
      y: dy + y * zoom,
      dir,
      progress: p,
      style: a.style,
      boss,
      color: a.color,
    });
    c.restore();
    const opacity = smooth((p - 0.035) / 0.18) * smooth((1 - p) / 0.19);
    c.globalAlpha = opacity;
    c.translate(dir > 0 ? w - 26 : 26, h * 0.828 + (1 - opacity) * 13);
    c.transform(1, 0, -0.145, 1, 0, 0);
    c.textAlign = dir > 0 ? "right" : "left";
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.strokeStyle = "#040e1b";
    const title = (name, font, ink, offset) => {
      c.font = font;
      c.fillStyle = ink;
      c.strokeText(name, 0, offset);
      c.fillText(name, 0, offset);
    };
    title(boss ? "BOSS FINISH" : "TEAM FINISH", "14px Cond", a.color, -29);
    title(moves[a.id], "30px Title", "#f6ffef", 0);
    c.restore();
  }
  return { hit, advance, draw, counter, evade, bonus };
})();
