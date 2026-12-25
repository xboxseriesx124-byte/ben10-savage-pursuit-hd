/* Touch actions share the simulation's input buffer. Each pointer owns its
   actions until it is released, cancelled or the game leaves the current mode. */
window.TouchPad = (() => {
  const native = navigator.userAgent.includes("PursuitAndroid/");
  const enabled =
    native ||
    navigator.maxTouchPoints > 0 ||
    matchMedia("(pointer: coarse)").matches;
  if (!enabled) return { enabled, native, resize() {} };
  const root = document.documentElement;
  root.classList.add("touch");
  if (native) root.classList.add("apk");
  const panel = document.querySelector("#pad");
  const compass = panel.querySelector(".steer");
  const buttons = new Map(
    [...panel.querySelectorAll("[data-pad]")].map((n) => [n.dataset.pad, n]),
  );
  const pressing = new Map();
  let mode = "",
    lastCharge = -1;
  const jump = "jump";
  function gameMode() {
    if (window.Frontier?.mode === "play") return "mutant";
    if (window.Remaster?.playable) return "story";
    return "";
  }
  function send(action, down) {
    if (mode === "story") PursuitControls.touch(action, down);
    else if (mode === "mutant") Frontier.touch(action, down);
  }
  function sync() {
    for (const [name, el] of buttons) {
      let active = false;
      for (const finger of pressing.values()) {
        if (finger.key === name || (name === jump && finger.hop)) {
          active = true;
          break;
        }
      }
      if (active === el.classList.contains("held")) continue;
      el.classList.toggle("held", active);
      if (name === "quick") {
        if (active) (mode === "story" ? ClassicForms : Frontier).quick();
      } else if (name !== "watch") send(name, active);
    }
  }
  function clear() {
    pressing.clear();
    sync();
  }
  // Fade only the controls that would cover the player. The hit areas stay
  // in place during a jump, at the start of a mission and in arena corners.
  let boxes = null;
  function invalidate() {
    boxes = null;
  }
  window.addEventListener("resize", invalidate);
  function revealHero(model) {
    if (!boxes) {
      const area = document
        .querySelector(mode === "story" ? "#view" : "#frontier")
        .getBoundingClientRect();
      if (!area.width || !area.height) return;
      boxes = [];
      for (const el of buttons.values()) {
        if (el.hidden) continue;
        const b = el.getBoundingClientRect();
        boxes.push({
          el,
          x: (b.x - area.x) / area.width,
          y: (b.y - area.y) / area.height,
          w: b.width / area.width,
          h: b.height / area.height,
        });
      }
    }
    const pos = model.viewportPosition;
    if (!pos) return;
    for (const b of boxes) {
      const overlap =
        pos.x > b.x - 0.031 &&
        pos.x < b.x + b.w + 0.031 &&
        pos.y > b.y &&
        pos.y < b.y + b.h + 0.155;
      b.el.classList.toggle("overlap", overlap);
    }
  }
  function switchMode(next) {
    if (mode === next) return;
    clear();
    mode = next;
    invalidate();
    lastCharge = -1;
    panel.hidden = !mode;
    panel.dataset.mode = mode;
  }
  function frame() {
    switchMode(gameMode());
    if (mode) {
      const quick = buttons.get("quick");
      if (quick.hidden === Omnitrix.active) {
        quick.hidden = !Omnitrix.active;
        invalidate();
      }
      const model = mode === "story" ? ClassicForms : Frontier;
      panel.classList.toggle("finishing", !!model.finishing);
      const special = buttons.get("special"),
        status = model.skill;
      if (special.hidden === !!status) {
        special.hidden = !status;
        invalidate();
      }
      if (status) {
        const pct = Math.round(100 * status.charge);
        const label = status.time > 0 ? status.time.toFixed(1) : "Special";
        const caption = special.querySelector("span");
        if (caption.textContent !== label) caption.textContent = label;
        const value = pct + "%";
        if (special.style.getPropertyValue("--charge") !== value)
          special.style.setProperty("--charge", value);
        if (special.getAttribute("aria-label") !== status.name) {
          special.setAttribute("aria-label", status.name);
          special.style.setProperty(
            "--power",
            Frontier.forms[model.form].color,
          );
        }
        special.classList.toggle("waiting", status.time > 0);
      }
      const dodgeButton = buttons.get("dodge");
      if (dodgeButton.classList.contains("roll") !== model.canRoll) {
        dodgeButton.classList.toggle("roll", model.canRoll);
        dodgeButton.querySelector("span").textContent = model.canRoll
          ? "Roll"
          : "Dodge";
        dodgeButton.setAttribute(
          "aria-label",
          model.canRoll ? "Roll to dodge" : "Dodge",
        );
        dodgeButton
          .querySelector("path")
          .setAttribute(
            "d",
            model.canRoll
              ? "M24 10a10 10 0 1 0 1 11M16 10h9V2"
              : "M5 7l8 9-8 9m13-18 8 9-8 9",
          );
      }
      revealHero(model);
      const pct = Math.round(100 * model.dodgeReady);
      if (pct !== lastCharge) {
        lastCharge = pct;
        const dodge = buttons.get("dodge");
        dodge.style.setProperty("--charge", pct + "%");
        dodge.classList.toggle("waiting", pct < 100);
      }
    }
    requestAnimationFrame(frame);
  }
  function down(e) {
    if (e.button !== 0 || !mode) return;
    const key = e.target.closest("[data-pad]")?.dataset.pad;
    if (!key) return;
    e.preventDefault();
    const el = buttons.get(key);
    el.setPointerCapture(e.pointerId);
    pressing.set(e.pointerId, {
      key,
      start: e.clientY,
      hop: false,
      threshold: buttons.get("attack").offsetHeight * 0.48,
    });
    sync();
  }
  function move(e) {
    const p = pressing.get(e.pointerId);
    if (!p) return;
    if (p.key === "left" || p.key === "right") {
      const rect = compass.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.right) * 0.5;
      if (Math.abs(dx) > rect.width * 0.035) p.key = dx < 0 ? "left" : "right";
    } else if (p.key === "attack") {
      // Swipe upwards while holding fire to jump without a third finger.
      const d = p.start - e.clientY;
      if (d > p.threshold) p.hop = true;
      if (d < p.threshold * 0.45) p.hop = false;
    }
    sync();
  }
  function release(e) {
    const p = pressing.get(e.pointerId);
    if (!p) return;
    pressing.delete(e.pointerId);
    sync();
    if (p.key === "watch" && e.type === "pointerup" && mode === gameMode()) {
      // Keep other pointers down so running and jumping work while turning the dial.
      Wrist.toggle(mode);
    }
  }
  // Keep touch-generated clicks from being delivered to the Omnitrix
  // canvas or to a menu item after this pad disappears.
  panel.addEventListener("touchstart", (e) => e.preventDefault(), {
    passive: false,
  });
  panel.addEventListener("pointerdown", down);
  panel.addEventListener("pointermove", move);
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
    panel.addEventListener(ev, release);
  panel.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("blur", clear);
  window.addEventListener("resize", clear);
  document.addEventListener("visibilitychange", clear);
  window.addEventListener("pursuitclear", clear);
  requestAnimationFrame(frame);
  function resize(size) {
    invalidate();
    panel.dataset.size =
      size === "large" ? "large" : size === "small" ? "small" : "normal";
  }
  return { enabled, native, resize, clear };
})();
