/* Each enlarged frame retains the source logical rectangle for collision and
   animation. Change only the display tree seen by the renderer during a draw. */
(() => {
  const lookups = new WeakMap(),
    body = [],
    folder = "assets/actors/";
  let prepared = false,
    count = 0,
    swaps = 0;
  const index = fetch(folder + "index.json")
    .then((r) => r.json())
    .then((pages) =>
      Promise.all(
        pages.map(async (page) => {
          const img = new Image();
          img.src = folder + page.name;
          await img.decode();
          const base = new PIXI.BaseTexture(img, PIXI.scaleModes.LINEAR);
          base.resolution = page.z;
          return { ...page, base };
        }),
      ),
    );
  function bind(game) {
    if (prepared) return;
    prepared = true;
    index.then((pages) => {
      for (const page of pages) {
        const base = game.cache.getBaseTexture(page.key);
        if (!base) continue;
        let rows = lookups.get(base);
        if (!rows) lookups.set(base, (rows = new Map()));
        for (const [key, i, x, y, w, h] of page.items) {
          const desc = {
            source: page.base.source,
            x,
            y,
            w,
            h,
            base: page.base,
            scale: page.z,
            variants: new Map(),
          };
          if (page.key === "bannertexture") body[i] = desc;
          rows.set(key, desc);
          count++;
        }
      }
    });
  }
  const visited = [];
  function display(o) {
    if (!o.visible || o.alpha === 0) return;
    const original = o.texture;
    const handDrawn =
      original?.valid && (Landscape.texture(o) || ClassicRender.texture(o));
    if (handDrawn) {
      visited.push(o, original);
      o.texture = handDrawn;
    }
    const map = !handDrawn && original && lookups.get(original.baseTexture);
    if (map && original.valid) {
      const c = original.crop;
      const r = map.get([c.x, c.y, c.width, c.height].join(","));
      if (r) {
        const t = original.trim,
          k = t ? [t.x, t.y, t.width, t.height].join(",") : "-";
        let alt = r.variants.get(k);
        if (!alt) {
          const s = r.scale,
            rect = new PIXI.Rectangle(r.x, r.y, r.w, r.h);
          const trim = t
            ? new PIXI.Rectangle(t.x * s, t.y * s, t.width * s, t.height * s)
            : null;
          alt = new PIXI.Texture(r.base, rect, null, trim);
          r.variants.set(k, alt);
        }
        visited.push(o, original);
        o.texture = alt;
      }
    }
    if (o.children)
      for (let j = 0; j < o.children.length; j++) display(o.children[j]);
  }
  for (const Renderer of [PIXI.CanvasRenderer, PIXI.WebGLRenderer]) {
    if (!Renderer) continue;
    const render = Renderer.prototype.render;
    Renderer.prototype.render = function (stage) {
      if (!api.enabled || visited.length) return render.apply(this, arguments);
      try {
        ClassicRender.begin();
        display(stage);
        swaps = visited.length / 2;
        return render.apply(this, arguments);
      } finally {
        while (visited.length) {
          const texture = visited.pop();
          visited.pop().texture = texture;
        }
      }
    };
  }
  const api = (window.HDCharacters = {
    enabled: true,
    bind,
    ready: index,
    part: (i) => body[i],
    get active() {
      return swaps;
    },
    get frames() {
      return count;
    },
  });
})();
