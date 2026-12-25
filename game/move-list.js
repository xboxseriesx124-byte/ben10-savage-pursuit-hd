// A paused practice viewer. Run the same move code on an isolated actor, with
// no access to live targets, pickups, damage, audio or the campaign clock.
window.MoveList = (() => {
  const { min, max, PI } = Math,
    ink = "#07191c",
    ice = "#effffc",
    muted = "#9abebd";
  const noop = () => {};
  let demo = null;
  function begin(index, stage = 0) {
    demo = { index, stage, elapsed: 0, tick: 0, m: null, shots: [] };
  }
  function close() {
    demo = null;
  }
  function key(code, side, vertical) {
    if (!demo) return;
    if (side) begin((demo.index + side + 12) % 12);
    else if (vertical) begin(demo.index, (demo.stage + vertical + 4) % 4);
    else if (code === "Space" || code === "Enter")
      begin(demo.index, demo.stage);
    else if (["Escape", "KeyP", "Tab", "KeyI", "KeyZ"].includes(code)) close();
  }
  function simulate(f, step) {
    const d = demo,
      sp = d.stage === 3;
    if (!d.m) {
      d.m = {
        form: 0,
        face: 1,
        x: 0,
        y: 0,
        hp: 100,
        ground: true,
        vx: 0,
        vy: 0,
        inv: 0,
        change: 0,
        moveForm: f.id,
        combo: d.stage,
        chainWindow: d.stage ? 1 : 0,
      };
    }
    const m = d.m;
    const ctx = {
      forms: [f],
      foes: [],
      left: -600,
      right: 600,
      burst: noop,
      sound: noop,
      shake: noop,
      strike: noop,
      pressed: () => false,
      tap: (...keys) => !d.tick && keys.includes(sp ? "KeyU" : "KeyJ"),
      shoot: (x, y, vx, vy, r, color, damage, enemy, type, life) =>
        d.shots.push({ x, y, vx, vy, r, color, type, life }),
    };
    while (d.tick < step) {
      const x = m.x;
      Omni.move(m, 1 / 60, ctx);
      if (m.y >= 0) {
        m.y = 0;
        m.vy = 0;
        m.ground = true;
      }
      Omni.animate(m, f, x, 1 / 60);
      for (const s of d.shots) {
        s.x += s.vx / 60;
        s.y += s.vy / 60;
        s.life -= 1 / 60;
      }
      d.tick++;
    }
  }
  function draw(c, entries, dt, hot, alien, shot) {
    const f = entries[demo.index],
      id = f.id,
      info = AlienMoves.moves[id],
      color = f.color;
    demo.elapsed += dt;
    const duration = demo.stage === 3 ? 1.72 : 1.06;
    if (demo.elapsed >= duration) begin(demo.index, (demo.stage + 1) % 4);
    const d = demo,
      sp = d.stage === 3,
      t = d.elapsed;
    const rate = sp
      ? info.span
      : f.rate * (id === 12 ? 1 : [1, 0.91, 1.09][d.stage]);
    simulate(
      f,
      max(1, Math.round(((t - 0.035) / (sp ? 1.38 : 0.89)) * rate * 60)),
    );
    const m = d.m;
    const q = 1 - m.swing / m.rate;
    function text(
      s,
      x,
      y,
      size,
      col = ice,
      font = "Cond",
      align = "left",
      width = 780,
    ) {
      c.textBaseline = "middle";
      c.textAlign = align;
      c.font = size + "px " + font;
      c.fillStyle = col;
      c.fillText(s, x, y, width);
    }
    function box(x, y, w, h, col, k = 5) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x + k, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w, y + h - k);
      c.lineTo(x + w - k, y + h);
      c.lineTo(x, y + h);
      c.lineTo(x, y + k);
      c.closePath();
      c.fill();
    }
    function button(x, y, w, h, label, cb, fg = ice) {
      box(x, y, w, h, "#2a484a");
      if (w === 40) {
        c.save();
        c.translate(x + w / 2, y + h / 2);
        c.scale(label === "prev" ? -1 : 1, 1);
        c.beginPath();
        c.moveTo(-4, -7);
        c.lineTo(4, 0);
        c.lineTo(-4, 7);
        c.lineWidth = 2.5;
        c.strokeStyle = ice;
        c.stroke();
        c.restore();
      } else text(label, x + w / 2, y + h / 2 + 1, 15, fg, "Cond", "center");
      hot(x, y, w, h, cb);
    }
    c.save();
    c.fillStyle = "#051417";
    c.fillRect(0, 0, 768, 432);
    box(26, 22, 6, 46, color, 0);
    text("OMNITRIX    /    MOVE LIST", 44, 26, 12, muted);
    text(f.name.toUpperCase(), 43, 53, 33, color, "Title");
    button(428, 22, 40, 39, "prev", () => key("", -1));
    text(
      String(d.index + 1).padStart(2, "0") + "    /    12",
      517,
      42,
      16,
      ice,
      "Cond",
      "center",
    );
    button(565, 22, 40, 39, "next", () => key("", 1));
    button(619, 22, 123, 39, "BACK TO LIST", close);
    text(
      TouchPad.enabled ? "HOLD ATTACK" : "HOLD J OR SPACE",
      27,
      97,
      13,
      muted,
    );
    text("COMBO", 274, 97, 13, color, "Cond", "right");
    for (let i = 0; i < 3; i++) {
      const active = i === d.stage,
        y = 115 + i * 48;
      box(26, y, 248, 41, active ? color : "#132c30");
      box(34, y + 7, 31, 27, active ? ink : "#254346", 3);
      text(
        "0" + (i + 1),
        49,
        y + 21,
        14,
        active ? color : ice,
        "Cond",
        "center",
      );
      text(
        info.combo[i].toUpperCase(),
        78,
        y + 22,
        19,
        active ? ink : ice,
        "Title",
      );
      if (active) {
        for (let k = 0; k < 3; k++)
          box(242 + k * 6, y + 16 - k * 2, 3, 9 + 4 * k, ink, 0);
      }
      hot(26, y, 248, 41, () => begin(d.index, i));
    }
    text(
      TouchPad.enabled ? "TAP SPECIAL" : "U   /   SPECIAL",
      27,
      283,
      13,
      muted,
    );
    text(info.recharge.toFixed(1) + " s", 274, 283, 14, color, "Cond", "right");
    box(26, 301, 248, 44, sp ? color : "#19393c");
    text(info.name.toUpperCase(), 39, 325, 21, sp ? ink : color, "Title");
    hot(26, 301, 248, 44, () => begin(d.index, 3));
    const words = info.detail.split(" ");
    let row = "",
      y = 364;
    c.font = "14px Body";
    for (const token of words) {
      if (c.measureText(row + token).width > 245) {
        text(row, 27, y, 14, ice, "Body");
        y += 18;
        row = "";
      }
      row += token + " ";
    }
    text(row, 27, y, 14, ice, "Body");
    const x = 296,
      top = 82,
      w = 446,
      h = 319;
    box(x, top, w, h, "#325359", 12);
    box(x + 1, top + 1, w - 2, h - 2, "#0a2229", 11);
    c.save();
    c.clip();
    const halo = c.createRadialGradient(519, 224, 15, 519, 224, 234);
    halo.addColorStop(0, color + "43");
    halo.addColorStop(1, color + "00");
    c.fillStyle = halo;
    c.fillRect(x, top, w, h);
    c.strokeStyle = color + "22";
    c.lineWidth = 0.8;
    c.beginPath();
    for (let j = 0; j < 16; j++) {
      c.moveTo(x + j * 32, top);
      c.lineTo(x + j * 32, 330);
    }
    for (let j = 0; j < 8; j++) {
      c.moveTo(x, top + j * 32);
      c.lineTo(x + w, top + j * 32);
    }
    c.stroke();
    for (const r of [86, 117, 122, 183]) {
      c.beginPath();
      c.arc(518, 228, r, 0, 2 * PI);
      c.stroke();
    }
    c.fillStyle = "#071619a3";
    c.fillRect(x, 330, w, 72);
    c.beginPath();
    for (let j = -8; j <= 8; j++) {
      c.moveTo(519 + j * 31, 330);
      c.lineTo(519 + j * 61, 403);
    }
    for (const yy of [330, 339, 353, 375]) {
      c.moveTo(x, yy);
      c.lineTo(x + w, yy);
    }
    c.stroke();
    const long = id === 5 && !sp,
      runner = [3, 7, 13].includes(id) || (id === 2 && sp);
    const ranged = [4, 6, 9, 10, 12].includes(id);
    const zoom = long
      ? 1.63
      : sp && [4, 5, 6, 8, 9, 13].includes(id)
        ? 1.48
        : id === 9
          ? 3.7
          : id === 8
            ? 2.2
            : 2.55;
    const center = long
      ? 381
      : runner
        ? 431 + min(158, m.x * 0.78)
        : sp && id === 6
          ? 375
          : sp && [4, 5, 8, 9, 13].includes(id)
            ? 519
            : ranged
              ? 457
              : 480;
    c.save();
    c.translate(center, 330);
    c.scale(zoom, zoom);
    c.translate(-m.x, 0);
    c.fillStyle = "#021017ba";
    c.beginPath();
    c.ellipse(m.x, 0, 32, 4, 0, 0, 2 * PI);
    c.fill();
    AlienDisplay.field(c, m, f, t, alien);
    for (const s of d.shots) if (s.life > 0) shot(s, t);
    c.translate(m.x, m.y);
    alien(c, id, t, m.swing ? "attack" : "idle", m.swing ? q : 0, m.motion);
    c.restore();
    box(312, 96, sp ? 97 : 77, 22, color, 4);
    text(sp ? "SPECIAL" : "HIT 0" + (d.stage + 1), 322, 108, 13, ink);
    box(306, 349, 425, 40, "#041619e6");
    text(
      (sp ? info.name : info.combo[d.stage]).toUpperCase(),
      518,
      369,
      22,
      ice,
      "Title",
      "center",
    );
    c.fillStyle = color;
    c.fillRect(x + 10, 394, (w - 20) * unit(t / (sp ? 1.72 : 1.06)), 3);
    c.restore();
    c.restore();
  }
  const unit = (v) => max(0, min(1, v));
  return {
    begin,
    close,
    key,
    draw,
    get open() {
      return !!demo;
    },
  };
})();
