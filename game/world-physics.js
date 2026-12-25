/* World-space collision for both campaigns. Actors are anchored at their feet.
   Sweep a point against rectangles expanded by the body's dimensions. */
window.WorldPhysics = (() => {
  "use strict";
  const EPS = 1e-6,
    clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const sizes = [
    null,
    [14, 54],
    [20, 42],
    [21, 60],
    [15, 60],
    [16, 60],
    [17, 64],
    [17, 54],
    [22, 70],
    [10, 32],
    [16, 53],
    [17, 57],
    [16, 66],
    [14, 60],
  ];
  function body(id) {
    const [half, height] = sizes[id] || sizes[1];
    return { half, height };
  }
  let base, level, world, data;
  function campaign(G) {
    const P = TProject;
    if (
      world !== G.world ||
      level !== G.level ||
      data !== P.BaseGame.mapDataArray
    ) {
      world = G.world;
      level = G.level;
      data = P.BaseGame.mapDataArray;
      base = Terrain.geology(level, data).blocks.map((b) => ({
        ...b,
        thin: b.h <= 30,
      }));
    }
    const out = base.slice();
    for (const cell of world.screenClips) {
      if (!cell.mGpx) continue;
      for (const b of cell.hitTerrains || []) {
        if (!b?.parent || b.name !== "NoHit") continue;
        const p = cell._platforms?.find((p) => p.mGpx === b);
        if (
          p instanceof P.clsPlatformFall &&
          p.state !== P.clsPlatformFall.ST_START
        )
          continue;
        const x = cell.mGpx.x + b.x,
          y = cell.mGpx.y + b.y;
        out.push({ x, y, r: x + b.width, h: b.height, thin: true, p });
      }
    }
    return out;
  }
  const missions = (lv) => [
    ...lv.blocks.map(([x, y, w]) => ({ x, y, r: x + w, h: 1000, thin: false })),
    ...lv.ledges.map(([x, y, w]) => ({ x, y, r: x + w, h: 24, thin: true })),
  ];
  function sweep(x, y, dx, dy, l, t, r, b) {
    let ax = -Infinity,
      bx = Infinity,
      ay = -Infinity,
      by = Infinity;
    if (Math.abs(dx) <= EPS) {
      if (x <= l + EPS || x >= r - EPS) return null;
    } else {
      ax = ((dx > 0 ? l : r) - x) / dx;
      bx = ((dx > 0 ? r : l) - x) / dx;
    }
    if (Math.abs(dy) <= EPS) {
      if (y <= t + EPS || y >= b - EPS) return null;
    } else {
      ay = ((dy > 0 ? t : b) - y) / dy;
      by = ((dy > 0 ? b : t) - y) / dy;
    }
    const time = Math.max(ax, ay);
    if (
      time > 1 + EPS ||
      Math.min(bx, by) <=
        Math.max(0, time) + EPS / Math.max(1, Math.abs(dx), Math.abs(dy))
    )
      return null;
    return { time, side: ax > ay };
  }
  function cast(rects, x, y, tx, ty) {
    let time = 1;
    const l = Math.min(x, tx),
      r = Math.max(x, tx),
      t = Math.min(y, ty),
      b = Math.max(y, ty);
    for (const s of rects) {
      if (s.thin || r <= s.x || l >= s.r || b <= s.y || t >= s.y + s.h)
        continue;
      const hit = sweep(x, y, tx - x, ty - y, s.x, s.y, s.r, s.y + s.h);
      if (hit) time = Math.min(time, Math.max(0, hit.time));
    }
    return time;
  }
  const clearPath = (rects, x, y, tx, ty) => cast(rects, x, y, tx, ty) === 1;
  const inside = (x, y, s, w, h) =>
    !s.thin &&
    x > s.x - w + EPS &&
    x < s.r + w - EPS &&
    y > s.y + EPS &&
    y < s.y + s.h + h - EPS;
  // Only repair existing overlap (spawns, larger transformations, map loads).
  // Validate candidates against the entire union, including adjacent chunks.
  function fit(
    x,
    y,
    rects,
    { half: w, height: h, left = -Infinity, right = Infinity, top = -Infinity },
    limit = Infinity,
  ) {
    const fromX = x,
      fromY = y;
    x = clamp(x, left, right);
    y = Math.max(top, y);
    if ((x - fromX) ** 2 + (y - fromY) ** 2 > limit ** 2) return null;
    const overlaps = rects.filter((s) => inside(x, y, s, w, h));
    if (!overlaps.length) return { x, y };
    const xs = [x],
      ys = [y];
    // A wider form can touch a second tile after sliding out of the first.
    // Include any other edge reachable within the resize allowance.
    const edges = Number.isFinite(limit)
      ? rects.filter(
          (s) =>
            inside(fromX, fromY, s, w + limit, h + limit) ||
            (!s.thin &&
              s.y >= fromY &&
              s.y <= fromY + limit &&
              fromX > s.x - w - limit &&
              fromX < s.r + w + limit),
        )
      : overlaps;
    for (const s of edges) {
      xs.push(s.x - w, s.r + w);
      ys.push(s.y, s.y + s.h + h);
    }
    let best = null,
      cost = Infinity;
    for (const px of xs)
      for (const py of ys) {
        const d = (px - fromX) ** 2 + (py - fromY) ** 2;
        if (
          d >= cost ||
          d > limit ** 2 ||
          px < left ||
          px > right ||
          py < top ||
          rects.some((s) => inside(px, py, s, w, h))
        )
          continue;
        cost = d;
        best = { x: px, y: py };
      }
    return best;
  }
  function resolve(m, ox, oy, rects, options) {
    const {
      half: w,
      height: h,
      left = -Infinity,
      right = Infinity,
      top = -Infinity,
      oneWay = true,
      step = 0,
      stick = 0,
    } = options;
    const grounded = m.ground && m.vy >= 0;
    let x = clamp(ox, left, right),
      y = Math.max(oy, top);
    let dx = m.x - ox,
      dy = m.y - oy;
    const start = fit(x, y, rects, options);
    if (start) {
      x = start.x;
      y = start.y;
    }
    let wall = 0,
      ceiling = false,
      floor = null;
    for (
      let pass = 0;
      pass < 5 && (Math.abs(dx) > EPS || Math.abs(dy) > EPS);
      pass++
    ) {
      let first = Infinity,
        side = false,
        hit = null;
      // Room edges participate in the same sweep. A late clamp could put a
      // body inside a tile after its unbounded path cleared a corner.
      if ((dx > 0 && x + dx >= right) || (dx < 0 && x + dx <= left)) {
        first = ((dx > 0 ? right : left) - x) / dx;
        side = true;
        hit = { x: right + w, r: left - w };
      }
      if (dy < 0 && y + dy <= top && (top - y) / dy < first) {
        first = (top - y) / dy;
        side = false;
        hit = { y: top - h, h: 0 };
      }
      for (const s of rects) {
        if (
          Math.max(x, x + dx) < s.x - w - EPS ||
          Math.min(x, x + dx) > s.r + w + EPS ||
          Math.max(y, y + dy) < s.y - EPS ||
          Math.min(y, y + dy) > s.y + s.h + h + EPS
        )
          continue;
        let contact;
        if (s.thin) {
          if (!oneWay || dy <= EPS || y > s.y + EPS) continue;
          const time = (s.y - y) / dy,
            xx = x + time * dx;
          if (xx <= s.x - w + EPS || xx >= s.r + w - EPS || time > 1 + EPS)
            continue;
          contact = { time, side: false };
        } else
          contact = sweep(x, y, dx, dy, s.x - w, s.y, s.r + w, s.y + s.h + h);
        if (
          !contact ||
          contact.time < -EPS ||
          contact.time > first ||
          (contact.time === first && contact.side)
        )
          continue;
        first = contact.time;
        side = contact.side;
        hit = s;
      }
      if (!hit) {
        x += dx;
        y += dy;
        break;
      }
      first = clamp(first, 0, 1);
      x += dx * first;
      y += dy * first;
      if (side) {
        x = dx > 0 ? hit.x - w : hit.r + w;
        if (
          grounded &&
          step > 0 &&
          hit.y >= top &&
          y > hit.y &&
          oy - hit.y <= step &&
          oy >= hit.y &&
          !rects.some((s) => inside(x + Math.sign(dx) * 0.01, hit.y, s, w, h))
        ) {
          y = hit.y;
          dx *= 1 - first;
          dy = 0;
          m.vy = 0;
          continue;
        }
        wall = Math.sign(dx);
        m.vx = 0;
        dx = 0;
        dy *= 1 - first;
      } else {
        if (dy < 0) {
          ceiling = true;
          y = hit.y + hit.h + h;
        } else y = hit.y;
        m.vy = 0;
        dy = 0;
        dx *= 1 - first;
      }
    }
    if (x < left || x > right) {
      wall = x < left ? -1 : 1;
      m.vx = 0;
    }
    if (y < top) {
      ceiling = true;
      m.vy = Math.max(0, m.vy);
    }
    m.x = x = clamp(x, left, right);
    m.y = y = Math.max(y, top);
    if (m.vy >= 0 && !ceiling) {
      const gap = grounded ? stick : 0;
      for (const s of rects) {
        if (
          (s.thin && !oneWay) ||
          x <= s.x - w + EPS ||
          x >= s.r + w - EPS ||
          s.y < y - EPS ||
          s.y > y + gap + EPS ||
          (floor && floor.y <= s.y)
        )
          continue;
        floor = s;
      }
      if (floor) {
        m.y = floor.y;
        m.vy = 0;
      }
    }
    m.ground = !!floor;
    return { wall, ceiling, floor, blocked: !!wall || ceiling };
  }
  return { body, campaign, missions, resolve, cast, clearPath, fit };
})();
