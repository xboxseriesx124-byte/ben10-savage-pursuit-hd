// Render combat events in world space under the alien rig. The viewport HUD
// and touch button read the same recharge clock in either campaign.
window.AlienDisplay = (() => {
  "use strict";
  const { PI, sin, cos, min, max, abs } = Math,
    tau = PI * 2,
    ink = "#071523",
    ice = "#f3ffff";
  const unit = (x) => min(1, max(x, 0));
  function field(c, m, f, time, paint) {
    if (f.id === 1) return;
    const quiet = document.body.classList.contains("calm");
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    function line(path, color, width) {
      c.beginPath();
      c.moveTo(path[0], path[1]);
      for (let i = 2; i < path.length; i += 2) c.lineTo(path[i], path[i + 1]);
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    function oval(x, y, w, h, color, width = 1.7) {
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, tau);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    function poly(col, ...xy) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
      c.closePath();
      c.fill();
    }
    const color = f.color;
    if (!quiet && m.special && !m.fired && m.swing) {
      const q = unit((1 - m.swing / m.rate) / 0.4);
      c.save();
      c.translate(m.x, m.y - 32);
      c.rotate(q * 2);
      c.globalAlpha = q * 0.85;
      for (let i = 0; i < 10; i++) {
        c.rotate(tau / 10);
        const r = 24 + 50 * (1 - q) + 5 * sin(i * 11);
        line([r, 0, r + 11, 0], color, 2.5);
        line([r, 0, r + 5, 0], ice, 1);
      }
      c.restore();
    }
    if (!quiet)
      for (const s of m.traces || []) {
        c.save();
        c.globalAlpha = (1 - s.age / 0.19) * 0.48;
        c.translate(s.x, s.y);
        c.scale(s.dir, 1);
        paint(c, f.id, time - s.age, "attack", s.q, {
          ...m.motion,
          special: true,
          combo: 0,
        });
        c.restore();
      }
    const event = m.moveFx;
    if (event && event.id === f.id) {
      const { radius: r, kind, age, duration } = event,
        p = unit(age / duration),
        out = 1 - (1 - p) ** 3;
      c.translate(event.x, event.y);
      c.scale(event.d, 1);
      c.globalAlpha = unit((1 - p) * 1.75) * (quiet ? 0.48 : 1);
      const wave = r * (0.24 + 0.76 * out);
      if (kind === "roots" || kind === "crystal") {
        const crystal = kind === "crystal";
        for (let i = crystal ? 1 : -5; i <= (crystal ? 7 : 5); i++) {
          if (!i) continue;
          const x = (i * r) / (crystal ? 7 : 5),
            growth = unit((p - 0.021 * abs(i)) / 0.21) * unit((1 - p) / 0.37);
          const height = (65 + 27 * (0.5 + 0.5 * cos(i * 19.7))) * growth;
          if (height < 1) continue;
          c.save();
          c.translate(x, 0);
          c.scale(i < 0 ? -1 : 1, 1);
          oval(0, 0, 20 * growth, 4 * growth, color, 2);
          if (crystal) {
            poly(
              ink,
              -16,
              0,
              -14,
              -height * 0.56,
              9,
              -height - 4,
              15,
              -height * 0.38,
              8,
              0,
            );
            poly(
              "#218390",
              -13,
              0,
              -11,
              -height * 0.55,
              8,
              -height,
              12,
              -height * 0.37,
              6,
              0,
            );
            poly(
              color,
              -13,
              0,
              -11,
              -height * 0.55,
              8,
              -height,
              -1,
              -height * 0.35,
            );
            poly(ice, -11, -height * 0.55, 8, -height, -2, -height * 0.59);
          } else {
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(-20, -height * 0.28, 30, -height * 0.7, 0, -height);
            for (const [col, w] of [
              [ink, 12],
              ["#159767", 8],
              [color, 2],
            ]) {
              c.lineWidth = w;
              c.strokeStyle = col;
              c.stroke();
            }
            poly(
              color,
              -2,
              -height * 0.39,
              20,
              -height * 0.59,
              4,
              -height * 0.32,
            );
            poly(
              "#c3f667",
              1,
              -height * 0.64,
              -16,
              -height * 0.82,
              3,
              -height * 0.55,
            );
          }
          c.restore();
        }
      } else if (kind === "quake") {
        for (let side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          for (let i = 1; i <= 5; i++) {
            const x = (wave * i) / 5;
            const y = -sin(PI * p) * (i % 2 ? 35 : 60);
            poly(
              ink,
              x - 11,
              y + 11,
              x - 6,
              y - 6,
              x + 10,
              y - 3,
              x + 5,
              y + 8,
            );
            poly("#a28675", x - 8, y + 6, x - 5, y - 3, x + 6, y, x + 3, y + 6);
            line([x - 6, 0, x, -22 * unit(1 - p), x + 8, 1], color, 3);
          }
          c.restore();
        }
        oval(0, 0, wave, 17, color, 3);
      } else if (kind === "bite") {
        for (let s of [-1, 1])
          for (let j = 0; j < 5; j++) {
            let x = 30 + j * 14,
              y = -34 + s * (32 * (1 - p) + 9 + sin(j) * 3);
            poly(ice, x - 7, y, x + 6, y, x + 1, y - s * 14);
          }
      } else {
        c.translate(0, -30);
        const sun = kind === "sun",
          rift = kind === "rift";
        const wash = c.createRadialGradient(0, 0, 0, 0, 0, wave);
        wash.addColorStop(0, rift ? "#1b0b42cd" : color + "22");
        wash.addColorStop(0.72, rift ? "#40175cbd" : color + "48");
        wash.addColorStop(1, color + "01");
        c.fillStyle = wash;
        c.beginPath();
        c.arc(0, 0, wave, 0, tau);
        c.fill();
        oval(0, 0, wave, wave, color, 2);
        if (!quiet)
          for (let j = 0; j < 18; j++) {
            c.rotate(tau / 18);
            const l = wave * (0.79 + 0.19 * cos(13 * j));
            if (sun) {
              poly("#fc5826", l * 0.35, -9, l * 0.8, -14, l, 0, l * 0.64, 6);
              poly(
                "#ffef80",
                l * 0.36,
                0,
                l * 0.61,
                -9,
                l * 0.91,
                -3,
                l * 0.71,
                2,
              );
            } else if (rift) {
              c.beginPath();
              c.moveTo(14, 0);
              c.quadraticCurveTo(l * 0.71, -42 * sin(p * PI), l, 0);
              c.strokeStyle = j % 2 ? color : "#612e94";
              c.lineWidth = 4;
              c.stroke();
            } else {
              const arc = [
                23,
                0,
                l * 0.37,
                -8,
                l * 0.56,
                5,
                l * 0.8,
                -10,
                l,
                2,
              ];
              line(arc, "#50d4ff", 4);
              line(arc, ice, 1.4);
            }
          }
      }
    }
    c.restore();
  }
  function hud(c, m, f, w, h) {
    const state = AlienMoves.status(m, f.id);
    if (!state || Wrist.active || m.cinema) return;
    const spec = AlienMoves.moves[f.id],
      touch = TouchPad.enabled;
    const size = w === 600 ? 1 : 1.11;
    const left = w === 600 ? 12 : 17,
      top = w === 600 ? 54 : Omnitrix.active ? 81 : 65;
    c.save();
    c.translate(left, top);
    c.scale(size, size);
    const active = state.active,
      ready = !state.time;
    const fg = active ? ice : f.color;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(124, 0);
    c.lineTo(124, 15);
    c.lineTo(116, 23);
    c.lineTo(0, 23);
    c.closePath();
    c.fillStyle = "#04151af0";
    c.fill();
    c.fillStyle = fg;
    c.fillRect(0, 0, 2, 23);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "12px Cond";
    c.fillText(
      ready ? (touch ? "SP" : "U") : state.time.toFixed(1),
      14,
      10,
      20,
    );
    c.textAlign = "left";
    c.fillStyle = active ? f.color : ice;
    c.font = "12px Cond";
    c.fillText(
      (state.step && !active
        ? spec.combo[state.step - 1]
        : spec.name
      ).toUpperCase(),
      28,
      10,
      state.step ? 59 : 90,
    );
    c.fillStyle = "#314853";
    c.fillRect(5, 18, 108, 2.5);
    c.fillStyle = fg;
    c.fillRect(5, 18, 108 * state.charge, 2.5);
    if (state.step)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j < state.step ? fg : "#637b82";
        c.fillRect(91 + j * 8, 6, 5, 7);
      }
    c.restore();
  }
  return { field, hud };
})();
