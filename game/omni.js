/* Both campaigns share input buffering, locomotion, targeting, strikes,
   projectiles, flight and attack timing. Map contacts are resolved by each world. */
window.Omni = (() => {
  const { abs } = Math,
    clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  function closest(foes, x, y, dir, range, dh, previous) {
    let target = null,
      best = Infinity;
    for (const e of foes) {
      if (e.hp <= 0 || e.hidden) continue;
      const dx = (e.x - x) * dir,
        dy = e.y - e.h * 0.48 - y;
      if (dx < -e.w * 0.4 || dx > range || abs(dy) > dh) continue;
      let rank = Math.max(0, dx) + abs(dy) * 0.63 - (previous === e ? 30 : 0);
      if (rank < best) {
        best = rank;
        target = e;
      }
    }
    return target;
  }
  function attack(me, f, ctx) {
    const { foes, shoot, strike, sound, shake } = ctx;
    const m = me,
      x = m.x,
      d = m.face,
      y = m.y - (f.id === 9 ? 18 : f.id === 12 ? 53 : 34);
    const aim = me.lock;
    const muzzle = f.id === 6 ? 40 : f.id === 4 ? 34 : 19;
    const lead = aim ? Math.min(0.22, abs(aim.x - x) / 780) : 0;
    const launch = aim
      ? Math.min(muzzle, Math.max(0, (aim.x - x) * d * 0.54))
      : muzzle;
    const ang = aim
      ? Math.atan2(
          aim.y - aim.h * 0.46 - y + clamp((aim.aimY || 0) * lead, -36, 36),
          Math.max(
            2,
            (aim.x - x + clamp((aim.aimX || 0) * lead, -29, 29)) * d - launch,
          ),
        )
      : 0;
    function shot(speed, angle, r, type, life = 1.05) {
      shoot(
        x + d * launch,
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
          shake(4);
        }
        if (f.id === 2) m.vx = 335 * d;
        for (const e of foes) {
          if (e.hp <= 0 || e.hidden) continue;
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
  function move(me, dt, ctx) {
    const { foes, pressed, tap, forms, sound, burst, accent, strike } = ctx;
    const m = me,
      f = forms[m.form],
      go = +pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
    if (go && !m.swing && !m.dash && m.flash < 0.15) m.face = go;
    m.lock = null;
    if ([4, 6, 9, 10, 12].includes(f.id)) {
      const origin = m.y - (f.id === 9 ? 18 : f.id === 12 ? 53 : 34);
      const pick = (dir) =>
        closest(foes, m.x, origin, dir, 540, 278, m.lastTarget);
      m.lock = pick(m.face);
      if (
        !m.lock &&
        (!go || ctx.strafe) &&
        (pressed("KeyJ", "Space") || m.buffer > 0 || m.swing)
      ) {
        m.lock = pick(-m.face);
        if (m.lock) m.face *= -1;
      }
    }
    m.lastTarget = m.lock;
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
      burst(m.x, m.y, accent, 5, 50);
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
    if (tap("KeyJ", "Space")) m.buffer = Math.max(0.14, m.change + 0.04);
    m.buffer = (m.buffer || 0) - dt;
    if (m.swing && !m.fired && m.swing <= m.rate * 0.7) {
      attack(m, f, ctx);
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
      if (go && !m.swing && !m.lock) m.face = go;
      const v = f.speed * go;
      m.vx += clamp(v - m.vx, -dt * 2500, dt * 2500);
    }
    m.x = clamp(m.x + m.vx * dt, ctx.left, ctx.right);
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
    m.y += m.vy * dt * (ctx.vertical || 1);
    return prior;
  }
  function reticle(c, m, time) {
    const e = m.lock;
    if (!e || e.hp <= 0 || e.hidden) return;
    const r = Math.min(23, Math.max(12, e.w * 0.26)) + Math.sin(time * 6) * 1.1;
    c.save();
    c.translate(e.x, e.y - e.h * 0.46);
    c.lineCap = "round";
    c.beginPath();
    for (let j = 0; j < 4; j++) {
      const a = Math.PI / 4;
      c.moveTo(Math.cos(a - 0.43) * r, Math.sin(a - 0.43) * r);
      c.arc(0, 0, r, a - 0.43, a + 0.43);
      c.moveTo(0, -r - 3);
      c.lineTo(0, -r + 1);
      c.rotate(Math.PI / 2);
    }
    c.strokeStyle = "#102126eb";
    c.lineWidth = 3.1;
    c.stroke();
    c.strokeStyle = "#d5ff48";
    c.lineWidth = 1.45;
    c.stroke();
    c.restore();
  }
  return { move, reticle };
})();
