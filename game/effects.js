/* Render in world coordinates without moving the collision geometry. */
window.PursuitFX = (() => {
  const canvas = document.querySelector("#fx"),
    c = canvas.getContext("2d", { alpha: true });
  const rand = (a, b) => Math.random() * (b - a) + a;
  const dust = Array.from({ length: 28 }, () => ({
    x: Math.random() * 620,
    y: Math.random() * 430,
    depth: rand(0.15, 0.76),
    phase: Math.random() * 6.28,
  }));
  const particles = [],
    labels = [];
  let previous = null,
    frame = 0,
    hit = 0,
    flash = 0,
    disabled = false;
  function reset() {
    previous = null;
    frame = hit = flash = 0;
    particles.length = labels.length = 0;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
  }
  function sparks(x, y, n, style, side = 0) {
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, Math.PI),
        v = rand(0.7, 4.2);
      let vx = Math.cos(a) * v,
        vy = Math.sin(a) * v,
        ttl = rand(9, 24),
        size = rand(1, 2.8),
        tint = i % 2 ? "#f4ffbe" : "#b8ff0b";
      if (style === "dirt") {
        vx = vx * 0.55 + side * 2;
        vy = -rand(0.35, 1.3);
        size = rand(1.6, 4);
        tint = "#ffe5a5";
        ttl = rand(9, 15);
      }
      if (style === "fire") {
        vx = rand(-0.7, 0.7);
        vy = -rand(0.8, 1.6);
        size = rand(0.6, 1.5);
        tint = i % 3 ? "#ffb416" : "#ffef68";
      }
      if (style === "hit") {
        vx *= 1.4;
        vy *= 1.4;
        tint = i % 2 ? "#fff2b8" : "#ff672b";
      }
      particles.push({ x, y, vx, vy, tint, ttl, age: 0, size, style });
    }
  }
  function tick(G, enabled) {
    if (!enabled) {
      if (!disabled) reset();
      disabled = true;
      return;
    }
    disabled = false;
    const p = G.player,
      a = p.action;
    if (!a || !p.mGpx || !G.world.mGpx) return;
    const x = p._x,
      y = p._y,
      dx = G.world._x,
      dy = G.world._y;
    if (![x, y, dx, dy].every(Number.isFinite)) return;
    const state = {
      hp: G.playerEnergyLife,
      alien: G.activePlayer,
      score: G.score,
      ground: a.onground,
      x: x - dx,
      player: p,
    };
    const last = previous && previous.player === p ? previous : state;
    previous = state;
    const t = ++frame / 60;
    const ratio = canvas.width / 600;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, 600, 400);
    if (state.hp < last.hp) {
      hit = 15;
      sparks(x - dx, y - dy - 36, 16, "hit");
    }
    if (state.alien !== last.alien) {
      flash = 17;
      sparks(x - dx, y - dy - 40, 35, "power");
    }
    if (state.score > last.score) {
      labels.push({
        amount: state.score - last.score,
        x: x - dx,
        y: y - dy - 64,
        age: 0,
      });
      sparks(x - dx, y - dy - 50, 14, "power");
    }
    if (state.ground && !last.ground) sparks(x - dx, y - dy - 2, 10, "dirt");
    if (!state.ground && last.ground && a.dy < 0)
      sparks(x - dx, y - dy, 6, "dirt");
    const speed = state.x - last.x;
    if (
      a.onground &&
      !G.pause &&
      Math.abs(speed) > 1 &&
      frame % (a.mSpecial ? 2 : 5) === 0
    )
      sparks(
        x - dx - Math.sign(speed) * 9,
        y - dy - 1,
        2,
        "dirt",
        -Math.sign(speed),
      );
    if (a.onground && G.playerAlive) {
      c.fillStyle = "rgba(23,20,10,.21)";
      c.beginPath();
      c.ellipse(x, y, 16 + (state.alien > 1 ? 7 : 0), 3, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (
      G.activePlayer === G.PLAYER_HEATBLAST &&
      !ClassicForms.name &&
      frame % 3 === 0
    )
      sparks(x - dx + rand(-5, 5), y - dy - 91, 1, "fire");
    if (G.world_move && !G.panelWilmutt) {
      for (const m of dust) {
        const u = ((((m.x + t * 6 + dx * m.depth) % 620) + 620) % 620) - 10;
        const v =
          ((((m.y - t * 8 + dy * m.depth + Math.sin(m.phase + t * 2) * 6) %
            430) +
            430) %
            430) -
          15;
        c.globalAlpha = Math.max(0, 0.42 + 0.34 * Math.sin(t * 2 + m.phase));
        c.fillStyle = "#fff6ae";
        c.beginPath();
        c.arc(u, v, m.depth * 1.65, 0, Math.PI * 2);
        c.fill();
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const s = particles[i],
        k = 1 - s.age / s.ttl;
      if (++s.age >= s.ttl) {
        particles.splice(i, 1);
        continue;
      }
      s.x += s.vx;
      s.y += s.vy;
      if (s.style === "hit") s.vy += 0.16;
      c.globalAlpha = k * (s.style === "dirt" ? 0.58 : 1);
      c.fillStyle = s.tint;
      c.strokeStyle = s.tint;
      if (s.style === "dirt" || s.style === "fire") {
        c.beginPath();
        c.arc(s.x + dx, s.y + dy, s.size * k, 0, Math.PI * 2);
        c.fill();
      } else {
        c.lineWidth = s.size * k;
        c.beginPath();
        c.moveTo(s.x + dx, s.y + dy);
        c.lineTo(s.x + dx - s.vx * 2, s.y + dy - s.vy * 2);
        c.stroke();
      }
    }
    if (flash > 0) {
      const r = (18 - flash) * 4.8;
      c.strokeStyle = "#c6ff13";
      c.globalAlpha = flash / 21;
      c.lineWidth = flash / 3;
      c.beginPath();
      c.arc(x, y - 40, r, 0, Math.PI * 2);
      c.stroke();
      flash--;
    }
    if (hit > 0) {
      const grad = c.createRadialGradient(300, 200, 136, 300, 200, 348);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(1, "#ff3c0b");
      c.globalAlpha = hit / 24;
      c.fillStyle = grad;
      c.fillRect(0, 0, 600, 400);
      hit--;
    }
    for (let i = labels.length - 1; i >= 0; i--) {
      const label = labels[i];
      if (++label.age > 49) {
        labels.splice(i, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, (50 - label.age) / 16);
      c.textAlign = "center";
      c.font = "17px Cond";
      c.lineWidth = 3;
      c.strokeStyle = "#061815";
      c.fillStyle = "#d5ff33";
      const args = [
        "+" + label.amount,
        label.x + dx,
        label.y + dy - 0.8 * label.age,
      ];
      c.strokeText(...args);
      c.fillText(...args);
    }
    c.globalAlpha = 1;
  }
  return { tick, reset };
})();
