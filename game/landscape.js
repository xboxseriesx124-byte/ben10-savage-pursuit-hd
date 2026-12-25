/* Cache parallax paintings separately from the collision-aligned foreground.
   Only a window of the 14,000-unit level occupies a GPU texture. */
window.Landscape = (() => {
  const P = TProject,
    G = P.Global;
  const paper = (w, h, z) => {
    const src = document.createElement("canvas");
    src.width = w * z;
    src.height = h * z;
    const c = src.getContext("2d");
    c.scale(z, z);
    return c;
  };
  const blank = new PIXI.Texture(new PIXI.BaseTexture(paper(1, 1, 1).canvas));
  function texture(o) {
    const name = o.frameName;
    if (
      typeof name === "string" &&
      (name.startsWith("mc_screen_level_") ||
        name === "level_01_totem" ||
        name === "tl_bloqueobstaculo03.png")
    )
      return blank;
    if (name?.startsWith?.("mc_plataform_")) return HDDecks.texture(o);
  }
  function create(game) {
    const level = G.level,
      geo = Terrain.geology(level, P.BaseGame.mapDataArray),
      scene = level < 4 ? ValeScene : RuinasScene,
      boss = geo.boss,
      decks =
        Object.values(P.BaseGame.mapDataArray).find(
          (tile) => tile.boss_platform,
        )?.boss_platform || [],
      z = Remaster.resolution(),
      world = G.world,
      view = paper(600, 400, z),
      base = new PIXI.BaseTexture(view.canvas, PIXI.scaleModes.LINEAR);
    base.resolution = z;
    const tex = new PIXI.Texture(base),
      image = game.make.image(0, 0, tex);
    P.BaseGame.instance.mapLayer.addChildAt(image, 0);
    // In the two fixed-camera arenas all three parallax planes share the
    // same origin. Flatten them once, saving two full-size HD canvases.
    const layers = (boss ? [[600,400,0]] : [
      [600, 520, 0.0],
      [1200, 600, 0.14],
      [1200, 680, 0.36],
    ]).map(([w, h, speed], i) => {
      const c = paper(w, h, Math.min(2, z));
      c.save();
      scene.paint(c, i, level);
      if (boss) {
        scene.paint(c, 1, level);
        scene.paint(c, 2, level);
      }
      c.restore();
      return { src: c.canvas, w, h, speed };
    });
    const fg = paper(boss ? 600 : 990, boss ? 400 : 708, z);
    const cam = [[0,0],[0,0],[0,0]];
    let left, top, lastX, lastY, lastFX;
    function draw(enabled, fx) {
      image.visible = enabled;
      if (!enabled || G.world !== world) return;
      const x = -world._x,
        y = -world._y,
        t = fx ? Remaster.clock.now * 0.001 : 0;
      // When ambient FX are off a stationary camera needs no redraw or
      // PIXI texture upload. Other actors and the HUD are separate layers.
      if (!fx && lastFX === false && x === lastX && y === lastY) return;
      lastX = x;
      lastY = y;
      lastFX = fx;
      view.save();
      for (let i = 0; i < layers.length; i++) {
        const { src, w, h, speed } = layers[i];
        const u = boss ? 0 : (Math.floor(x * speed * z) / z) % w,
          v = boss
            ? 0
            : Math.round(
                Math.max(0, Math.min(1, y / (world.height - 400))) *
                  (h - 400) *
                  z,
              ) / z;
        cam[i][0] = u;
        cam[i][1] = v;
        view.drawImage(src, -u, -v, w, h);
        if (u > w - 600) view.drawImage(src, w - u, -v, w, h);
      }
      if (fx) {
        view.save();
        scene.fx(view, t, level, cam);
        view.restore();
      }
      if (
        left === undefined ||
        (!boss &&
          (x < left || x + 600 > left + 990 || y < top || y + 400 > top + 708))
      ) {
        left = boss ? 0 : Math.floor(x - 195);
        top = boss ? 0 : Math.floor(y - 154);
        fg.clearRect(0, 0, 990, 708);
        Terrain.paint(fg, geo, left, top, boss ? 600 : 990, boss ? 400 : 708);
      }
      view.drawImage(
        fg.canvas,
        left - x,
        top - y,
        boss ? 600 : 990,
        boss ? 400 : 708,
      );
      for (const [dx, dy, w] of decks) {
        view.save();
        HDDecks.draw(view, dx, dy, w, level, t);
        view.restore();
      }
      view.restore();
      base.dirty();
    }
    function close() {
      if (image.game) image.destroy();
      tex.destroy(true);
      for (const layer of layers) layer.src.width = 0;
      fg.canvas.width = 0;
    }
    return { draw, close, background: view.canvas };
  }
  return { create, texture };
})();
