/* The live wrist selector advances with the hero, including mid-air. The
   separate roster still uses the original pause and accessibility controls. */
window.Wrist = (() => {
  const root = document.querySelector("#liveWatch"),
    display = root.querySelector("canvas"),
    ctx = display.getContext("2d"),
    name = root.querySelector("strong"),
    label = root.querySelector("small"),
    dial = root.querySelector("[data-live=confirm]"),
    pad = document.querySelector("#pad [data-pad=watch]"),
    hud = document.querySelector("#view #watch"),
    order = [1, 3, 5, 6, 8, 7, 9, 10, 11, 12, 2, 4, 0],
    angle = Math.PI / 4;
  let view = null,
    redTime = 0,
    spin = 0,
    goal = 0,
    clock = 0,
    lastColor = false;
  const cue = (which) => BenAudio.watch(which);
  const mode = () =>
    Frontier.mode === "play" ? "mutant" : Remaster.playable ? "story" : null;
  const model = (from) => (from === "story" ? ClassicForms : Frontier);
  function lights(red) {
    if (lastColor === red) return;
    lastColor = red;
    for (const el of [pad, hud, root]) el.classList.toggle("exhausted", red);
  }
  // Reserve the top row between the life bar and pause. Recompute only
  // when opening or resizing, never force a layout read on every frame.
  function dock() {
    if (!view) return;
    const story = view.from === "story";
    const box = document
      .querySelector(story ? "#view" : "#frontier")
      .getBoundingClientRect();
    const x1 = story
      ? document.querySelector("#status").getBoundingClientRect().right
      : box.left + (box.width * 220) / 768;
    const x2 = story
      ? document.querySelector("#points button").getBoundingClientRect().left
      : box.left + (box.width * 719) / 768;
    const space = x2 - x1 - Math.max(8, box.height * 0.024);
    const unit = Math.max(25, Math.min(space / 7.76, box.height * 0.128, 112));
    const width = 7.76 * unit;
    Object.assign(root.style, {
      top: box.top + box.height * 0.021 + "px",
      left: (x1 + x2 - width) * 0.5 + "px",
      fontSize: unit + "px",
    });
    view.bounds = {
      l: ((x1 + x2 - width - 2 * box.x) * 0.5) / box.width,
      r: ((x1 + x2 + width - 2 * box.x) * 0.5) / box.width,
      b: 0.021 + unit / box.height,
    };
  }
  addEventListener("resize", dock);
  function close() {
    if (view?.hero?.motion) view.hero.motion.watch = null;
    view = null;
    root.hidden = true;
    document.documentElement.classList.remove("dialOpen");
    root.classList.remove("obscures", "pressing");
  }
  function reset() {
    close();
    redTime = 0;
    lights(false);
  }
  function open(from = mode(), slot = null) {
    if (!from || !model(from).watchAvailable) return;
    const current = model(from).form;
    const selected = slot ?? (current === 0 ? 1 : 0);
    if (view) close();
    view = {
      from,
      current,
      selected,
      stage: "select",
      time: 0,
      elapsed: 0,
      hero: null,
      queued: false,
    };
    goal = spin + angle;
    document.documentElement.classList.add("dialOpen");
    root.hidden = false;
    dock();
    cue(redTime ? "red" : "spin");
    paint();
  }
  function turn(dir) {
    if (view?.stage !== "select") return;
    view.selected =
      order[(order.indexOf(view.selected) + dir + order.length) % order.length];
    goal += dir * angle;
    view.queued = false;
    cue("spin");
    paint();
  }
  function confirm() {
    if (view?.stage !== "select") return;
    if (view.current === view.selected) return close();
    if (redTime > 0) {
      view.queued = true;
      cue("red");
      return;
    }
    view.stage = "slam";
    view.time = 0;
    goal += angle * 0.7;
    paint();
  }
  function activate(from, i) {
    if (i == null || model(from).form === i) return close();
    open(from, i);
    confirm();
  }
  function toggle(from) {
    if (view) return confirm();
    open(from);
  }
  function list() {
    if (view?.stage !== "select") return;
    const from = view.from;
    close();
    TouchPad.clear?.();
    if (from === "story") window.dispatchEvent(new Event("pursuitroster"));
    else Frontier.touch("watch", true);
  }
  function paint() {
    if (!view) return;
    const v = view,
      f = Frontier.forms[v.selected],
      hit =
        v.stage === "slam"
          ? Math.max(0, 1 - Math.abs(v.time / 0.56 - 0.65) * 5)
          : 0;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 120, 120);
    paintWatchFace(ctx, 60, 60, 51, spin, redTime > 0, hit, f.id, clock);
    const info =
      redTime > 0
        ? v.queued
          ? "QUEUED"
          : "RECHARGING"
        : v.stage === "slam"
          ? "ACTIVATING"
          : TouchPad.enabled
            ? "TAP DIAL"
            : "Z   ACTIVATE";
    if (name.textContent !== f.name) name.textContent = f.name;
    if (label.textContent !== info) label.textContent = info;
    root.classList.toggle("impact", hit > 0.2);
    root.classList.toggle("pressing", v.stage === "slam");
  }
  function step(m, dt, from) {
    clock += dt;
    if (redTime) {
      redTime = Omnitrix.active ? 0 : Math.max(0, redTime - dt);
      if (!redTime) {
        lights(false);
        cue("ready");
      }
    }
    const v = view;
    if (!v) return;
    if (
      from !== v.from ||
      m.hp <= 0 ||
      v.current !== m.form ||
      !model(from).watchAvailable
    ) {
      close();
      return;
    }
    v.hero = m;
    // Keep the live dial responsive while rolling. The gesture resumes
    // after the roll so the same arms never play two poses at once.
    if (m.rolling) {
      m.motion.watch = null;
      return;
    }
    const pos = model(from).viewportPosition,
      box = v.bounds;
    root.classList.toggle(
      "obscures",
      !!(
        pos &&
        pos.y - 0.191 < box.b &&
        pos.x + 0.053 > box.l &&
        pos.x - 0.053 < box.r
      ),
    );
    v.elapsed += dt;
    v.time += dt;
    if (v.queued && !redTime) confirm();
    spin += (goal - spin) * (1 - Math.exp(-dt * 12));
    if (v.stage === "select" && Math.abs(goal - spin) < 0.005) spin = goal;
    const slam = v.stage === "slam";
    m.motion.watch = {
      stage: v.stage,
      progress: slam ? Math.min(1, v.time / 0.56) : v.elapsed,
      turn: spin,
      red: redTime > 0,
    };
    if (slam) {
      if (!v.struck && v.time >= 0.56 * 0.65) {
        v.struck = true;
        cue("slam");
        m.inv = Math.max(m.inv, 0.21);
      }
      if (v.time >= 0.455) {
        const slot = v.selected;
        close();
        if (from === "story") ClassicForms.choose(slot);
        else Frontier.equip(slot);
        if (!Omnitrix.active && m.form === slot) {
          redTime = slot === 0 ? 1.45 : 0.82;
          lights(true);
          cue("red");
        }
        return;
      }
    }
    paint();
  }
  function dismiss() {
    if (view?.stage !== "select") return false;
    close();
    return true;
  }
  // A second finger does not generate a synthetic click while another
  // finger steers. Resolve each pointer once, preserving all pad contacts.
  const actions = {
    prev: () => turn(-1),
    next: () => turn(1),
    list,
    confirm,
    close: dismiss,
  };
  for (const b of root.querySelectorAll("button")) {
    let start = null;
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || start) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, view };
    });
    b.addEventListener("pointerup", (e) => {
      if (!start || e.pointerId !== start.id) return;
      const origin = start;
      start = null;
      if (!view || view !== origin.view) return;
      const dx = e.clientX - origin.x;
      if (Math.abs(e.clientY - origin.y) > b.offsetHeight * 0.88) return;
      if (b === dial && Math.abs(dx) > 17) turn(dx > 0 ? 1 : -1);
      else if (Math.abs(dx) < b.offsetWidth) actions[b.dataset.live]();
    });
    for (const ev of ["pointercancel", "lostpointercapture"])
      b.addEventListener(ev, (e) => {
        if (start?.id === e.pointerId) start = null;
      });
    b.addEventListener("click", (e) => {
      if (e.detail === 0 && view) actions[b.dataset.live]();
    });
  }
  root.addEventListener("touchstart", (e) => e.preventDefault(), {
    passive: false,
  });
  addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const from = mode();
      if (!from) return;
      const k = e.code;
      if (
        k === "KeyZ" ||
        (view &&
          ["KeyQ", "KeyE", "Enter", "NumpadEnter", "Escape", "Tab"].includes(k))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (k === "KeyZ") toggle(from);
        else if (k === "Tab") list();
        else if (k === "Escape") dismiss();
        else if (k === "KeyQ" || k === "KeyE") turn(k === "KeyE" ? 1 : -1);
        else confirm();
      }
    },
    true,
  );
  return {
    toggle,
    turn,
    activate,
    step,
    close,
    reset,
    dismiss,
    get active() {
      return !!view;
    },
    get red() {
      return redTime > 0;
    },
    get stage() {
      return view?.stage || "off";
    },
    get selected() {
      return view?.selected;
    },
  };
})();
