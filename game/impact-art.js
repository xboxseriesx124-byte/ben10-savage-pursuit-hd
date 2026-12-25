// Finisher inks in viewport space. Time, facing and position come from the
// combat simulation, so a paused or slowed hit holds every mark in place.
window.ImpactArt = (() => {
  "use strict";
  const { PI, cos, sin, min, max, abs } = Math;
  const tau = 2 * PI,
    ink = "#070d1c",
    paper = "#fff4c9";
  const unit = (n) => min(1, max(0, n));
  const smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x));
  const out = (x) => 1 - (1 - unit(x)) ** 3;

  // Stable variations in angle, width, spacing and length. Drawing an effect
  // must never change the random sequence used for enemies and item drops.
  const marks = Array.from({ length: 68 }, (_, i) => {
    const wave = (k) => 0.5 + 0.5 * sin((i + k) * (47.11 + k * 13.7));
    return [wave(1), wave(4), wave(9), wave(7)];
  });

  function draw(c, { w, h, x, y, dir = 1, progress: p, style, boss, color }) {
    if (!(p > 0 && p < 1 && w > 0 && h > 0) || !Number.isFinite(x + y)) return;
    const energy = style === "energy",
      rush = style === "rush";
    const accent = color || (energy ? "#58dfff" : rush ? "#85ff45" : "#ffb538");
    const light = energy ? "#c9ffff" : rush ? "#ddffb2" : paper;
    const scale = h / 400,
      facing = dir < 0 ? -1 : 1;
    const w0 = w / scale,
      cx = (facing < 0 ? w - x : x) / scale,
      cy = y / scale;
    const frame = smooth(p / 0.2) * smooth((1 - p) / 0.22);
    const wind = smooth(p / 0.45),
      struck = p >= 0.46;
    const age = (p - 0.46) / 0.54,
      life = unit(age);
    const shock = smooth((0.8 - age) / 0.72),
      size = boss ? 1.34 : 1;
    const depth = frame * (0.29 + 0.32 * wind + (struck ? 0.39 * shock : 0));
    const alpha = c.globalAlpha;

    function paint(fill, opacity) {
      c.globalAlpha = alpha * unit(opacity);
      c.fillStyle = fill;
      c.fill();
    }
    function shard(ax, ay, bx, by, cx, cy, fill, opacity) {
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.lineTo(cx, cy);
      paint(fill, opacity);
    }
    // A brush mark narrows along both ends. The uneven inner contour gives
    // each shock wave a distinct edge without covering the contact point.
    function arc(r, a, span, width, fill, opacity) {
      if (opacity <= 0) return;
      const b = a + span;
      c.beginPath();
      c.arc(0, 0, r, a, b);
      for (let j = 12; j >= 0; --j) {
        const f = j / 13,
          t = a + span * f;
        const d = r - width * sin(f * PI) * (1.15 - f * 0.35);
        c.lineTo(d * cos(t), d * sin(t));
      }
      paint(fill, opacity);
    }

    c.save();
    const viewport = new Path2D();
    viewport.rect(0, 0, w, h);
    c.clip(viewport);
    c.lineJoin = "bevel";
    c.translate(x, y);
    c.scale(scale * facing, scale);
    const shade = c.createRadialGradient(0, 0, 70, 0, 0, w0 * 0.64);
    shade.addColorStop(0, "rgba(6,11,27,0)");
    shade.addColorStop(0.66, "rgba(6,11,27,.37)");
    shade.addColorStop(1, "rgba(6,11,27,.81)");
    c.globalAlpha = alpha * depth;
    c.fillStyle = shade;
    c.fillRect(-cx, -cy, w0, 400);

    // Perspective hatching starts at the exact screen edge. As the strike
    // winds up the lines converge, then spring away from the fighters.
    const pull = struck ? 1 - out(life * 1.25) : wind;
    for (let i = 0; i < marks.length; ++i) {
      const [u, v, q, z] = marks[i];
      const a = ((i + u * 0.79) * tau) / marks.length;
      const dx = cos(a),
        dy = sin(a);
      const edge = min(
        (dx < 0 ? -cx : w0 - cx) / dx,
        (dy < 0 ? -cy : 400 - cy) / (dy || 0.0001),
      );
      const keepClear = dx < 0 && abs(dy) < 0.39 ? 218 : 108;
      if (edge < keepClear + 28 || (rush && abs(dx) > 0.65)) continue;
      const tip = max(
        keepClear,
        edge * (0.92 - 0.19 * v - (0.14 + 0.19 * q) * pull),
      );
      const len = edge + 16,
        wide = 1.2 + 5.4 * z;
      const bx = dx * len,
        by = dy * len;
      shard(
        bx - dy * wide,
        by + dx * wide,
        bx + dy * wide,
        by - dx * wide,
        dx * tip,
        dy * tip,
        ink,
        0.77 * depth,
      );
      if (i % 3 !== 1) {
        const w1 = wide * 0.34,
          d = 6 + 4 * u;
        shard(
          bx - dy * d,
          by + dx * d,
          bx - dy * (d + w1),
          by + dx * (d + w1),
          dx * tip - dy * d * 0.5,
          dy * tip + dx * d * 0.5,
          i % 3 ? light : accent,
          0.78 * depth,
        );
      }
    }
    if (rush) {
      c.save();
      c.rotate(-0.115);
      for (let i = 0; i < 28; ++i) {
        const [u, v, z, q] = marks[i];
        const yy = (i % 2 ? 51 : -94) + (i % 2 ? 1 : -1) * (11 * i + 15 * u);
        const tail = -cx - 380 + ((p * 1.13 + q) % 1) * (w0 + 460);
        const length = 70 + z * 170;
        shard(
          tail,
          yy,
          tail + length,
          yy - 2 - 7 * v,
          tail + length * 0.56,
          yy + 1,
          ink,
          depth * 0.7,
        );
        shard(
          tail + length * 0.34,
          yy,
          tail + length + 60,
          yy - 3,
          tail + length * 0.75,
          yy + 1.6,
          i % 3 ? accent : light,
          depth * 0.76,
        );
      }
      c.restore();
    }

    c.save();
    c.scale(size, size);
    // Small charging motes sweep in towards the hit. Keep the horizontal
    // approach open on the attacker's side, including mirrored finishers.
    if (!struck) {
      if (energy) {
        const radius = 62 + 75 * (1 - wind);
        for (let i = 0; i < 3; ++i) {
          const a = (i * tau) / 3 - 2.25 * wind;
          arc(radius, a, 0.87, 4, ink, 0.44 * wind);
          arc(radius - 1, a, 0.8, 2.2, accent, 0.98 * wind);
          arc(radius + 6, a + 0.13, 0.59, 1.8, light, 0.8 * wind);
        }
      }
      for (let i = 0; i < 13; ++i) {
        const [u, v, q] = marks[i];
        const a = -2.42 + i * 0.39 + 0.26 * u + (energy ? 0.42 * wind : 0);
        const r = 52 + 104 * (1 - wind) + 31 * q;
        const d = r + 9 + v * 21;
        shard(
          r * cos(a),
          r * sin(a),
          d * cos(a + 0.018),
          d * sin(a + 0.018),
          d * cos(a),
          d * sin(a),
          i % 3 ? accent : light,
          wind * 0.85,
        );
      }
    } else {
      const spread = out(life * 1.45),
        impact = smooth(1 - life * 2.35);
      // A cut-paper corona of long and short tapered blades. The energy
      // version breaks into forks; the rush version carries its force ahead.
      const n = energy ? 12 : rush ? 9 : 15;
      for (let i = 0; i < n; ++i) {
        const [u, v, q] = marks[i + 18];
        const a = (-0.5 + (i + 0.22 * u) / (n - 1)) * (rush ? 2.83 : 4.77);
        const r = 47 + 9 * u + spread * (53 + 26 * q);
        const len =
          (i % 2 ? 33 : 65) *
          (1 + 0.61 * v) *
          (rush ? 1.32 : 1) *
          (1 - 0.72 * spread);
        const wide = 4 + 6 * q;
        c.save();
        c.rotate(a);
        c.beginPath();
        c.moveTo(r, -wide * 0.52);
        c.lineTo(r + len * 0.29, -wide);
        c.lineTo(r + len * 0.25, -wide * 0.35);
        c.lineTo(r + len, energy ? -13 : 1);
        c.lineTo(r + len * 0.28, wide * 0.42);
        c.lineTo(r + len * 0.46, wide * 0.95);
        c.lineTo(r + 2, wide * 0.38);
        paint(ink, impact * 0.94);
        shard(
          r + 2,
          -2,
          r + len * 0.82,
          energy ? -10 : 1,
          r + 5,
          wide * 0.38,
          accent,
          impact,
        );
        shard(
          r + 4,
          -1,
          r + len * 0.55,
          energy ? -5 : 1,
          r + 7,
          2,
          light,
          impact,
        );
        c.restore();
      }
      c.save();
      c.translate(rush ? 28 * spread : 5 * spread, 0);
      if (rush) {
        c.rotate(-0.14);
        c.scale(0.6, 1.04);
      }
      if (energy) {
        c.rotate(-0.37 + life * 0.65);
        c.scale(1.16, 0.88);
      }
      const ring = (rush ? 82 : 57) + (rush ? 96 : 81) * spread;
      const sweep = (energy ? 1.05 : 0.23) * spread;
      for (let i = 0; i < 4; ++i) {
        const [u, v] = marks[i + 4];
        const a = -2.34 + 1.29 * i + sweep;
        const r = ring + 6 * u;
        arc(r + 3, a - 0.05, 1.15, 9 + 5 * v, ink, shock * 0.87);
        arc(r, a, 1.01, 7 + 3 * v, accent, shock);
        arc(r - 2, a + 0.06, 0.86, 2.4, light, shock);
        arc(r + 10, a + 0.2, 0.54, 2.3, light, shock * 0.8);
      }
      if (energy || boss) {
        const outer = ring * (1.18 + 0.1 * life);
        for (let i = 0; i < 6; ++i) {
          const a = (i * tau) / 6 - 0.84 * spread;
          arc(outer, a, 0.71, 3.5, accent, shock * 0.83);
          arc(outer + 5, a + 0.11, 0.48, 1.6, light, shock * 0.74);
        }
      }
      c.restore();

      if (rush) {
        c.save();
        c.rotate(-0.115);
        for (let i = 0; i < 10; i++) {
          const [u, v] = marks[i];
          const yy = (i % 2 ? 47 : -85) + (i % 2 ? 1 : -1) * (i * 5 + u * 12);
          const head = 17 + spread * (92 + v * 102),
            tail = head - (150 + u * 130) * (1 - 0.7 * life);
          shard(
            tail,
            yy + 1,
            head,
            yy - 6,
            head - 21,
            yy + 5,
            ink,
            shock * 0.92,
          );
          shard(
            tail + 18,
            yy + 1,
            head + 13,
            yy - 4,
            head - 24,
            yy + 3,
            accent,
            shock,
          );
          shard(
            tail + 66,
            yy + 1,
            head,
            yy - 2,
            head - 25,
            yy + 1,
            light,
            shock,
          );
        }
        c.restore();
      } else if (energy) {
        // Forked discharges travel with the pressure front, not the camera.
        for (let i = 0; i < 6; i++) {
          const [u, v] = marks[i + 8];
          c.save();
          c.rotate(-2.25 + i * 0.88 + 0.28 * u);
          c.translate(54 + 65 * spread, 0);
          const l = (62 + 42 * v) * (1 - 0.47 * spread);
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(l * 0.48, -15);
          c.lineTo(l * 0.42, 1);
          c.lineTo(l, -12);
          c.lineTo(l * 0.29, 11);
          c.lineTo(l * 0.32, -3);
          c.closePath();
          c.lineWidth = 3;
          c.strokeStyle = ink;
          c.globalAlpha = alpha * shock * 0.69;
          c.stroke();
          paint(accent, shock);
          shard(0, 0, l * 0.44, -12, l * 0.33, -5, light, shock);
          shard(l * 0.34, 8, l * 0.44, 3, l, -12, light, shock);
          c.restore();
        }
      }

      // Small fragments keep travelling while the big marks decay. Each
      // has a fixed velocity, rotation and downward acceleration.
      for (let i = 0; i < (boss ? 33 : 22); ++i) {
        const [u, v, q, z] = marks[i + 13];
        const f = unit((life - 0.12 * q) / (1 - 0.12 * q));
        if (f <= 0) continue;
        const a = (u - 0.5) * (rush ? 2.95 : 4.65) - 0.39;
        const d = 50 + (88 + 130 * v) * f * (1.6 - 0.6 * f);
        const len = (0.72 + q * 0.6) * (1 - f * f);
        c.save();
        c.translate(
          cos(a) * d + (rush ? 103 : 18) * f,
          sin(a) * d + (energy ? 40 : 115) * f * f,
        );
        c.rotate(a + (z - 0.5) * f * 7);
        c.scale(len, len);
        const opacity = smooth(f * 10) * smooth((1 - f) * 2.1);
        if (i % 3 === 0) {
          shard(-8, 0, 2, -4, 6, 3, ink, opacity);
          shard(-5, 0, 2, -3, 1, 1, accent, opacity);
        } else {
          shard(-12, 0, 4, -2.4, 7, 1, accent, opacity);
          shard(-8, 0, 2, -0.8, 6, 0.8, light, opacity);
        }
        c.restore();
      }
    }
    c.restore();

    // Let the matte breathe in and out. Only its leading corner carries
    // color, leaving the top and bottom edges quiet for the existing UI.
    c.translate(-cx, -cy);
    const band = (boss ? 23 : 17) * frame;
    c.fillStyle = ink;
    c.globalAlpha = alpha * 0.93 * frame;
    c.fillRect(0, 0, w0, band);
    c.fillRect(0, 400 - band, w0, band);
    const reach = w0 * (0.08 + 0.11 * pull);
    shard(0, band, reach, band, 0, band - 3, accent, frame * 0.8);
    shard(
      w0,
      400 - band,
      w0 - reach,
      400 - band,
      w0,
      403 - band,
      accent,
      frame * 0.8,
    );
    c.restore();
  }
  return { draw };
})();
