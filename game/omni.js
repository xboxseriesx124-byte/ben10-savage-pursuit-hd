/* Both campaigns share input buffering, locomotion, targeting, strikes,
   projectiles, flight and attack timing. Map contacts are resolved by each world. */
window.Omni = (() => {
  const { abs } = Math,
    clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const rollDuration = 0.38,
    dodgeDuration = 0.15,
    dodgeCooldown = 0.78;
  // Firing speed and muzzle height vary between forms. Use the same values
  // for the lead calculation, visual lock and the projectile itself.
  const guns = {
    4: { speed: 490, height: 34, offset: 34, radius: 9, type: "fire" },
    6: { speed: 535, height: 34, offset: 40, radius: 5, type: "shard" },
    9: { speed: 436, height: 18, offset: 19, radius: 8, type: "shock" },
    10: { speed: 440, height: 34, offset: 19, radius: 8, type: "goo" },
    12: { speed: 940, height: 53, offset: 19, radius: 5, type: "ray" },
  };
  const unavailable = (e) => e.hp <= 0 || e.hidden;
  function acquire(m, gun, ctx, firing, dt) {
    const previous = m.lock;
    m.lock = null;
    if (!gun) return;
    const y = m.y - gun.height;
    let best = Infinity;
    for (const e of ctx.foes) {
      if (
        unavailable(e) ||
        e.x + e.w * 0.5 < ctx.viewLeft ||
        e.x - e.w * 0.5 > ctx.viewRight
      )
        continue;
      const dx = e.x - m.x,
        dy = abs(e.y - e.h * 0.46 - y);
      const behind = dx * m.face < -e.w * 0.4;
      if (abs(dx) > 540 || dy > 278 || (!firing && behind)) continue;
      // Moving back while shooting keeps the chosen target, even as a
      // second enemy passes in front of the player. Release to turn freely.
      if (firing && previous === e) {
        m.lock = e;
        break;
      }
      // Prefer an imminent attack over an equally close passive target.
      // Score distance to the near edge, so large bosses remain selectable.
      const urgent = e.warning || e.state === "windup" || e.state === "attack";
      const rank =
        Math.max(0, abs(dx) - e.w * 0.28) +
        dy * 0.71 +
        (behind ? 640 : 0) -
        (previous === e ? 37 : 0) -
        (urgent && !behind ? 68 : 0);
      if (rank < best) {
        best = rank;
        m.lock = e;
      }
    }
    const e = m.lock;
    if (!e) return;
    if (firing && abs(e.x - m.x) > 1) m.face = Math.sign(e.x - m.x);
    // Campaign supplies velocity. Estimate it from adjacent simulation
    // ticks in Operation Mutant, which only stores the enemy positions.
    const same = e === previous && m.targetX != null;
    const vx = e.aimX ?? (same ? (e.x - m.targetX) / dt : 0);
    const vy = e.aimY ?? (same ? (e.y - m.targetY) / dt : 0);
    // Smooth frame jitter, discard stale velocity immediately on a turn.
    const estimate = (v, last, cap) =>
      clamp(same && v * last > 0 ? v * 0.68 + last * 0.32 : v, -cap, cap);
    m.targetVX = estimate(vx, m.targetVX, 215);
    m.targetVY = estimate(vy, m.targetVY, 245);
    m.targetX = e.x;
    m.targetY = e.y;
  }
  function fire(m, f, gun, shoot) {
    const aim = m.lock,
      d = m.face;
    const y = m.y - gun.height;
    const launch = aim
      ? clamp((aim.x - m.x) * d * 0.54, 0, gun.offset)
      : gun.offset;
    const x = m.x + d * launch;
    let angle = 0,
      life = gun.type === "ray" ? 0.56 : 1.05;
    if (aim) {
      let dx = aim.x - x,
        dy = aim.y - 0.46 * aim.h - y;
      // Solve |offset + velocity * t| = speed * t. Enemy speeds above
      // are bounded below shot speed. Limit lead for sudden reversals.
      const vx = m.targetVX,
        vy = m.targetVY;
      const a = gun.speed ** 2 - vx ** 2 - vy ** 2,
        b = dx * vx + dy * vy;
      const t = Math.min(
        0.4,
        (b + Math.sqrt(b * b + a * (dx * dx + dy * dy))) / a,
      );
      dx += clamp(vx * t, -58, 58);
      dy += clamp(vy * t, -54, 54);
      angle = Math.atan2(dy, Math.max(1, dx * d));
      life = Math.max(life, Math.hypot(dx, dy) / gun.speed + 0.04);
    }
    function shot(angle) {
      shoot(
        x,
        y,
        d * gun.speed * Math.cos(angle),
        gun.speed * Math.sin(angle),
        gun.radius,
        f.color,
        gun.damage ?? f.damage,
        false,
        gun.type,
        life,
      );
    }
    for (const spread of gun.spread ??
      (gun.type === "shard" ? [-0.18, 0, 0.18] : [0]))
      shot(angle + spread);
  }
  function inHeight(m, f, e) {
    return e.y - e.h <= m.y + 5 && e.y >= m.y - (f.id === 5 ? 99 : 76);
  }
  function assistMelee(m, f, foes) {
    let rear = false;
    for (const e of foes) {
      if (unavailable(e) || !inHeight(m, f, e)) continue;
      const dx = (e.x - m.x) * m.face;
      if (dx >= 0 && dx <= f.reach + e.w * 0.38) return;
      if (dx < 0 && -dx <= Math.min(52, f.reach) + e.w * 0.38) rear = true;
    }
    if (rear) m.face *= -1;
  }
  function punch(m, f, ctx, followThrough = false) {
    const { foes, strike, sound, shake } = ctx;
    if (!followThrough) sound(f.sfx, 0.22);
    const heavy = m.combo === 3,
      aerial = m.airStrike;
    const reach = f.reach + (heavy ? 14 : aerial ? 9 : 0);
    if (!followThrough) m.punched = new Set();
    if (f.reach && !followThrough) assistMelee(m, { ...f, reach }, foes);
    for (const e of foes) {
      if (unavailable(e) || m.punched.has(e)) continue;
      const dx = (e.x - m.x) * m.face;
      if (
        dx > reach + e.w * 0.38 ||
        dx < -e.w * 0.38 - 12 ||
        !inHeight(m, f, e)
      )
        continue;
      m.punched.add(e);
      strike(e, f.damage + (heavy ? 2 : aerial ? 1 : 0), f.color);
      if (heavy) shake(3);
    }
  }
  function dodgeReady(m) {
    if (!m) return 1;
    const charge = clamp(
      1 - (m.dodgeCool || 0) / (m.dodgeRate || dodgeCooldown),
      0,
      1,
    );
    return !m.ground && m.airDodge ? Math.min(0.97, charge) : charge;
  }
  // Keep the legs tied to world distance, independently of the attack clock.
  // Both worlds call this once after resolving ground, moving platforms and walls.
  const stride = [0, 92, 105, 92, 96, 108, 100, 104, 112, 70, 96, 92, 98, 110];
  function animate(m, f, oldX, dt) {
    const a = (m.motion ??= {
      phase: 0,
      speed: 0,
      state: "idle",
      ground: m.ground,
      landTime: 0,
      impact: 0,
    });
    a.hp = m.hp;
    a.combo = m.combo;
    a.special = !!m.special;
    a.airStrike = m.airStrike;
    a.alert = !!(m.lock || m.swing || m.dash);
    const eye = m.y - (f.id === 9 ? 21 : 43);
    const look = m.lock
      ? clamp((m.lock.y - m.lock.h * 0.46 - eye) / 88, -1, 1)
      : 0;
    a.lookY = (a.lookY || 0) + (look - (a.lookY || 0)) * Math.min(1, dt * 15);
    const distance = m.x - oldX;
    const moved = abs(distance) > 0.018;
    const rolling = m.ground && m.rolling && m.dodge > 0 && f.id === 1;
    if (m.ground && !a.ground) {
      a.landTime = 0.155;
      a.impact = clamp((a.downSpeed || 0) / 485, 0.25, 1);
    }
    a.landTime = m.ground ? Math.max(0, a.landTime - dt) : 0;
    a.landing = Math.sin((Math.PI * a.landTime) / 0.155) * a.impact;
    a.downSpeed = m.vy;
    a.ground = m.ground;
    a.airQ = m.ground
      ? 0
      : m.vy < 0
        ? clamp(1 + m.vy / f.jump, 0, 1)
        : clamp(m.vy / 600, 0, 1);
    a.apex = m.ground ? 0 : Math.max(0, 1 - abs(m.vy) / 245);
    a.roll = rolling ? clamp(1 - m.dodge / rollDuration, 0, 1) : null;
    a.reverseRoll = !!rolling && m.dodgeDirection !== m.face;
    a.state = !m.ground
      ? m.vy < 0
        ? "jump"
        : "fall"
      : moved && !rolling
        ? "move"
        : "idle";
    a.speed =
      a.state === "move" ? clamp(abs(distance) / (dt * f.speed), 0, 1) : 0;
    if (a.speed > 0)
      a.phase += (distance * m.face * 2 * Math.PI) / (stride[f.id] || 96);
    return a;
  }
  function cancelRoll(m) {
    if (!m.rolling) return;
    m.rolling = false;
    m.dodge = 0;
    if (m.motion) m.motion.roll = null;
  }
  function move(m, dt, ctx) {
    const master = !!window.Omnitrix?.active;
    const { foes, pressed, tap, forms, sound, burst, accent, strike } = ctx;
    const f = forms[m.form],
      gun = guns[f.id];
    const go = +pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
    const rush = f.id === 3 || f.id === 7 || f.id === 13;
    for (const k of [
      "precision",
      "counterTime",
      "skillCool",
      "skillBuffer",
      "chainWindow",
      "hitTime",
      "hitFlash",
      "finishCooldown",
      "cool",
      "inv",
      "flash",
      "swing",
      "change",
      "grace",
      "jump",
      "dash",
      "dodge",
      "dodgeCool",
      "dodgeBuffer",
      "buffer",
    ])
      m[k] = Math.max(0, (m[k] || 0) - dt);
    const toolkit = window.AlienMoves;
    toolkit.tick(m, f, dt);
    if (m.flash > 0.15) {
      m.chainWindow = m.skillBuffer = 0;
      if (f.id !== 1) m.swing = m.dash = 0;
      m.special = false;
    }
    if (m.flash > 0.15 || !m.hitTime) m.streak = 0;
    if (m.rolling && (!m.ground || !m.dodge || f.id !== 1)) cancelRoll(m);
    if (m.ground) {
      m.extraJump = true;
      m.grace = 0.125;
      m.fly = 0.95;
      m.airDodge = false;
    } else if (m.vy < 0) m.grace = 0;
    // Capture taps before the action checks. Short touch presses between
    // two frames must be handled once and held input must still repeat.
    if (tap("ArrowUp", "KeyW", "KeyK")) m.jump = 0.18;
    if (tap("KeyJ", "Space")) m.buffer = Math.max(0.18, m.change + 0.04);
    const usingWatch = !!window.Wrist?.active;
    if (usingWatch) {
      m.swing = m.dash = m.buffer = m.chainWindow = m.skillBuffer = 0;
      m.special = false;
    }
    if (
      !usingWatch &&
      f.id !== 1 &&
      tap("KeyU") &&
      m.skillCool <= 0.18 &&
      !m.special
    )
      m.skillBuffer = Math.max(0.2, m.cool + 0.05, m.change + 0.05);
    const cast = !usingWatch && !!m.skillBuffer && !m.skillCool && !m.dodge;
    const manual = !usingWatch && (pressed("KeyJ", "Space") || m.buffer > 0);
    const auto = !!(!usingWatch && gun && ctx.autoFire);
    if (
      go &&
      (!m.swing || (gun && m.fired && !manual && !auto)) &&
      !m.dash &&
      !m.dodge &&
      m.flash < 0.15
    )
      m.face = go;
    acquire(
      m,
      gun,
      ctx,
      manual || auto || cast || m.special || (m.swing && !m.fired),
      dt,
    );
    if (m.jump && (m.grace || (master && m.extraJump)) && m.flash < 0.15) {
      cancelRoll(m);
      const second = !m.grace;
      if (second) {
        m.extraJump = false;
        burst(m.x, m.y, "#cbff3b", 12, 115);
      }
      m.ground = false;
      m.grace = m.jump = 0;
      m.vy = -f.jump * (second ? 0.9 : 1);
      sound(m.form ? 1 : 0, 0.24);
      burst(m.x, m.y, accent, 5, 50);
    }

    // Dodge only affects horizontal motion. It never refreshes jump or
    // flight and never borrows the attack dash or its damage hitbox.
    const windingRush =
      m.swing && !m.fired && (m.special ? [2, 3, 7].includes(f.id) : rush);
    if (m.dodgeCool <= 0.14 && tap("ShiftLeft", "ShiftRight", "KeyL")) {
      m.dodgeBuffer = Math.max(
        0.14,
        m.dash + 0.035,
        windingRush ? m.swing + 0.04 : 0,
      );
      m.dodgeDirection = go || m.face;
    }
    if (
      m.dodgeBuffer &&
      !windingRush &&
      !m.dodgeCool &&
      !m.airDodge &&
      m.flash < 0.15 &&
      !m.dash
    ) {
      m.dodgeBuffer = 0;
      m.rolling = f.id === 1 && m.ground;
      if (m.rolling) {
        m.face = m.dodgeDirection;
        m.swing = m.cool = 0;
        if (manual) m.buffer = rollDuration + 0.035;
      }
      m.precision = m.inv <= 0 ? 0.115 : 0;
      m.dodge = m.rolling ? rollDuration : dodgeDuration;
      m.dodgeCool = m.dodgeRate = dodgeCooldown * (master ? 0.5 : 1);
      m.airDodge = !m.ground;
      m.inv = Math.max(m.inv, m.rolling ? 0.34 : 0.2);
      burst(m.x, m.y - 14, f.color, 9, 122);
      sound(17, 0.15);
    }
    if (
      (cast || manual || (auto && m.lock)) &&
      !m.cool &&
      m.flash < 0.11 &&
      !m.change &&
      !m.rolling &&
      !((rush || m.skillBuffer) && m.dodge)
    ) {
      m.buffer = 0;
      m.airStrike = f.id === 1 && !m.ground;
      if (f.id === 1) {
        m.combo = m.airStrike ? 0 : m.chainWindow ? (m.combo % 3) + 1 : 1;
        m.chainWindow = m.combo ? 0.67 : 0;
        m.rate = m.combo ? [0, 0.29, 0.27, 0.41][m.combo] : f.rate;
      } else toolkit.start(m, f, cast);
      m.cool = m.swing = m.rate;
      m.fired = false;
      m.autoAttack = !manual && !cast;
    }
    if (m.swing) {
      if (manual) m.autoAttack = false;
      if (!m.fired && m.autoAttack && (!m.lock || !auto)) {
        m.swing = m.cool = m.chainWindow = 0;
      } else if (f.id !== 1) {
        if (!(rush && m.dodge))
          toolkit.step(
            m,
            f,
            ctx,
            (variation) => fire(m, f, { ...gun, ...variation }, ctx.shoot),
            (reach) => assistMelee(m, { ...f, reach }, foes),
          );
      } else if (!m.fired && m.swing <= m.rate * 0.71) {
        punch(m, f, ctx);
        m.fired = true;
      } else if (m.fired && m.punched && m.swing > m.rate * 0.44) {
        punch(m, f, ctx, true);
      }
    }
    if (m.dash) {
      m.vx = m.face * (m.dashSpeed || (f.id === 7 ? 782 : 465));
      for (const e of foes) {
        if (
          unavailable(e) ||
          m.hit.has(e) ||
          abs(e.x - m.x) > e.w * 0.39 + 33 ||
          e.y - e.h > m.y ||
          e.y < m.y - 67
        )
          continue;
        m.hit.add(e);
        strike(e, m.dashPower || f.damage, f.color);
      }
      toolkit.trail(m, f, ctx);
    } else if (m.dodge) {
      if (m.rolling) {
        const progress = 1 - m.dodge / rollDuration;
        m.vx = m.dodgeDirection * (92 + 291 * Math.sin(progress * Math.PI));
        if (progress < 0.8)
          burst(m.x - 9 * m.dodgeDirection, m.y - 3, "#c5dca4", 1, 35);
      } else {
        const q = m.dodge / dodgeDuration;
        m.vx = m.dodgeDirection * (115 + 660 * q);
        if (!m.swing && !m.lock) m.face = m.dodgeDirection;
        burst(m.x - 12 * m.dodgeDirection, m.y - 22, f.color, 1, 42);
      }
    } else if (m.flash < 0.15) {
      if (go && !m.swing && !m.lock) m.face = go;
      const v = f.speed * go;
      const accel =
        go * m.vx < 0
          ? m.ground
            ? 5000
            : 3500
          : !go
            ? m.ground
              ? 3700
              : 2150
            : m.ground
              ? 2500
              : 1940;
      m.vx += clamp(v - m.vx, -dt * accel, dt * accel);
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
    const pulse = m.lastHit === e ? (m.hitFlash || 0) / 0.16 : 0;
    const urgent = e.warning || e.state === "windup" || e.state === "attack";
    const r =
      -2.6 * pulse +
      Math.min(23, Math.max(12, e.w * 0.26)) +
      Math.sin(time * 6) * 1.1;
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
    c.strokeStyle = pulse > 0.15 ? "#fffeec" : urgent ? "#ffb644" : "#d5ff48";
    c.lineWidth = 1.45;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 1.7 + pulse, 0, Math.PI * 2);
    c.fillStyle = c.strokeStyle;
    c.fill();
    if (pulse > 0) {
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        c.moveTo(3, 3);
        c.lineTo(5 + pulse * 2, 5 + pulse * 2);
        c.rotate(Math.PI / 2);
      }
      c.stroke();
    }
    c.restore();
  }
  return { move, animate, cancelRoll, reticle, dodgeReady };
})();
