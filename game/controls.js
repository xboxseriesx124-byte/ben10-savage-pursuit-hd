/* Turn keyboard and gamepad edges into the same frame inputs used in
   Operation Mutant. Discard held inputs on menu transitions and focus loss. */
(function (P) {
  "use strict";
  const G = P.Global,
    scene = P.BaseGame.prototype,
    held = new Map(),
    taps = new Set();
  const keys = {
    37: "left",
    39: "right",
    38: "up",
    65: "left",
    68: "right",
    87: "up",
    75: "jump",
    32: "attack",
    74: "attack",
    85: "special",
    16: "dodge",
    76: "dodge",
  };
  const aliases = {
    ArrowUp: "up",
    KeyK: "jump",
    ArrowLeft: "left",
    ArrowRight: "right",
    Space: "attack",
    KeyU: "special",
    KeyL: "dodge",
  };
  let enabled = true,
    padFresh = true,
    padKeys = new Map();
  const canPlay = () =>
    enabled &&
    G.playerAlive &&
    !G.pause &&
    !G.levelChanging &&
    G.mode_collision &&
    !G.actionEndEscene &&
    !P.BaseGame.instance?.game.paused;
  function reset() {
    held.clear();
    taps.clear();
    padFresh = true;
  }
  function chooseSlot(i) {
    if (i != null && canPlay()) ClassicForms.choose(i);
  }
  function press(key, action) {
    if (!action || held.has(key) || !canPlay()) return;
    held.set(key, action);
    taps.add(action);
  }
  window.PursuitControls = {
    reset,
    chooseSlot,
    touch(action, down) {
      if (down) press("touch-" + action, action);
      else held.delete("touch-" + action);
    },
    pressed(...keys) {
      for (const action of held.values())
        for (const k of keys) if (aliases[k] === action) return true;
      return false;
    },
    tap(...keys) {
      return keys.some((k) => taps.has(aliases[k]));
    },
    consume() {
      taps.clear();
    },
    get enabled() {
      return enabled;
    },
    set enabled(v) {
      if (!v) reset();
      enabled = !!v;
    },
  };
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset();
  });
  scene.onKeyDown = function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || !canPlay()) return;
    const k = e.keyCode,
      slot = [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 81, 69, 82].indexOf(
        k >= 96 && k < 106 ? k - 48 : k,
      );
    if (slot >= 0) return chooseSlot(slot);
    press("k" + k, keys[k]);
  };
  scene.onKeyUp = function (e) {
    held.delete("k" + e.keyCode);
  };
  const init = scene.initController;
  scene.initController = function () {
    reset();
    init.call(this);
  };
  // DragonBones may finish a boss animation after a respawn or scene switch.
  // Do not let an old callback act on the next boss or an empty slot.
  const playAnimation = P.DBSprite.prototype.playEx;
  P.DBSprite.prototype.playEx = function (name, next, callback, context) {
    const boss = G.boss;
    if (callback && boss && boss.gpx && boss.gpx._dbBoss === this) {
      const onFinish = callback;
      callback = function (event) {
        if (boss === G.boss && !boss.mDeleted)
          return onFinish.call(this, event);
      };
    }
    return playAnimation.call(this, name, next, callback, context);
  };

  function pollPad(state) {
    if (!navigator.getGamepads) return;
    let pad;
    try {
      pad = Array.from(navigator.getGamepads()).find(
        (p) => p && p.connected && p.mapping === "standard",
      );
    } catch (_) {
      return;
    }
    if (!pad && !padKeys.size) {
      padFresh = false;
      return;
    }
    const next = new Map();
    if (pad) {
      const btn = (i) => pad.buttons[i] && pad.buttons[i].pressed;
      const x = pad.axes[0] || 0,
        y = pad.axes[1] || 0;
      if (btn(9)) next.set("padStart", "pause");
      if (btn(3)) next.set("padYbutton", "dial");
      if (btn(6)) next.set("padLT", "prev");
      if (btn(7)) next.set("padRT", "next");
      if (btn(4)) next.set("padLB", "roster");
      if (btn(1)) next.set("padB", "ben");
      if (btn(0)) next.set("padA", "jump");
      if (btn(2)) next.set("padX", "attack");
      if (btn(5)) next.set("padRB", "dodge");
      if (btn(12)) next.set("padUp", "up");
      if (btn(13)) next.set("padDown", "special");
      if (btn(14)) next.set("padLeft", "left");
      if (btn(15)) next.set("padRight", "right");
      if (Math.abs(x) > (padKeys.has("padXaxis") ? 0.28 : 0.45))
        next.set("padXaxis", x < 0 ? "left" : "right");
    }
    if (!padFresh) {
      for (const [key, value] of padKeys) {
        if (next.get(key) !== value) held.delete(key);
      }
      for (const [key, value] of next) {
        if (padKeys.get(key) === value) continue;
        if (value === "dial") Wrist.toggle("story");
        else if (value === "prev" || value === "next")
          Wrist.turn(value === "prev" ? -1 : 1);
        else if (value === "roster")
          window.dispatchEvent(new CustomEvent("pursuitroster"));
        else if (value === "pause")
          window.dispatchEvent(new CustomEvent("pursuitpause"));
        else value === "ben" ? chooseSlot(0) : press(key, value);
      }
    }
    padKeys = next;
    // Start may have just opened the pause menu. Ignore the first sample
    // when resuming so the button used to confirm doesn't trigger a jump.
    padFresh = !enabled;
  }

  const update = scene.update;
  scene.update = function () {
    if (enabled && G.player) pollPad(this);
    if (!this.game.paused) update.call(this);
  };
})(TProject);
