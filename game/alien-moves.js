// Shared alien move lists. All times are simulation seconds. An attack's
// progress drives both the rig and the damage events, including rapid volleys.
window.AlienMoves = (() => {
  "use strict";
  const { abs, min, max, hypot } = Math;
  function style(combo, name, detail, span, recharge, beats = [0.4]) {
    return { combo, name, detail, span, recharge, beats };
  }
  const moves = {
    2: style(
      ["Claw", "Lunge", "Maul"],
      "Predator Blitz",
      "Pounce and rake enemies along your path.",
      0.78,
      4.8,
    ),
    3: style(
      ["Roll", "Ricochet", "Ram"],
      "Meteor Drive",
      "Roll through a crowd and detonate on contact.",
      0.91,
      6.2,
    ),
    4: style(
      ["Fireball", "Twin Flame", "Flare"],
      "Solar Nova",
      "Ignite nearby targets on both sides.",
      0.8,
      6,
    ),
    5: style(
      ["Lash", "Vine Lift", "Twin Thorns"],
      "Thorn Bloom",
      "Erupt in a thicket of roots on both sides.",
      0.89,
      6.4,
    ),
    6: style(
      ["Fan", "Cross", "Spear"],
      "Crystal Fault",
      "Raise crystal spires in front of you.",
      0.92,
      5.9,
    ),
    7: style(
      ["Dash", "Low Cut", "Ram"],
      "Sonic Break",
      "Blitz through enemies in a straight line.",
      0.69,
      5,
    ),
    8: style(
      ["Twin Jab", "Hooks", "Hammer"],
      "Seismic Crush",
      "Slam the ground and launch two shockwaves.",
      0.94,
      6.5,
    ),
    9: style(
      ["Pulse", "Fork", "Surge"],
      "EMP Grid",
      "Discharge an electric field around you.",
      0.81,
      5.8,
    ),
    10: style(
      ["Goo", "Split", "Venom"],
      "Acid Rain",
      "Fire four volleys of spreading acid.",
      0.96,
      6.6,
      [0.4, 0.52, 0.64, 0.76],
    ),
    11: style(
      ["Bite", "Rake", "Chomp"],
      "Tidal Frenzy",
      "Bite three times to recover health.",
      0.87,
      6.7,
      [0.4, 0.57, 0.74],
    ),
    12: style(
      ["Optic Ray", "Cannon", "Lance"],
      "Overclock",
      "Track targets with five alternating beams.",
      0.89,
      6.25,
      [0.4, 0.49, 0.58, 0.67, 0.76],
    ),
    13: style(
      ["Swipe", "Spiral", "Phase"],
      "Spectral Rift",
      "Strike in every direction under a phase shield.",
      0.87,
      6.9,
    ),
  };
  function reset(m) {
    m.special = m.impactArmed = false;
    m.chainWindow =
      m.combo =
      m.skillBuffer =
      m.movePulse =
      m.dashPower =
      m.dashSpeed =
        0;
    m.punched = null;
    m.moveFx = null;
    m.traces = [];
  }
  function tick(m, f, dt) {
    if (m.moveFx && (m.moveFx.age += dt) > m.moveFx.duration) m.moveFx = null;
    if (m.traces?.length)
      m.traces = m.traces.filter((s) => (s.age += dt) < 0.19);
    if (m.moveForm !== f.id) {
      reset(m);
      m.moveForm = f.id;
    }
    if (!m.swing) m.special = false;
  }
  function start(m, f, special) {
    m.special = special;
    m.impactArmed = false;
    m.movePulse = 0;
    m.punched = new Set();
    m.combo = special ? 0 : m.chainWindow ? (m.combo % 3) + 1 : 1;
    const spec = moves[f.id];
    // Keep the first swing familiar. The second recovers early and the
    // third has a little more follow-through. Beams have a fixed cadence.
    m.rate = special
      ? spec.span
      : f.rate * (f.id === 12 ? 1 : [1, 1, 0.91, 1.09][m.combo]);
    m.chainWindow = special ? 0 : m.rate + 0.39;
    m.skillBuffer = 0;
  }
  function status(m, id) {
    if (!m || !moves[id]) return null;
    const time = m.skillCool || 0;
    return {
      id,
      name: moves[id].name,
      time,
      charge: time ? 1 - time / m.skillPeriod : 1,
      step: m.chainWindow ? m.combo : 0,
      active: !!m.special,
    };
  }
  function fx(m, f, kind, radius, duration = 0.46) {
    m.moveFx = {
      kind,
      radius,
      x: m.x,
      y: m.y,
      d: m.face,
      color: f.color,
      id: f.id,
      age: 0,
      duration,
    };
  }
  function area(m, f, ctx, reach, power, kind, front = false) {
    fx(m, f, kind, reach, 0.57);
    for (const e of ctx.foes) {
      if (e.hidden || e.hp <= 0) continue;
      const dx = (e.x - m.x) * m.face,
        dy = e.y - e.h * 0.45 - (m.y - 30);
      if (front && dx < -e.w * 0.35) continue;
      const half = kind === "crystal" ? 0.48 : kind === "roots" ? 0.68 : 1;
      if (
        hypot(
          max(0, abs(dx) - e.w * 0.38),
          max(0, abs(dy) - e.h * 0.36) / half,
        ) > reach
      )
        continue;
      ctx.strike(e, power, f.color);
      if (!e.isBoss) {
        if (kind === "grid") e.stop = max(e.stop || 0, 1.35);
        if (kind === "roots") e.goo = max(e.goo || 0, 1.5);
      }
    }
    ctx.shake(kind === "grid" ? 2 : 5);
  }
  function rush(m, duration, speed, power) {
    m.dash = duration;
    m.dashSpeed = speed;
    m.dashPower = power;
    m.hit = new Set();
  }
  function wave(m, f, ctx, side, power) {
    ctx.shoot(
      m.x + side * 23,
      m.y - 12,
      side * 400,
      0,
      13,
      f.color,
      power,
      false,
      "wave",
      0.66,
    );
  }
  function close(m, f, ctx, range, damage, height, heal = 0, wide = false) {
    let hit = false;
    for (const e of ctx.foes) {
      if (e.hidden || e.hp <= 0 || m.punched.has(e)) continue;
      const dx = (e.x - m.x) * m.face;
      if (
        dx > range + e.w * 0.38 ||
        dx < -(wide ? range * 0.65 : 12) - e.w * 0.38 ||
        e.y - e.h > m.y + 6 ||
        e.y < m.y - height
      )
        continue;
      const prev = e.hp;
      m.punched.add(e);
      ctx.strike(e, damage, f.color);
      if (prev > e.hp) hit = true;
    }
    if (hit && heal) m.hp = min(100, m.hp + heal);
    if (hit && m.combo === 3) ctx.shake(3);
  }
  function special(m, f, ctx, i, fire) {
    const spec = moves[f.id];
    if (i === 0) {
      m.skillCool = m.skillPeriod = spec.recharge;
      ctx.burst(m.x, m.y - 28, f.color, 12, 146);
      ctx.sound(f.id === 4 || f.id === 6 || f.id === 8 ? 11 : f.sfx, 0.28);
    }
    switch (f.id) {
      case 2:
        rush(m, 0.3, 619, 15);
        break;
      case 3:
        rush(m, 0.415, 580, 15);
        m.impactArmed = true;
        break;
      case 4:
        area(m, f, ctx, 165, 16, "sun");
        break;
      case 5:
        area(m, f, ctx, 198, 14, "roots");
        break;
      case 6:
        area(m, f, ctx, 226, 15, "crystal", true);
        break;
      case 7:
        rush(m, 0.27, 986, 16);
        break;
      case 8:
        area(m, f, ctx, 107, 13, "quake");
        for (const side of [-1, 1]) wave(m, f, ctx, side, 7);
        break;
      case 9:
        area(m, f, ctx, 196, 11, "grid");
        break;
      case 10:
        if (i) ctx.sound(18, 0.12);
        fire({
          offset: 23,
          height: 39,
          spread: [-0.22 + i * 0.012, 0, 0.22 - i * 0.012],
          damage: 2,
          radius: 7,
          speed: 510,
        });
        break;
      case 11:
        if (i) ctx.sound(28, 0.16);
        m.punched.clear();
        fx(m, f, "bite", 91, 0.17);
        close(m, f, ctx, 108, 6, 96, 5);
        break;
      case 12:
        if (i) ctx.sound(4, 0.115);
        fire({
          offset: i % 2 ? 43 : 19,
          height: i % 2 ? 43 : 53,
          damage: 3,
          radius: 6,
        });
        break;
      case 13:
        m.inv = max(m.inv, 0.94);
        area(m, f, ctx, 164, 13, "rift");
        break;
    }
  }
  function normal(m, f, ctx, fire, follow) {
    const j = m.combo - 1;
    switch (f.id) {
      case 2: {
        if (!follow && j) m.vx = m.face * (j === 1 ? 455 : 300);
        close(m, f, ctx, [80, 98, 88][j], [5, 6, 9][j], 76, 0, j === 2);
        break;
      }
      case 3:
        if (j === 1 && m.ground) {
          m.vy = -186;
          m.ground = false;
          m.grace = 0;
        }
        rush(m, [0.32, 0.28, 0.36][j], [465, 505, 528][j], [8, 7, 11][j]);
        break;
      case 4:
        if (j === 1) {
          fire({ height: 44, offset: 33, damage: 3, radius: 6 });
          fire({ height: 29, offset: 31, damage: 3, radius: 6 });
        } else
          fire(
            j === 2
              ? { height: 32, offset: 35, damage: 7, radius: 13, speed: 425 }
              : { offset: 38 },
          );
        break;
      case 5:
        close(m, f, ctx, 184, [6, 6, 10][j], j === 1 ? 116 : 88);
        break;
      case 6:
        fire(
          [
            {},
            { spread: [-0.27, -0.09, 0.09, 0.27] },
            { spread: [0], damage: 8, speed: 715, radius: 10 },
          ][j],
        );
        break;
      case 7:
        rush(m, [0.2, 0.175, 0.24][j], [782, 728, 832][j], [7, 6, 10][j]);
        break;
      case 8:
        if (j === 2 && !follow) {
          if (m.ground) wave(m, f, ctx, m.face, 5);
          fx(m, f, "quake", 78, 0.32);
        }
        close(
          m,
          f,
          ctx,
          [84, 101, 102][j],
          [8, 9, 11][j],
          j === 1 ? 104 : 80,
          0,
          j === 1,
        );
        break;
      case 9:
        fire(
          [
            {},
            { spread: [-0.068, 0.068], damage: 3, radius: 6 },
            { damage: 7, radius: 12, speed: 498 },
          ][j],
        );
        break;
      case 10:
        if (j === 1) {
          fire({ offset: 26, height: 41, damage: 2 });
          fire({ offset: 26, height: 29, damage: 2 });
        } else
          fire(
            j === 2 ? { offset: 29, damage: 6, radius: 12 } : { offset: 26 },
          );
        break;
      case 11:
        close(
          m,
          f,
          ctx,
          [74, 93, 86][j],
          [8, 7, 11][j],
          j === 1 ? 89 : 76,
          [4, 0, 6][j],
        );
        break;
      case 12:
        fire([{}, { offset: 44, height: 46 }, { damage: 7, radius: 8 }][j]);
        break;
      case 13:
        rush(m, [0.31, 0.25, 0.35][j], [465, 515, 533][j], [7, 6, 11][j]);
        break;
    }
  }
  function step(m, f, ctx, fire, face) {
    const q = 1 - m.swing / m.rate;
    if (m.special) {
      if (f.id === 3 && m.impactArmed && !m.dash) {
        // A wall ended Meteor Drive before its timed impact.
        m.impactArmed = false;
        area(m, f, ctx, 96, 5, "quake");
      }
      const beats = moves[f.id].beats;
      while (m.movePulse < beats.length && q >= beats[m.movePulse]) {
        if (!m.movePulse && (f.id === 2 || f.id === 11 || f.id === 6))
          face(f.id === 6 ? 226 : 110);
        special(m, f, ctx, m.movePulse++, fire);
        m.fired = true;
      }
    } else if (!m.fired && q >= 0.25) {
      if (f.reach) face(f.reach + (m.combo === 3 ? 10 : 0));
      ctx.sound(f.sfx, 0.22);
      normal(m, f, ctx, fire, false);
      m.fired = true;
    } else if (m.fired && f.reach && q < 0.51) {
      normal(m, f, ctx, fire, true);
    }
  }
  function trail(m, f, ctx) {
    if (!m.special) return;
    const list = (m.traces ??= []);
    if (!list.length || list.at(-1).age >= 0.038)
      list.push({
        x: m.x,
        y: m.y,
        dir: m.face,
        q: 1 - m.swing / m.rate,
        age: 0,
      });
    if (f.id === 3 && m.impactArmed && (m.hit.size || m.dash < 0.032)) {
      m.impactArmed = false;
      area(m, f, ctx, 96, 5, "quake");
    }
  }
  return { moves, reset, tick, start, status, step, trail };
})();
