// The casing stays fixed to the wrist. Only the encoder collar turns.
(() => {
  "use strict";
  const tau = 2 * Math.PI;
  const ink = "#061018";
  const forms = new Map();
  let scratch;

  // Use each rig's actual outline. Some forms hover and others have long tails,
  // so fitting a radius from the painted pixels keeps them inside the glass.
  function silhouette(id, t) {
    if (forms.has(id)) return forms.get(id);
    if (!window.Frontier?.drawAlien || id < 2 || id > 13) return null;
    if (!scratch) {
      scratch = document.createElement("canvas");
      scratch.width = 480;
      scratch.height = 360;
    }
    const { width: w, height: h } = scratch;
    const c = scratch.getContext("2d", { willReadFrequently: true });
    c.clearRect(0, 0, w, h);
    c.save();
    c.setTransform(3, 0, 0, 3, w / 2, h - 32);
    window.Frontier.drawAlien(c, id, t, "idle", 0);
    c.restore();
    const pixels = c.getImageData(0, 0, w, h).data;
    let left = w,
      right = -1,
      top = h,
      bottom = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0, i = 4 * w * y + 3; x < w; x++, i += 4) {
        if (pixels[i] < 80) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
    if (right < left) return null;
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2;
    let radius2 = 1;
    for (let y = top; y <= bottom; y++) {
      const dy2 = (y - cy) ** 2;
      for (let x = left, i = (w * y + left) * 4 + 3; x <= right; x++, i += 4) {
        if (pixels[i] >= 80) radius2 = Math.max(radius2, (x - cx) ** 2 + dy2);
      }
    }
    const tile = document.createElement("canvas");
    tile.width = tile.height = 208;
    const dst = tile.getContext("2d");
    const scale = 99 / Math.sqrt(radius2);
    dst.drawImage(
      scratch,
      104 - cx * scale,
      104 - cy * scale,
      w * scale,
      h * scale,
    );
    dst.globalCompositeOperation = "source-in";
    dst.fillStyle = "#071711";
    dst.fillRect(0, 0, 208, 208);
    forms.set(id, tile);
    return tile;
  }

  const lug = new Path2D(
    "M-19 -78L-18 -93Q-17 -100 -10 -101H10Q17 -100 18 -93L19 -78L11 -66H-11Z",
  );
  const cap = new Path2D("M-14 -91L-10 -97H10L14 -91L11 -80H-11Z");
  const pointer = new Path2D("M-10 -81H10L0 -69Z");
  const glyph = new Path2D(
    "M-44 -44Q0 -70 44 -44L14 0L44 44Q0 70 -44 44L-14 0Z",
  );

  window.paintWatchFace = function (
    ctx,
    x,
    y,
    r,
    angle = 0,
    red = false,
    hit = 0,
    formId = 1,
    t = 0,
  ) {
    if (!(r > 0)) return;
    const press = Math.max(0, Math.min(1, hit));
    const icon = formId > 1 ? silhouette(formId, t) : null;
    const bright = red ? "#ff654d" : "#b8ff21",
      flash = red ? "#fff0cf" : "#f1ffae",
      edge = red ? "#ca183c" : "#43bb18",
      dim = red ? "#7d1531" : "#24632e";
    function disc(x, y, r, color) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function arc(r, a, b, color, width) {
      ctx.beginPath();
      ctx.arc(0, 0, r, a, b);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    function fill(shape, color) {
      ctx.fillStyle = color;
      ctx.fill(shape);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 100, r / 100);
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";
    const steel = ctx.createLinearGradient(-38, -93, 35, 96);
    steel.addColorStop(0, "#e2edf0");
    steel.addColorStop(0.17, "#93a6b4");
    steel.addColorStop(0.38, "#536778");
    steel.addColorStop(0.59, "#273747");
    steel.addColorStop(0.87, "#84909e");
    steel.addColorStop(1, "#435267");
    const dark = ctx.createLinearGradient(0, -86, 0, 82);
    dark.addColorStop(0, "#485c69");
    dark.addColorStop(0.48, "#1c2a36");
    dark.addColorStop(1, "#09121c");

    // Fixed case, bevel, recessed track and four sprung contacts.
    disc(0, 0, 100, ink);
    disc(0, -1, 96, steel);
    disc(0, 0, 90, ink);
    disc(0, 0, 87, dark);
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4;
      arc(93, a - 0.33, a + 0.33, "#14212d", 4);
      arc(93, a - 0.22, a + 0.22, i === 0 || i === 2 ? bright : "#dae9ee", 2.5);
    }
    ctx.save();
    ctx.rotate(tau / 8);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.stroke(lug);
      fill(lug, i === 1 || i === 2 ? "#364858" : "#647888");
      fill(cap, "#92a4ae");
      disc(0, -84, 13, ink);
      disc(0, -84, 9.3, dim);
      disc(0, -85, 7.9, bright);
      disc(-2.3, -87.5, 3, flash);
      ctx.rotate(tau / 4);
    }
    ctx.restore();
    disc(0, 0, 82, ink);
    arc(77, 0, tau, dim, 4 + press * 5);
    if (press > 0) {
      ctx.save();
      ctx.globalAlpha *= Math.sqrt(press);
      arc(77, 0, tau, bright, 4 + press * 5);
      ctx.restore();
    }

    // Moving notches and asymmetrical index marker follow the selector.
    ctx.save();
    ctx.rotate(angle);
    const depth = 1 - 0.079 * press;
    ctx.scale(depth, depth);
    disc(0, 0, 79, dark);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      arc(73.7, a - 0.34, a + 0.34, i % 2 ? "#435565" : "#768794", 8.5);
      arc(76.6, a - 0.33, a + 0.33, i % 2 ? "#8497a4" : "#c1d0d7", 2.1);
      arc(73.5, a - 0.21, a + 0.21, ink, 5.3);
      arc(73.5, a - 0.17, a + 0.17, i % 2 || i === 2 ? bright : "#adbbc4", 3.1);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.stroke(pointer);
    fill(pointer, bright);
    ctx.restore();

    // Glass and the selected DNA projection remain upright during a turn.
    ctx.scale(depth, depth);
    disc(0, 0, 69, ink);
    disc(0, 0, 64, dim);
    const glass = ctx.createRadialGradient(-11, -19, 3, 0, 0, 62);
    glass.addColorStop(0, flash);
    glass.addColorStop(0.48 + 0.045 * Math.sin(t * 3), bright);
    glass.addColorStop(1, edge);
    disc(0, 0, 61, glass);
    if (icon) {
      fill(glyph, "#ffffff25");
      ctx.drawImage(icon, -57, -57, 114, 114);
      arc(56, -0.34, 0.34, flash, 2.7);
      arc(56, Math.PI - 0.34, Math.PI + 0.34, flash, 2.7);
    } else {
      disc(0, 0, 58, ink);
      fill(glyph, glass);
      arc(52, -2.23, -1.1, "#ffffff96", 2.6);
    }
    arc(60, 3.53, 4.94, "#ffffff91", 2.7);
    arc(60, 0.56, 1.92, "#ffffff4d", 2);
    ctx.restore();

    if (press > 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 100, r / 100);
      ctx.globalAlpha *= press;
      arc(65, 0, tau, flash, 3.5);
      arc(102 + 8 * press, 0, tau, bright, 3);
      ctx.globalAlpha *= 0.22;
      arc(102 + 8 * press, 0, tau, bright, 15);
      disc(0, 0, 61, flash);
      ctx.restore();
    }
  };
})();
