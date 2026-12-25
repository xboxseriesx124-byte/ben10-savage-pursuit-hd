/* Local, deterministic companion controllers. A short route history records
   takeoffs and landings. It supplies steering goals, never actor coordinates. */
window.Companions = (() => {
  "use strict";
  const { abs, min, max, sign, hypot, cos, sin } = Math;
  const clamp = (x, a, b) => max(a, min(b, x));
  const rules = {
    gwen: {
      half: 14,
      height: 59,
      lag: 13,
      pace: 369,
      accel: 2950,
      jump: 548,
      stance: 62,
      stride: 98,
      range: 354,
      shotSpeed: 503,
      wind: 0.48,
      rate: 1.32,
      color: "#76eaff",
    },
    max: {
      half: 17,
      height: 79,
      lag: 26,
      pace: 345,
      accel: 2280,
      jump: 548,
      stance: 124,
      stride: 115,
      range: 306,
      shotSpeed: 646,
      wind: 0.54,
      rate: 1.65,
      color: "#ffbb52",
    },
  };
  function make(who) {
    const spec = rules[who];
    return {
      who,
      ...spec,
      vx: 0,
      vy: 0,
      face: 1,
      mode: "follow",
      ground: false,
      step: 4,
      stick: 4,
      regroup: 0,
      rescues: 0,
      stuck: 0,
      nearWall: 0,
      shots: 0,
      hits: 0,
      target: null,
      cool: who === "gwen" ? 0.52 : 0.78,
      attackTime: 0,
      evade: 0,
      motion: {
        state: "idle",
        phase: 0,
        speed: 0,
        landing: 0,
        attack: 0,
        aim: 0,
      },
    };
  }
  function start(team) {
    team.allies = [make("gwen"), make("max")];
    team.trail = [];
    team.bolts = [];
    team.direction = team.back ? -1 : 1;
    team.rest = 0;
    team.damage = new WeakMap();
  }
  // Test the complete footprint, not just the tile below the anchor.
  function seat(b, x, y, ctx, up, down) {
    if (x < b.left || x > b.right) return null;
    let best = null,
      dist = Infinity;
    for (const s of ctx.surfaces) {
      const d = s.y - y;
      if (x < s.x + 1 || x > s.r - 1 || d < -up || d > down || abs(d) >= dist)
        continue;
      if (!WorldPhysics.fit(x, s.y, ctx.surfaces, b, 0)) continue;
      dist = abs(d);
      best = { x, y: s.y, base: s };
    }
    return best;
  }
  function lift(b, s) {
    b.lift = s?.p;
    if (b.lift) {
      b.liftX = s.x;
      b.liftY = s.y;
    }
  }
  function place(b, m, ctx, first) {
    const t = m.team,
      dir = t.direction;
    const spawn = first && !t.bossRoom && !t.back && m.x < 130;
    const mobile = spawn && !!window.TouchPad?.enabled;
    const slot = b.who === "gwen" ? 1 : 2;
    const prefer = spawn
      ? mobile
        ? slot === 1
          ? 68
          : 145
        : slot === 1
          ? 63
          : -62
      : -dir * b.stance;
    const avoid = t.allies.find(
      (other) => other !== b && other.x != null && !other.regroup,
    );
    let site = null;
    for (const offset of [
      prefer,
      -dir * b.stance,
      dir * b.stance,
      -dir * 54,
      dir * 54,
      -dir * 36,
      dir * 36,
      0,
    ]) {
      const spot = seat(
        b,
        m.x + offset,
        m.y,
        ctx,
        first ? 36 : 24,
        first ? 148 : 32,
      );
      if (
        !spot ||
        !WorldPhysics.clearPath(
          ctx.surfaces,
          m.x,
          m.y - 25,
          spot.x,
          spot.y - 25,
        )
      )
        continue;
      site ??= spot;
      if (!avoid || abs(avoid.x - spot.x) > 40) {
        site = spot;
        break;
      }
    }
    if (!site) return false;
    b.x = site.x;
    b.y = site.y;
    b.vx = b.vy = 0;
    b.ground = true;
    b.face = sign(m.x - b.x) || dir;
    b.regroup = b.stuck = b.nearWall = b.attackTime = b.motion.attack = 0;
    b.target = null;
    b.mode = "follow";
    b.cool = max(b.cool, 0.28);
    b.appear = first ? 0 : 0.26;
    b.motion.state = "idle";
    lift(b, site.base);
    if (!first) {
      b.rescues++;
      ctx.burst(b.x, b.y - 26, b.color, 7, 65);
    }
    return true;
  }
  function recover(b, ctx) {
    if (b.x != null) ctx.burst(b.x, b.y - 20, b.color, 6, 58);
    b.regroup = 0.34;
    b.mode = "regroup";
    b.target = null;
    b.lift = null;
    b.attackTime = 0;
    b.motion.attack = 0;
  }
  function travel(b, m, ctx, dt, support) {
    const t = m.team,
      trail = t.trail;
    const r = trail[max(0, trail.length - 1 - b.lag)];
    const ahead = trail[max(0, trail.length + 2 - b.lag)];
    const priorX = b.x,
      priorY = b.y,
      was = b.ground;
    let pushX = 0,
      pushY = 0;
    if (was && b.lift) {
      const deck = ctx.surfaces.find((s) => s.p === b.lift);
      if (deck) {
        pushX = deck.x - b.liftX;
        pushY = deck.y - b.liftY;
      }
    }
    const stopped = t.rest > 0.19 && m.ground;
    const delta = m.x - b.x;
    const chase = abs(delta) > b.stance + 62 || abs(b.y - m.y) > 125;
    let goal = r.x;
    // Spread out when Ben stops. Search the walkable side of the platform
    // instead of crowding him against the nearest wall.
    if (stopped && !chase && abs(b.y - m.y) < 42) {
      const dir = t.direction;
      const order = [-dir * b.stance, dir * b.stance, -dir * 43, dir * 43];
      if (b.target && !support) {
        const enemy = b.target,
          side = sign(enemy.x - m.x) || dir;
        if (b.who === "gwen") order.unshift(-side * 78);
        else order.unshift(side * (abs(enemy.x - m.x) < 129 ? 48 : 72));
      }
      order.unshift(
        b.who === "gwen" && support
          ? -dir * 62
          : b.who === "max" && support
            ? -dir * 110
            : NaN,
      );
      for (const off of order) {
        if (!Number.isFinite(off)) continue;
        const x = m.x + off;
        if (
          t.allies.some((o) => o !== b && o.who === "gwen" && abs(o.x - x) < 39)
        )
          continue;
        if (
          !seat(b, x, m.y, ctx, 8, 9) ||
          !WorldPhysics.clearPath(ctx.surfaces, m.x, m.y - 27, x, m.y - 27)
        )
          continue;
        goal = x;
        break;
      }
      // Maintain the existing side of the party at the start of a mission.
      if (t.home && !b.target) goal = b.x;
    } else if (t.home) goal = b.x;
    if (ctx.arena && ctx.mutant) goal = max(ctx.viewLeft + 32, goal);
    const error = goal - b.x,
      dir = sign(error) || t.direction;
    const speed = (stopped && !chase) || t.home ? 0 : r.vx;
    const limit = chase ? max(b.pace, abs(r.vx) + 52) : b.pace;
    let desired = clamp(speed + error * 10, -limit, limit);
    if (!speed && abs(error) < 3) desired = 0;
    const close = abs(b.y - r.y) < 30;
    let leap = false,
      impulse = b.jump;
    b.evade = max(0, b.evade - dt);
    if (was) {
      const edgeX = b.x + dir * (b.half + 9);
      const gap = abs(desired) > 12 && !seat(b, edgeX, b.y, ctx, 6, 21);
      const wall =
        abs(desired) > 10 &&
        !WorldPhysics.clearPath(ctx.surfaces, b.x, b.y - 9, edgeX, b.y - 9);
      const climb = r.y < b.y - 26 && r.y > b.y - 220;
      const followingJump = r.takeoff || (!r.ground && r.vy < -150 && climb);
      leap =
        followingJump ||
        (wall && (climb || !stopped || abs(error) > 44)) ||
        (gap &&
          (ahead.y < b.y - 8 ||
            (!r.ground && r.vy < 0) ||
            (abs(error) > 65 && r.y <= b.y + 45))) ||
        (climb && r.ground && abs(error) < 120);
      if (gap && !leap && stopped && !chase) desired = 0;
      if (leap) impulse = max(b.jump, min(690, -r.vy + 22));
      if (!leap && !support && !chase && !b.evade && b.target && close) {
        const e = b.target;
        const incoming =
          e.warning ||
          e.state === "attack" ||
          (e.state === "windup" && e.rem < 0.18);
        if (
          incoming &&
          abs(e.x - b.x) < (b.who === "gwen" ? 135 : 102) &&
          !gap
        ) {
          leap = true;
          impulse = b.who === "gwen" ? 438 : 375;
          b.evade = 1.2;
        }
      }
      if (leap) {
        b.vy = -impulse;
        b.ground = false;
        b.land = 0;
      }
    }
    b.vx += clamp(desired - b.vx, -dt * b.accel, dt * b.accel);
    if (!desired && abs(b.vx) < 8) b.vx = 0;
    b.vy = min(880, b.vy + 1300 * dt);
    b.x += b.vx * dt + pushX;
    b.y += b.vy * dt * ctx.vertical + pushY;
    // Riders and airborne actors share the hero's swept collision solver.
    const hit = WorldPhysics.resolve(b, priorX, priorY, ctx.surfaces, b);
    lift(b, hit.floor);
    if (!was && b.ground) b.land = 0.15;
    b.land = max(0, (b.land || 0) - dt);
    b.motion.landing = Math.sin((Math.PI * b.land) / 0.15);
    b.motion.state = b.ground
      ? abs(b.vx) > 12
        ? "move"
        : "idle"
      : b.vy < 0
        ? "jump"
        : "fall";
    b.motion.speed = b.ground ? min(1, abs(b.vx) / 225) : 0;
    if (b.ground)
      b.motion.phase +=
        ((b.x - priorX - pushX) * b.face * 2 * Math.PI) / b.stride;
    b.nearWall = hit.wall;
    b.stuck =
      (hit.wall && abs(error) > 37) ||
      (abs(b.y - r.y) > 105 && abs(error) < 30 && b.ground)
        ? b.stuck + dt
        : max(0, b.stuck - dt * 0.32);
    if (
      b.y > ctx.bottom + 32 ||
      abs(delta) > 495 ||
      b.y > m.y + 401 ||
      b.stuck > 1.08
    ) {
      recover(b, ctx);
      return;
    }
    b.mode = support
      ? "support"
      : chase
        ? "catchup"
        : !b.ground
          ? "jump"
          : b.target
            ? "engage"
            : "follow";
    if (support)
      b.face = b.who === "max" ? t.throwDir : sign(m.x - b.x) || b.face;
    else if (!b.target)
      b.face =
        abs(b.vx) > 13
          ? sign(b.vx)
          : t.home
            ? sign(m.x - b.x) || b.face
            : t.direction;
  }
  function alive(e) {
    return e.hp > 0 && !e.hidden && e.state !== "dead" && e.type !== "mine";
  }
  function available(e, t) {
    if (!alive(e)) return 0;
    if (!e.isBoss) return e.hp;
    // The team can chip away up to a quarter of a boss. Ben finishes it.
    const stats = t.damage.get(e.ref || e);
    return min(
      e.hp - 1,
      stats ? stats.limit - stats.done : Math.floor((e.max || e.hp) * 0.25),
    );
  }
  function choose(b, m, ctx) {
    const t = m.team;
    let best = Infinity,
      pick = null;
    const caster = b.who === "gwen";
    for (const e of ctx.foes) {
      if (
        available(e, t) <= 0 ||
        e.x < ctx.viewLeft + 3 ||
        e.x > ctx.viewRight - 3 ||
        e.y < ctx.viewTop ||
        e.y - e.h > ctx.viewTop + ctx.height
      )
        continue;
      const dx = e.x - b.x,
        dy = e.y - e.h * 0.51 - (b.y - b.height * 0.66);
      const d = hypot(dx, dy);
      if (
        d > b.range ||
        abs(e.x - m.x) > 350 ||
        !WorldPhysics.clearPath(
          ctx.surfaces,
          b.x,
          b.y - b.height * 0.66,
          e.x,
          e.y - e.h * 0.51,
        )
      )
        continue;
      const air = e.air || e.y < m.y - 76;
      // Leave a lone ground target to a charging Ben. Both allies can still
      // cover his rear, defend him at low health or shoot a boss or flier.
      if (
        !m.form &&
        !air &&
        !e.isBoss &&
        m.hp > 30 &&
        m.swing &&
        m.vx * (e.x - m.x) > 0 &&
        abs(e.x - m.x) > 111 &&
        abs(e.y - m.y) < 63
      )
        continue;
      const telegraph =
        e.state === "windup" || e.state === "attack" || e.warning;
      const danger = hypot(e.x - m.x, e.y - m.y);
      let score = caster
        ? d * 0.55 + danger * 0.18 - (air ? 144 : 0) - (telegraph ? 93 : 0)
        : d * 0.19 + danger * 0.74 + (air ? 83 : 0) - (danger < 110 ? 85 : 0);
      if (b.target === e) score -= 22;
      if (t.allies.some((o) => o !== b && o.target === e)) score += 44;
      if (score < best) {
        best = score;
        pick = e;
      }
    }
    return pick;
  }
  function aim(b, e) {
    const sx = b.x,
      sy = b.y - (b.who === "gwen" ? 42 : 65),
      dy = e.y - e.h * 0.5 - sy;
    const lead = min(0.32, hypot(e.x - sx, dy) / b.shotSpeed);
    const dx = e.x + clamp((e.aimX ?? e.vx ?? 0) * lead, -26, 26) - sx;
    b.face = sign(dx) || b.face;
    b.motion.aim = clamp(
      Math.atan2(dy + clamp((e.aimY || 0) * lead, -21, 21), abs(dx)),
      -1.18,
      1.18,
    );
  }
  function shoot(b, t, ctx) {
    const g = b.who === "gwen",
      e = b.target;
    const muzzle = window.familyMuzzle?.(b.who, b.motion) || {
      x: g ? 26 : 48,
      y: g ? -42 : -65,
    };
    const x = b.x + b.face * muzzle.x,
      y = b.y + muzzle.y,
      from = b.y - b.height * 0.66;
    if (!WorldPhysics.clearPath(ctx.surfaces, b.x, from, x, y)) return;
    const speed = b.shotSpeed,
      lead = min(0.38, hypot(e.x - x, e.y - y) / speed);
    const dx = e.x + clamp((e.aimX ?? e.vx ?? 0) * lead, -25, 25) - x,
      dy = e.y - e.h * 0.5 + clamp((e.aimY || 0) * lead, -24, 24) - y;
    const length = max(0.01, hypot(dx, dy));
    t.bolts.push({
      b,
      x,
      y,
      vx: (speed * dx) / length,
      vy: (speed * dy) / length,
      life: 0.81,
      age: 0,
      r: g ? 5 : 3,
      g,
      target: e,
    });
    b.shots++;
    Frontier.sound(g ? 30 : 4, g ? 0.1 : 0.105);
    ctx.burst(x, y, b.color, 3, 48);
  }
  function fight(b, m, ctx, dt, support) {
    b.cool = max(0, b.cool - dt);
    if (b.regroup || support || ctx.quiet) {
      b.target = null;
      b.attackTime = 0;
      b.motion.attack = 0;
      return;
    }
    const active = b.attackTime > 0;
    if (!active) b.target = choose(b, m, ctx);
    if (b.target && (!ctx.foes.includes(b.target) || !alive(b.target)))
      b.target = null;
    if (b.target && (!active || b.attackTime < b.wind * 0.5)) {
      aim(b, b.target);
      if (!active && !b.cool && b.mode !== "catchup" && abs(b.x - m.x) < 245) {
        b.attackTime = dt;
        b.cool = b.rate;
      }
    }
    if (active) {
      const previous = b.attackTime;
      b.attackTime += dt;
      if (
        previous < b.wind * 0.5 &&
        b.attackTime >= b.wind * 0.5 &&
        b.target &&
        available(b.target, m.team) > 0 &&
        WorldPhysics.clearPath(
          ctx.surfaces,
          b.x,
          b.y - b.height * 0.66,
          b.target.x,
          b.target.y - b.target.h * 0.5,
        )
      ) {
        b.motion.attack = 0.5;
        shoot(b, m.team, ctx);
      }
      if (b.attackTime >= b.wind) b.attackTime = 0;
    }
    b.motion.attack = b.attackTime / b.wind;
  }
  function advance(t, ctx, dt) {
    for (const shot of t.bolts) {
      const { b, g } = shot;
      shot.age += dt;
      shot.life -= dt;
      const x = shot.x + shot.vx * dt,
        y = shot.y + shot.vy * dt;
      const k = WorldPhysics.cast(ctx.surfaces, shot.x, shot.y, x, y);
      shot.x += k * (x - shot.x);
      shot.y += k * (y - shot.y);
      if (k < 1) {
        shot.life = 0;
        ctx.burst(shot.x, shot.y, b.color, 4, 55);
        continue;
      }
      for (const e of ctx.foes) {
        if (
          !alive(e) ||
          abs(shot.x - e.x) > e.w * 0.45 + shot.r ||
          shot.y < e.y - e.h - shot.r ||
          shot.y > e.y + shot.r ||
          !WorldPhysics.clearPath(
            ctx.surfaces,
            shot.x,
            shot.y,
            e.x,
            e.y - e.h * 0.5,
          )
        )
          continue;
        shot.life = 0;
        const before = e.hp,
          dmg = min(e.isBoss ? 1 : g ? 2 : 3, available(e, t));
        if (dmg > 0) {
          ctx.strike(e, dmg, b.color, "ally");
          if (e.hp < before) {
            b.hits++;
            if (e.isBoss) {
              const id = e.ref || e,
                s = t.damage.get(id) || {
                  limit: Math.floor((e.max || before) * 0.25),
                  done: 0,
                };
              s.done += before - e.hp;
              t.damage.set(id, s);
            } else if (g && ctx.mutant) e.goo = max(0.52, e.goo || 0);
          }
        }
        ctx.burst(shot.x, shot.y, b.color, 5, 76);
        break;
      }
    }
    t.bolts = t.bolts.filter((s) => s.life > 0);
  }
  function step(m, dt, ctx) {
    const t = m.team,
      trail = t.trail,
      prev = trail.at(-1);
    if (!prev || abs(prev.x - m.x) > 365) {
      t.home = !prev;
      trail.length = 0;
      t.bolts = [];
    }
    if (abs(m.vx) > 15) {
      t.direction = sign(m.vx);
      t.home = false;
    }
    t.rest = abs(m.vx) < 12 ? t.rest + dt : 0;
    trail.push({
      x: m.x,
      y: m.y,
      vx: m.vx,
      vy: m.vy,
      ground: m.ground,
      takeoff: !!prev?.ground && !m.ground && m.vy < -280,
    });
    if (trail.length > 45) trail.shift();
    for (const b of t.allies) {
      b.left = ctx.left + b.half;
      b.right = ctx.right - b.half;
      b.top = max(b.height, ctx.top);
      if (b.x == null || b.regroup) {
        if (b.regroup > dt) {
          b.regroup -= dt;
          continue;
        }
        if (!m.ground || !place(b, m, ctx, b.x == null)) continue;
      }
      const support = b.who === "max" ? t.kit > 0 : t.shield > 1.75;
      b.appear = max(0, b.appear - dt);
      travel(b, m, ctx, dt, support);
      fight(b, m, ctx, dt, support);
    }
    if (ctx.quiet) t.bolts.length = 0;
    else advance(t, ctx, dt);
  }
  return { start, step };
})();
