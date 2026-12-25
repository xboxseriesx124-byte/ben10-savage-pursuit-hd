/* Original articulated side poses based on the supplied Upgrade and
   Ghostfreak sheets. Coordinates are logical game units, facing right. */
(() => {
  "use strict";
  const ink = "#090b18",
    carbon = "#0b0f1e",
    slate = "#2a3043",
    ice = "#f7fbff",
    lime = "#b4ff0a",
    signal = "#77de18",
    lavender = "#b3b3c8",
    night = "#535371";
  const { sin, cos, PI, hypot, min, max, atan2, sqrt } = Math;
  const cache = new Map();
  function shape(d) {
    if (typeof d !== "string") return d;
    if (!cache.has(d)) cache.set(d, new Path2D(d));
    return cache.get(d);
  }
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  function painter(c) {
    function paint(d, fill, stroke = ink, w = 1.2) {
      const path = shape(d);
      if (fill) {
        c.fillStyle = fill;
        c.fill(path);
      }
      if (stroke) {
        c.lineWidth = w;
        c.strokeStyle = stroke;
        c.stroke(path);
      }
    }
    const flat = (d, col) => paint(d, col, null);
    const line = (d, col = ink, w = 0.85) => paint(d, null, col, w);
    function dot(x, y, rx, ry, col, edge, w = 1) {
      const p = new Path2D();
      p.ellipse(x, y, rx, ry, 0, 0, PI * 2);
      paint(p, col, edge || null, w);
    }
    function grad(x, y, b, d, ...colors) {
      const g = c.createLinearGradient(x, y, b, d);
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    function joint(x, y, a, sx = 1, sy = 1) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(sx, sy);
    }
    function badge(x, y, r, a) {
      joint(x, y, a, r * 0.088, r * 0.1);
      dot(
        0,
        0,
        10,
        10,
        grad(0, -10, 0, 10, "#ecffff", "#51566b", "#171a2c"),
        ink,
        2.3,
      );
      dot(0, 0, 8.15, 8.15, "#02040b");
      flat(
        "M-5.5 -5.25 Q0 -9.1 5.5 -5.25 L1.05 0 L5.5 5.25 Q0 9.1 -5.5 5.25 L-1.05 0 Z",
        grad(0, -6, 0, 6, ice, ice, "#c2f3d9"),
      );
      line("M-8 -4 Q-6 -8 -2 -8.5", ice, 1.15);
      c.restore();
    }
    return { paint, flat, line, dot, grad, joint, badge };
  }
  // Keep the strike keyframes independent from the locomotion phase.
  function sequence(mode, q, motion) {
    const move =
      mode === "attack" ? (motion?.special ? 4 : motion?.combo || 0) : 0;
    const hit = move === 4 ? 0.4 : 0.25;
    const pull = move ? sin(PI * smooth(q / hit)) : 0;
    const drive = move
      ? smooth((q - hit * 0.54) / (hit * 0.46)) *
        (1 -
          smooth((q - (move === 4 ? 0.77 : 0.52)) / (move === 4 ? 0.23 : 0.48)))
      : 0;
    const kick = move ? sin(PI * smooth((q - hit) / 0.19)) : 0;
    return { move, pull, drive, kick };
  }
  function upgrade(c, t, mode, k, p, motion) {
    const { paint, flat, line, dot, grad, joint, badge } = p;
    const landing = motion?.landing ?? 0,
      apex = motion?.apex ?? 0;
    const gait = mode === "hurt" ? mode : (motion?.state ?? mode),
      run = gait === "move" ? smooth(motion?.speed ?? 1) : 0,
      jump = gait === "jump",
      fall = gait === "fall",
      drop =
        motion && (jump || fall)
          ? (fall ? 0.4 : 0) + (fall ? 0.6 : 0.4) * smooth(motion.airQ ?? 0)
          : +fall,
      hurt = mode === "hurt";
    const { move, pull, drive, kick } = sequence(mode, k, motion);
    const over = move === 4,
      cannon = move === 2,
      heavy = move === 3;
    // Alternate the two arm flashes with the three optical releases.
    const firing = (q) => 1 - smooth(Math.abs(k - q) / 0.065);
    const rapid = over
      ? drive * max(firing(0.4), firing(0.58), firing(0.76))
      : 0;
    const shot = mode === "attack",
      snap = move
        ? drive
        : shot
          ? smooth((k - 0.16) / 0.2) * (1 - smooth((k - 0.69) / 0.31))
          : 0;
    const wind = move ? pull : shot ? sin(PI * smooth(k / 0.29)) : 0;
    const cycle = motion?.phase ?? t * 13.1,
      rock = sin(t * 3.5);
    const hipX = (hurt ? -4 : run ? -1 : 0) - 2 * wind;
    const hipY =
      -26 +
      0.62 * rock * (1 - run) +
      run * (1.5 + 1.5 * cos(2 * cycle)) +
      5.1 * landing -
      1.6 * apex +
      (heavy ? 6.4 : over ? -0.3 : 2.7) * snap -
      (heavy ? -3.8 : over ? -5 : 1.5) * wind +
      (hurt ? 3 : 0);
    const shoulderX =
      3 +
      5 * run -
      8 * hurt +
      (jump || fall ? 2 - 4 * drop : 0) +
      2.6 * landing -
      5 * wind +
      (over ? -1.5 : heavy ? 7 : 4) * snap -
      4 * kick -
      1.8 * rapid;
    const shoulderY =
      hipY - 24 + 2.2 * run + 2.3 * snap + 1.4 * hurt + rock * 0.5;
    const pulse = 0.5 + 0.5 * sin(6 * t);
    const circuit = (d, far = false, width = 1.24) => {
      line(d, far ? "#5d941c" : snap > 0.6 ? "#d4ff53" : lime, width);
      if (!far && snap > 0.2) line(d, "#eeffc1", width * 0.32);
    };
    // Solve each knee from its hip and contacting ankle. A lifted foot
    // swings through in the second half of its cycle.
    function leg(front) {
      const sign = front ? -1 : 1,
        phase = cycle + (front ? 0 : PI);
      const x0 = hipX + sign * 3.25,
        y0 = hipY;
      const swing = run ? max(0, -sin(phase)) : 0;
      let x1 = sign * (11 + 3 * snap),
        y1 = -5.15;
      if (run) {
        x1 += (16 * cos(phase) - 3 - x1) * run;
        y1 -= 12 * swing * run;
      }
      if (jump || fall) {
        x1 = front ? -13 + 5 * drop : 9 + drop;
        y1 = (front ? -9 : -14 + 8.75 * drop) - (front ? 5.5 : 3.1) * apex;
        x1 += 4 * apex;
      }
      if (hurt) x1 = sign * 10 + 1;
      const dx = x1 - x0,
        dy = y1 - y0,
        d = hypot(dx, dy);
      const r =
        sqrt(max(0, 13.9 * 13.9 - (d * d) / 4)) * (run || jump ? 0.96 : 0.62);
      const kneeX = (x1 + x0) / 2 + (dy / d) * r,
        kneeY = (y0 + y1) / 2 - (dx / d) * r;
      const outline = new Path2D();
      outline.moveTo(x0, y0);
      outline.quadraticCurveTo(
        kneeX * 1.5 - (x0 + x1) * 0.25,
        kneeY * 1.5 - (y0 + y1) * 0.25,
        x1,
        y1,
      );
      line(outline, ink, 10.1);
      line(outline, front ? "#181f30" : "#151b2a", 8.2);
      c.save();
      c.translate(1.3, -0.3);
      line(outline, front ? "#bacadb" : "#8390a7", 6.5);
      c.translate(0.4, -0.7);
      line(outline, front ? ice : "#bac4d4", 4.6);
      c.restore();
      joint(x1, y1, front && jump ? 0.6 : swing * 0.95);
      paint(
        "M-4 -.5 Q-5 2.5 -4 4.55 L7.5 4.55 C8.5 2.7 6.5 1.4 3 .3 L2 -1.6",
        front ? "#cfdfed" : "#65778a",
        ink,
        1.05,
      );
      flat("M-4 -1 Q-5 2.5 -4 4.55 L-1 4.55 Q-2 1.5 -1 -1Z", carbon);
      flat(
        "M-.5 -2 L1.8 -3 C3.7 1 6.3 1.2 6.8 3 L-.2 3Z",
        front ? ice : "#c1cede",
      );
      c.restore();
    }
    function arm(front) {
      const side = front ? -1 : 1;
      const swing = run
        ? 0.77 * cos(cycle) * side * run * (1 - 0.57 * snap)
        : 0.045 * sin(3 * t + side);
      let upper = front ? 0.49 : -0.48,
        lower = front ? -0.12 : 0.21;
      upper += swing + side * 0.22 * wind + (front ? 0.27 : -0.48) * snap;
      lower += swing * 0.7 - 0.28 * run + (front ? 0.46 : -0.29) * snap;
      if (jump || fall) {
        upper =
          (front ? 1 + 0.13 * drop : -1.55 + 0.48 * drop) +
          (front ? 0.17 : -0.21) * snap;
        lower =
          (front ? 0.64 - 0.18 * drop : -2.14 + 1.87 * drop) +
          (front ? 0.27 : -0.14) * snap;
      }
      if (hurt) {
        upper -= 0.6;
        lower -= 0.91;
      }
      // Align both articulated forearms independently. The elbow stays
      // attached even when the lower arm grows into a muzzle.
      const beamArm = (cannon && !front) || over;
      const flash = over ? firing(front ? 0.49 : 0.67) : kick;
      const recoil = over ? flash : kick;
      if (move) {
        let a, b;
        if (beamArm) {
          a = (front ? -1.18 : -1.41) + (front ? 0.25 : 0.18) * recoil;
          b =
            (front ? -1.52 : -1.68) -
            0.14 * recoil +
            0.24 * (motion?.lookY || 0);
        } else if (heavy) {
          a = front ? 0.82 : -0.55;
          b = front ? -1.26 : -1.8;
        } else {
          a = front ? (cannon ? 1.13 : 0.92) : -1.12;
          b = front ? (cannon ? -0.57 : 0.41) : -0.83;
        }
        // Anticipation. Heavy shots brace the arms, the cannon winds
        // below the shoulder and the barrage opens both elbows.
        if (over) {
          upper -= 0.89 * side * pull;
          lower -= 0.98 * side * pull;
        } else if (heavy) {
          upper -= 0.55 * side * pull;
          lower -= 1.27 * pull;
        } else if (cannon) {
          upper += (front ? 0.43 : -0.6) * pull;
          lower -= (front ? 0.75 : 1.26) * pull;
        }
        upper += (a - upper) * drive;
        lower += (b - lower) * drive;
      }
      const sx = shoulderX + (front ? -8.7 : 6),
        sy = shoulderY + 1.3;
      const fill = front
        ? grad(-6, 0, 6, 0, "#202739", carbon, "#101527")
        : "#101525";
      const light = front ? ice : "#9daac0";
      joint(sx, sy, upper, front ? 1 : -1, 1);
      paint(
        "M3 -3 Q-1 -8 -5 -3 C-8 1 -6.5 11 -5 17 L5.3 18 C3.3 11 6 4 3 -3Z",
        fill,
        ink,
        1.2,
      );
      flat("M3 -2 Q2 4 -.5 8 L1 12 L.3 17 L4.9 18 C3.3 9 6 4 3 -2Z", light);
      flat("M-5.5 4 Q-5 -3 -.8 -3.4 L-3.6 .3 Z", front ? "#3b4256" : slate);
      circuit(
        "M-5.4 7 L-2.5 4.7 L-2.5 1 L.6 -1.1 M-5.2 12 L-2.4 14 L-2.5 17",
        !front,
      );
      dot(-0.2, 15.8, 5.75, 4.35, ink);
      dot(-0.2, 15.8, 4.65, 3.45, carbon);
      dot(1.95, 15.6, 2.34, 3, light);
      c.translate(0.2, 16.1);
      c.rotate((lower - upper) * (front ? 1 : -1));
      paint(
        "M-5.2 -2 C-8 3 -9 12 -6.7 20 Q-2.4 23 5.7 19 L4.9 13 Q6 3 4.7 -1",
        fill,
        ink,
        1.25,
      );
      flat("M-.4 -1 L4.3 -2 C5.5 9 2 11 5.7 18 L1 18 Q-1.3 13 1.3 7Z", light);
      flat("M-6.2 2 Q-8 7 -7.1 13 L-5.7 9Z", front ? "#41485b" : slate);
      circuit(
        "M-6.5 4 L-4.1 5.8 L-4.1 10.4 L-7 13 M-4.1 10.4 L-1.6 12.1 L-1.6 17.4 L-4.9 19 M-1.6 12.1 L-.8 9.8",
        !front,
        1.45,
      );
      dot(-4.15, 5.8, 1, 1, front ? lime : signal);
      const curl = 0.22 * rock + 0.15 * side + 0.52 * snap + 0.28 * run;
      c.translate(-0.2, 17.7);
      if (beamArm && drive > 0.01) {
        c.save();
        c.globalAlpha *= smooth(drive / 0.48);
        // Fold the fingers inside a telescoping, split-rail barrel.
        joint(0, -2, 0, 1 + 0.15 * drive, 1);

        const rail = drive * (12 - 2 * flash);
        paint("M-6 -4L-8 0L-6 6L-3 7L4 7L6 3L6 -3Z", slate, ink, 1.1);
        line("M-6 1L-3 4L3 4L5 1", lime, 1.4);
        joint(0, 4, 0, 1, drive);
        paint("M-4 -2L-4 10H4V-2Z", carbon);
        for (const side of [-1, 1]) {
          joint(5 * side, 0, 0, side, 1);
          paint("M0 -1L2 1V10L-1 12L-2 7L-2 1Z", carbon, ink, 0.95);
          flat("M-1 1H.5V9L-1 10Z", lime);
          c.restore();
        }
        c.restore();
        joint(0, 4 + rail * 0.83, 0, 1, drive);
        dot(0, 0, 4.5, 1.85, ink, lime, 1);
        dot(0, 1, 2.4 + flash * 2.5, 1.7 + flash * 1.5, ice);
        if (flash > 0.05) {
          joint(0, 1, 0, flash, flash);
          flat("M-4 .2L0 14L1 5L3 8L3 1L7 -3L0 -1L-7 -3Z", lime);
          flat("M-2 0L0 9L2 0Z", ice);
          c.restore();
        }
        c.restore();
        c.restore();
        c.restore();
      }
      if (beamArm) {
        c.globalAlpha *= 1 - smooth(drive / 0.7);
        c.scale(1 - 0.98 * drive, 1 - 0.98 * drive);
      }
      c.rotate(-0.15 + 0.1 * rock);
      paint("M-6.8 -1 Q-7 4 -5.6 6.5 L3 7 Q6 4 5 .1", carbon, ink, 1);
      flat("M.3 0 L4 -.5 L3 4 Q.4 6 -3 5 Z", light);
      for (let i = 0; i < 3; i++) {
        joint(
          -4.7 + i * 3.15,
          3.3,
          (i - 1) * -0.18 - curl * 0.45,
          1,
          1 - i * 0.085,
        );
        paint(
          "M-1.65 0 Q-2 5 1.5 7.6 L4.5 7.2 Q1.7 5 1.6 0",
          front ? "#151929" : "#171c2c",
          ink,
          1.15,
        );
        line("M-1 1 Q-1 4 1.1 5.4", front ? "#4a5168" : slate, 0.7);
        c.restore();
      }
      paint("M4.5 -.2 Q8 2.5 7 5 L4 7.2 L4.2 4.5 L2.3 2", carbon, ink, 1);
      c.restore();
    }
    leg(false);
    arm(false);
    leg(true);
    // A continuous tapered torso links the pelvis to the moving shoulder girdle.
    const body = new Path2D();
    body.moveTo(hipX - 6, hipY + 2);
    body.bezierCurveTo(
      hipX - 10,
      hipY - 11,
      shoulderX - 16,
      shoulderY + 4,
      shoulderX - 9,
      shoulderY - 3,
    );
    body.bezierCurveTo(
      shoulderX,
      shoulderY - 9,
      shoulderX + 12,
      shoulderY - 3,
      shoulderX + 11,
      shoulderY + 4,
    );
    body.bezierCurveTo(
      shoulderX + 10,
      shoulderY + 11,
      hipX + 7,
      hipY - 12,
      hipX + 6,
      hipY + 3,
    );
    body.quadraticCurveTo(hipX, hipY + 5, hipX - 6, hipY + 2);
    paint(
      body,
      grad(hipX - 8, hipY, shoulderX + 6, shoulderY, "#b3c4d6", ice, "#fff"),
      ink,
      1.4,
    );
    c.save();
    c.clip(body);
    const rim = new Path2D();
    rim.moveTo(hipX - 3, hipY + 5);
    rim.bezierCurveTo(
      hipX - 3,
      hipY - 16,
      shoulderX - 9,
      shoulderY + 10,
      shoulderX - 7,
      shoulderY + 4,
    );
    rim.lineTo(shoulderX + 3, shoulderY + 7);
    rim.lineTo(shoulderX + 9, shoulderY + 0.5);
    rim.lineTo(shoulderX + 14, shoulderY + 1);
    rim.lineTo(shoulderX + 15, shoulderY - 11);
    rim.lineTo(shoulderX - 24, shoulderY - 10);
    rim.lineTo(hipX - 28, hipY + 8);
    flat(rim, carbon);
    c.restore();
    // The front thigh flows into the white abdomen.
    joint(hipX - 3.25, hipY, 0);
    flat(
      "M-1 2.6 L2 2.4 Q4 4 4.5 5.2 L-.6 5.1Z",
      grad(0, 2, 0, 5, "#d4dfec", "#d6e1ef", ice),
    );
    c.restore();
    joint(shoulderX, shoulderY, 0);
    flat("M-10 2 Q-6 -4 -1 -7 L8 -6 L10 1 Q7.1 .6 3.1 7Z", carbon);
    circuit("M-7 -.1 L-4.4 1 L-2.5 -.1 L-2.7 -4 M8 1 L6 -.5 L6 -4");
    badge(4.6, 10.6, 3.8, 0.11);
    c.restore();
    arm(true);
    const hx = shoulderX + 3.4 + (heavy ? 7 : 4.8) * snap,
      hy = shoulderY - 9.6 + 1.6 * snap - 0.75 * rock;
    joint(hx, hy, 0.08 + 0.11 * run - 0.17 * hurt - 0.08 * snap);
    paint(
      "M-8 8 Q-5 5 -6 1 C-7 -5 -4 -8 0 -8 Q6 -8 6.3 -1.8 Q7 4 3.8 6 L1 9 L-3.8 13Z",
      carbon,
      ink,
      1.35,
    );
    flat("M-5 -2 Q-4.7 -7 .7 -6.7 L-2.8 -5 L-3.9 1Z", "#333c51");
    circuit(
      "M-6 6 L-3.4 3.4 L-3.5 .5 M-3.7 11 L-3.7 7.5 L-1.2 5.7 L-1.2 2.5 M-2 12 L1.2 8.2 L1.2 5.5 L3.5 3.6",
    );
    // A single optical ring acts as an aperture and contracts to a line on impact.
    const gaze = motion?.lookY || 0,
      weak = (motion?.hp ?? 100) <= 30;
    const blink =
      1 -
      max(
        0.86 * Math.pow(max(0, cos(t * 1.95 - 2.4)), 125) * (1 - snap),
        hurt ? 0.91 * sin(PI * k) : 0,
        landing * 0.64,
        motion?.alert ? 0.38 * (1 - snap) : 0,
        weak ? 0.31 : 0,
      );
    joint(3.6, -0.3 + 1.12 * gaze, -0.04 + gaze * 0.27, 1, blink);
    dot(0, 0, 2.8 + snap, 3.9 + snap, "#223417");
    dot(
      0,
      0,
      2.1 + snap * 0.75,
      3.05 + snap * 0.68,
      carbon,
      hurt ? "#ff8e61" : weak ? "#eba74e" : lime,
      1.25 + pulse * 0.24,
    );
    if (motion?.alert && !hurt) {
      dot(0.47, 0.81 * gaze, 0.85, 1.38, ice);
      line("M-3.9 0H-2.25M2.25 0H3.5", lime, 0.57);
    }
    if ((heavy || over) && snap > 0.02) {
      c.save();
      c.globalAlpha *= snap;
      // The optic forms an accelerating iris during overclock and a
      // concentric lens during the third beam.
      for (let i = 0; i < 3; i++) {
        const r = (5 + i * 3 + (over ? rapid * 2 : kick * 3)) * snap;
        joint(4 + i * 3, 0, 0, 0.43, 1);
        const arc = new Path2D();
        const a = (i % 2 ? -1 : 1) * k * PI * (over ? 9 : 5);
        arc.arc(0, 0, r, a, a + PI * 1.62);
        line(arc, i === 1 ? ice : lime, 1.4);
        c.restore();
      }
      c.restore();
    }
    if (snap > 0.01 && !cannon) {
      dot(0, 0, 2.1 * snap, 3.2 * snap, "#fbffdd");
      if (snap > 0.68) {
        flat(
          "M-.55 -1 L-.2 -6 L.65 -1 L5 0 L.4 .7 L0 5.6 L-.66 .55 L-5 0 Z",
          "#f4ffb7",
        );
        dot(0, 0, 1.6, 1.6, "#fff");
      }
    }
    c.restore();
    c.restore();
  }
  function ghost(c, t, mode, k, p, motion) {
    const { paint, flat, line, dot, grad, joint, badge } = p;
    const landing = motion?.landing ?? 0,
      apex = motion?.apex ?? 0;
    const gait = mode === "hurt" ? mode : (motion?.state ?? mode),
      swim = gait === "move" ? smooth(motion?.speed ?? 1) : 0,
      air = gait === "jump" || gait === "fall",
      down =
        motion && air
          ? (gait === "fall" ? 0.4 : 0) +
            (gait === "fall" ? 0.6 : 0.4) * smooth(motion.airQ ?? 0)
          : +(gait === "fall"),
      up = +air - down,
      hurt = mode === "hurt";
    const { move, pull, drive } = sequence(mode, k, motion);
    const spiral = move === 2,
      shroud = move === 3,
      rift = move === 4;
    const twist = spiral ? sin(PI * 2 * (k - 0.25)) * drive : 0;
    const dive = move
      ? drive
      : mode === "attack"
        ? smooth((k - 0.12) / 0.24) * (1 - smooth((k - 0.59) / 0.41))
        : 0;
    const wind = move
      ? pull
      : mode === "attack"
        ? sin(PI * smooth(k / 0.25))
        : 0;
    const cycle = swim && motion ? (motion.phase ?? t * 4.25) : t * 4.25;
    const drift = sin(t * 3.45),
      wave = sin(cycle),
      tide = cos(cycle);
    const lean = [0.89, 0.72, 0.95, 1.24, -0.12][move] ?? 0.89;
    const tilt =
      0.08 +
      0.24 * swim +
      0.1 * landing -
      0.12 * apex -
      0.18 * up +
      0.35 * down -
      0.34 * hurt +
      lean * dive +
      twist * 0.27 -
      0.25 * wind;
    const cloth = grad(-10, 0, 10, 0, "#88849e", "#d6d4e0", "#ecebf1");
    // The tail is a ribbon through a moving spine. Its normal is evaluated
    // along the curve to keep a tapered contour as the torso rolls forward.
    function tail() {
      const spine = [],
        outer = [],
        inner = [];
      const sweep =
        swim * 9 + dive * (rift ? -9 : 8) - 3 * down + 4 * apex + 6 * landing;
      const curl = rift ? dive * 9 : spiral ? twist * 11 : 0;
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const x =
          -1.8 +
          (1.4 * wave - 9 - sweep) * u +
          sin(6 * u + 6 * k) * curl * u +
          sin(u * 9 - 1.55 + (swim && motion ? cycle : t * 4)) * u * 3.4;
        const y =
          13.5 +
          20.6 * u -
          1.8 * u * u -
          sweep * u * 0.36 +
          1.75 * cos(6 * u + (swim && motion ? cycle : t * 4)) * u;
        spine.push([x, y]);
      }
      for (let i = 0; i < spine.length; i++) {
        const u = i / 32,
          [x, y] = spine[i],
          [x0, y0] = spine[max(i - 1, 0)],
          [x1, y1] = spine[min(i + 1, 32)];
        const d = hypot(x1 - x0, y1 - y0);
        const a = (y1 - y0) / d,
          b = (x0 - x1) / d;
        const w = (7.4 + 1.25 * sin(u * 3 * PI)) * (1 - u) ** 1.14;
        const blend = smooth(u * 2.6);
        outer.push([
          x + w * (a * blend + 0.9 * (1 - blend)),
          y + w * b * blend + 0.5 * (1 - blend),
        ]);
        inner.push([
          x - w * (a * blend + 0.9 * (1 - blend)),
          y - w * b * blend - 0.5 * (1 - blend),
        ]);
      }
      function strip(one, two, col, edge, l) {
        const path = new Path2D();
        for (const v of one) path.lineTo(...v);
        for (let i = two.length - 1; i >= 0; --i) path.lineTo(...two[i]);
        path.closePath();
        paint(path, col, edge, l);
      }
      const shroud = new Path2D(
        "M-8.4 -14 Q-7 -17 -1 -17 Q8.5 -19 10.6 -12 L10.2 -5 L7.6 2 Q7.4 9 4.9 14",
      );
      for (const pt of outer) shroud.lineTo(...pt);
      for (let n = inner.length - 1; n >= 0; n--) shroud.lineTo(...inner[n]);
      shroud.lineTo(-6.5, 8);
      shroud.lineTo(-8.5, -1);
      shroud.quadraticCurveTo(-12, -9, -8.4, -14);
      shroud.closePath();
      flat(shroud, cloth);
      strip(spine, inner, "#9390ac", null);
      flat("M-8.45 13.1 L-6.45 8 L-2.5 9 L-1.7 13.6 L-5.5 14.1 Z", "#9390ac");
      line(shroud, ink, 1.2);
      const slash = new Path2D();
      for (const [x, y] of spine.slice(1, 30)) slash.lineTo(x, y);
      line(slash, night, 0.64);
    }
    function hand(near, flex) {
      const color = near ? "#c3c2d3" : "#9997af";
      paint(
        "M-2.2 -2 L-4 1.4 L-3.5 5.5 L2 6.1 L3.8 1.4 L1.8 -2",
        color,
        ink,
        1,
      );
      flat("M-2.1 -1 L-.8 3 L2 6 L-3 5 L-3.6 1Z", "#83809a");
      for (let i = 0; i < 3; i++) {
        joint(
          -2.9 + 2.7 * i,
          4.4,
          (1 - i) * (0.31 + 0.3 * flex) - 0.08 * wave,
          1,
          i === 1 ? 1.12 : 0.91,
        );
        paint(
          "M-1.08 -.4 Q-1.8 3 -.9 5.1 L1.7 7 L1.1 4.1 L.75 -.3",
          color,
          ink,
          0.78,
        );
        flat("M-.9 4.3 L1.3 4.2 Q1.7 6.6 2.8 8.2 Q-.3 7.1 -.9 4.3Z", ink);
        c.restore();
      }
      paint("M2 .7 L5 1 L6.6 4.3 L5.3 3.7 L3.6 3 L2.6 5", color, ink, 0.9);
      flat("M5 2.6 L6.2 2.7 L6.9 5.4Z", ink);
    }
    function arm(near) {
      const sign = near ? 1 : -1;
      const sway = (near ? wave : tide) * 0.16;
      let upper = near ? 0.76 : -0.45,
        lower = near ? -0.14 : -0.39;
      upper +=
        sway +
        sign * (0.21 * wind + 0.35 * down) +
        (near ? 0.53 : -0.55) * swim +
        (near ? 0.45 : -0.24) * up;
      lower +=
        sway * 0.67 + (near ? 0.41 : -0.67) * swim - 0.52 * down + 0.04 * drift;
      upper += hurt ? -0.48 : 0;
      lower += hurt ? -0.66 : 0;
      // The forward arm reaches first while the trailing shoulder counter-rotates.
      upper += ((near ? 1.31 : -2.32) - upper) * dive;
      lower += ((near ? 0.57 : -2.7) - lower) * dive;
      if (move) {
        // Counter-rotate each wrist relative to the leaning torso.
        let x, y;
        if (rift) {
          x = sign * (1.55 + 0.19 * sin(k * 14));
          y = sign * (2.16 + 0.35 * cos(k * 13));
          upper -= 0.52 * sign * pull;
          lower -= 1.08 * sign * pull;
        } else if (spiral) {
          x = sign * (1.74 + twist * 0.61);
          y = sign * (1.63 + twist * 0.73);
          upper += 0.81 * sign * pull;
          lower += 1.27 * sign * pull;
        } else if (shroud) {
          x = near ? 1.15 : -1.38;
          y = near ? 0.58 : -0.76;
          upper += 0.27 * sign * pull;
          lower += 0.84 * pull;
        } else {
          x = near ? 0.96 : -1.34;
          y = near ? 0.05 : -1.79 + 1.7 * smooth((k - 0.22) / 0.42);
          upper += 0.42 * sign * pull;
          lower += (near ? 0.58 : -1.35) * pull;
        }
        upper += (x - tilt - upper) * drive;
        lower += (y - tilt - lower) * drive;
      }
      const color = near ? "#c4c3d6" : "#9290a7";
      joint(near ? -6.8 : 6.8, near ? -11.9 : -12.8, upper, sign, 1);
      paint(
        "M3.8 -2 Q1.4 -6 -2.7 -2.7 Q-5.5 -.6 -4.1 5.5 L-2.6 14.7 L-.5 16 L2.6 14.6 Q1 10 3.8 4",
        color,
        ink,
        1.12,
      );
      flat(
        "M-3 -1 Q-5 4 -2.4 14 L-.4 15 L-1.3 8 L-.3 6Z",
        near ? "#85819f" : "#686482",
      );
      flat("M1.6 -2.6 L3.2 -.9 L1.4 7 L.4 .4Z", near ? "#efedf6" : lavender);
      line("M-3.7 1.1 L-1.1 4 L-2 5.5 L.1 7.5", night, 0.56);
      dot(-0.15, 13.6, 3.45, 3.3, ink);
      dot(-0.15, 13.6, 2.48, 2.3, color);
      c.translate(0, 14.45);
      c.rotate((lower - upper) * sign);
      paint(
        "M-2.7 -1 L-3.9 2.8 L-2.3 10 L-2 16 L2.1 16 L2.5 8.2 L3 3.1 L1.8 0",
        color,
        ink,
        1.08,
      );
      flat(
        "M-2.1 -.7 L-3.4 2 L-1.7 14.1 L-.4 15 L-.4 5.5Z",
        near ? "#827d9a" : "#65617c",
      );
      line("M-1.7 9 L.6 10.5 L.2 12.2 L1.9 13", night, 0.63);
      c.translate(0, 15);
      c.rotate(0.2 * wave + sign * 0.22 * dive);
      hand(near, dive + down * 0.52);
      if (move === 1 && !near && drive > 0.04) {
        joint(0, 9, 0, drive, drive);
        for (let i = -1; i <= 1; i++) {
          joint(i * 4, 2, 0);
          flat("M-1 0Q15 -4 21 -15Q15 0 1 2Z", i ? "#bf74ff" : "#fbd8ff");
          c.restore();
        }
        c.restore();
      }
      c.restore();
    }
    function tendrils() {
      // Sweep each tip independently around the exposed inner mantle.
      const extend =
        smooth((k - 0.14) / 0.26) * (1 - smooth((k - 0.72) / 0.28));
      if (!extend) return;
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const phase = k * 14 + j * 1.9 + side;
          const root = -8 + j * 8;
          const tipX = side * (35 + 10 * sin(phase) + 7.5 * j) * extend;
          const tipY =
            root + ((j === 2 ? 18 : 27) * (j - 1) + 8 * cos(phase)) * extend;
          const strand = new Path2D();
          strand.moveTo(side * 4, root);
          strand.bezierCurveTo(
            tipX * 0.75,
            root + (j === 0 ? -23 : 20) * extend,
            tipX * 0.55,
            tipY + 21 * sin(phase) * extend,
            tipX,
            tipY,
          );
          line(strand, ink, 5.6);
          line(strand, "#512976", 3.7);
          line(strand, "#ba71f8", 1.1);
          joint(
            tipX,
            tipY,
            atan2(-21 * sin(phase) * extend, tipX * 0.45),
            extend,
            extend,
          );
          paint("M-2 2L0 -3L7 -1L10 -4L8 1L3 3Z", "#ab4dff", ink, 1.1);
          flat("M0 -1L6 0L2 1Z", "#fff2ff");
          c.restore();
        }
      }
    }
    function corkscrew(front) {
      if (drive < 0.03) return;
      joint(0, 0, -tilt);
      const strand = new Path2D();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36 + (front ? 0 : 1)) * PI;
        const x = cos(a) * 41 * drive;
        const y = sin(a) * 12 * drive + sin(2 * a + 12 * k) * 10 * drive;
        strand.lineTo(x, y);
      }
      line(strand, "#421268", 3 * drive);
      line(strand, front ? "#ebccff" : "#ac52fd", 1.3 * drive);
      c.restore();
    }
    joint(
      -0.6 + drift * 1.1 - 4 * wind,
      -36 +
        2 * drift -
        2 * up -
        3 * down +
        1.5 * swim +
        4 * landing -
        2 * apex -
        (rift ? 10 * drive : twist * 5),
      tilt,
    );
    if (rift) tendrils();
    if (spiral) corkscrew(false);
    arm(false);
    tail();
    // Mantle, folded cloak seam, shoulder and floating Omnitrix.

    flat(
      "M-8.8 -10 L-4 -13 L-3 -7 Q-1.6 -2 -3.8 4 L-1.3 11.3 L-3.6 12.7 L-7.7 13 L-5.8 8 L-8.7 -.5Z",
      "#8c88a2",
    );
    flat("M8.8 -12 L8 -3.4 L6.3 .6 L4.5 -.9 L7.1 -8.2Z", "#f4f2f9");
    flat("M-6 9 L1.5 4.5 L8 -2 L7.7 .7 L2.8 6 L-5.5 11Z", ink);
    line("M1 -14.5 Q3 -11 4.3 -10 L4 -8.2 L5.7 -7 Q3.2 -3.7 5.2 .2", ink, 1.15);
    line(
      "M-5.8 8.2 L-4.8 6 L-3.9 5 L-4.1 1.8 M4.5 8 L3 10 L3 12 L.7 13.9",
      night,
      0.63,
    );
    line("M-6.2 10.7 L-3.1 12.1 L-1.8 15.1 L-.6 15.6", night, 0.55);
    badge(3.9, 3.5, 3.6, 0.14);
    arm(true);
    if (shroud && dive > 0.02) {
      for (const side of [-1, 1]) {
        joint(side * 5, -13, 0.16 * side, side * dive, dive);
        paint(
          "M0 -2Q24 -8 19 20L15 12L14 28L8 18L5 34Q-1 20 0 -2Z",
          cloth,
          ink,
          1.25,
        );
        flat("M0 4Q10 -3 15 6L7 4L10 18L4 11L4 20Q1 14 0 4Z", "#7d719a");
        line("M2 0L8 1L10 6L14 10", "#e9d5ff", 1.4);
        c.restore();
      }
    }
    if (spiral) corkscrew(true);
    joint(
      2,
      -19,
      -0.05 + 0.1 * wave - 0.24 * dive - 0.16 * up + (rift ? 0.27 * dive : 0),
    );
    paint(
      "M-6 5 C-4 1 -6 -4 -3 -9 Q-.7 -13.1 4.1 -11.1 Q8 -9.2 8 -3.6 C8 .2 6.8 1.6 6.4 5.1 L4.6 8 L1.8 6.7 L-2 4.1 L-5.6 6Z",
      cloth,
      ink,
      1.26,
    );
    flat(
      "M-4.1 3.8 C-3 -4 -4 -7 .6 -10.5 Q-1 -6 -.7 -3 L1.4 1.1 L1.1 3.7 L3.9 6.9 L-1.7 3.3Z",
      "#8e8aa5",
    );
    flat("M1 -10.5 Q6.6 -11.1 7 -5 L5.9 -6.3 L4.3 -8.45Z", ice);
    line(
      "M5.6 -10.1 L3.3 -7.4 L3.6 -5.5 L2 -3.4 L2.9 -.7 L4.9 1.1 L4.1 3 L5.3 4.5 L4.6 7.6",
      ink,
      1.2,
    );
    line("M-4.5 -.4 L-2.3 1 L-2 2.4 L-.1 3.3", night, 0.59);
    const gaze = motion?.lookY || 0,
      weak = (motion?.hp ?? 100) <= 30;
    const squint = max(
      0.72 * Math.pow(max(0, cos(t * 2.27 - 2.4)), 110),
      hurt ? 0.91 * sin(PI * k) : 0,
      landing * 0.62,
      weak ? 0.48 : 0,
      motion?.alert ? 0.35 * (1 - dive) : 0,
    );
    joint(
      4.19,
      -2.4 + 0.85 * gaze,
      -0.32 + 0.15 * gaze + (motion?.alert ? 0.23 : 0),
      1.09,
      1.15 - squint,
    );
    paint(
      "M-3.2 -1.4 Q-1.3 -3.2 3.3 -2.2 Q3.7 2.8 -.2 2 Q-2.4 1.7 -3.2 -1.4Z",
      "#080414",
      ink,
      0.8,
    );
    c.translate(0.37 * (motion?.alert ? 1 : 0), gaze * 0.38);
    dot(
      0.5,
      -0.27,
      1.75 + dive * 0.43,
      1.85,
      dive > 0.52 ? "#f3a5ff" : "#b449ff",
    );
    dot(0.99, -0.4, weak ? 0.86 : motion?.alert ? 0.36 : 0.57, 1.49, ink);
    dot(0.1, -1, 0.42, 0.5, ice);
    if (dive > 0.36)
      line("M-.8 -.59L-3.2 -.62M2.07 -.57L4.12 -.6", "#ffd5ff", 0.57);
    c.restore();
    c.restore();
    c.restore();
  }
  window.paintSetC = function (c, id, t, state, progress = 0, motion) {
    c.save();
    c.lineCap = c.lineJoin = "round";
    if (id === 12) upgrade(c, t, state, progress, painter(c), motion);
    if (id === 13) ghost(c, t, state, progress, painter(c), motion);
    c.restore();
  };
})();
