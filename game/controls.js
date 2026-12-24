/* Input and locomotion for the supplied Phaser game. */
(function (P) {
  "use strict";
  const G = P.Global;
  const scene = P.BaseGame.prototype;
  const actor = P.TactionPlayer.prototype;
  const cannon = P.clsActionCannonbolt.prototype;
  const vine = P.clsActionWildvine.prototype;
  const held = new Map();
  const bindings = {
    37: "left",
    38: "up",
    39: "right",
    40: "down",
    65: "left",
    87: "up",
    68: "right",
    83: "down",
    32: "attack",
    74: "attack",
    90: "wheel",
    48: "ben",
    49: "fire",
    50: "ball",
    51: "beast",
    52: "vine",
    96: "ben",
    97: "fire",
    98: "ball",
    99: "beast",
    100: "vine",
  };
  const directions = { up: "Up", right: "Right", down: "Down", left: "Left" };
  const forms = { fire: "Up", ball: "Right", beast: "Down", vine: "Left" };
  // Phaser simulates 60 physics ticks per second. Suspend input windows with the game.
  const JUMP_BUFFER = 8,
    EDGE_GRACE = 6,
    ATTACK_BUFFER = 5;
  let jump = 0,
    grace = 0,
    attack = 0;
  let enabled = true,
    owner = null,
    padKeys = new Map(),
    padFresh = true;
  let radarPending = false;

  function active(scene) {
    return !!(
      scene &&
      scene.game &&
      scene.game.state.current === "BaseGame" &&
      G.game &&
      G.player &&
      G.player.action
    );
  }
  function canPlay(scene) {
    return (
      enabled &&
      active(scene) &&
      !scene.game.paused &&
      G.playerAlive &&
      !G.levelChanging &&
      G.mode_collision
    );
  }
  function down(action) {
    for (const value of held.values()) if (value === action) return true;
    return false;
  }
  function horizontal() {
    // Most recent physical press wins. Releasing it restores the other direction.
    let axis = 0;
    for (const value of held.values()) {
      if (value === "left") axis = -1;
      if (value === "right") axis = 1;
    }
    return axis;
  }
  function releaseAttack() {
    const a = G.player.action;
    if (G.panelWilmutt) {
      if (radarPending) G.panelWilmutt = false;
      else if (G.mc_panel_wilmutt) {
        G.game.removePanelWilmutt();
        G.mc_panel_wilmutt = null;
      }
      radarPending = false;
    }
    a.subKeySpaceEnd();
    a.toAction = false;
  }
  function reset() {
    held.clear();
    window.ClassicForms?.jump(false);
    jump = grace = attack = 0;
    padFresh = true;
    const state = P.BaseGame.instance;
    if (active(state)) {
      const a = G.player.action;
      if (G.activePanelChange) {
        G.game.removePanelChange();
        G.setPause(false);
        if (state._hud._mobileButtons) state._hud.showMobileUI();
      }
      a.subKeyRightEnd();
      a.subKeyLeftEnd();
      a.subKeyUpEnd();
      releaseAttack();
    }
    radarPending = false;
  }
  window.PursuitControls = {
    reset,
    chooseSlot(i) {
      if (i == null) return;
      const state = P.BaseGame.instance;
      const keyCode = [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 81, 69, 82][i];
      state.onKeyDown({ keyCode });
      state.onKeyUp({ keyCode });
    },
    get enabled() {
      return enabled;
    },
    set enabled(value) {
      value = !!value;
      if (!value && enabled) reset();
      enabled = value;
    },
  };
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset();
  });

  function selectForm(state, direction) {
    ClassicForms.choose(0);
    state["subKey" + direction + "Ini"]();
    // Re-selecting the same form closes the wheel without running the
    // transformation animation that normally clears this field.
    if (G.playerTemp === G.activePlayer && !G.pause) G.playerTemp = 0;
  }
  function press(state, key, action) {
    if (!action || held.has(key) || !canPlay(state)) return;
    if (G.activePanelChange) {
      const dir = directions[action] || forms[action];
      // Wheel commands never leak into running or jumping on the following frame.
      held.set(key, "selection");
      if (dir) selectForm(state, dir);
      else if (action === "ben") state.subKeyZEnd();
      return;
    }
    if (G.pause || G.panelWilmutt) return;
    if (action === "wheel" || forms[action] || action === "ben") {
      // Route shortcuts through the same on-ground, energy and cutscene checks.
      const a = G.player.action;
      if (
        G.playerTemp ||
        !G.playerActiveChange ||
        !a.onground ||
        a.shooting ||
        a.jumping ||
        (action === "ben" && G.activePlayer === G.PLAYER_BEN)
      )
        return;
      // A landing can leave the outgoing air state set for one extra frame.
      if (
        a.state === G.ST_PLAYER_JUMP_RIGHT ||
        a.state === G.ST_PLAYER_JUMP_LEFT ||
        a.state === G.ST_PLAYER_FALL_RIGHT ||
        a.state === G.ST_PLAYER_FALL_LEFT ||
        a.state === G.ST_PLAYER_JUMP_SHOOT_RIGHT ||
        a.state === G.ST_PLAYER_JUMP_SHOOT_LEFT ||
        a.state === G.ST_PLAYER_SHOOT_RIGHT ||
        a.state === G.ST_PLAYER_SHOOT_LEFT
      ) {
        a.state =
          a.mDir === G.DIR_RIGHT
            ? G.ST_PLAYER_STAND_RIGHT
            : G.ST_PLAYER_STAND_LEFT;
      }
      state.subKeyZIni();
      if (!G.activePanelChange) return;
      jump = attack = 0;
      releaseAttack();
      held.set(key, action);
      if (action === "ben") state.subKeyZEnd();
      else if (forms[action]) selectForm(state, forms[action]);
      return;
    }
    const first = !down(action);
    held.set(key, action);
    if (!first) return;
    if (action === "up" || action === "jump") {
      jump = JUMP_BUFFER;
      ClassicForms.jump(true);
    }
    if (action === "attack") {
      attack = ATTACK_BUFFER;
      G.player.action.subKeySpaceIni();
    }
  }
  function release(state, key) {
    const action = held.get(key);
    held.delete(key);
    if (!action || !active(state) || down(action)) return;
    if (action === "wheel" && G.activePanelChange) state.subKeyZEnd();
    if (action === "attack") releaseAttack();
    if (
      (action === "up" || action === "jump") &&
      !down("up") &&
      !down("jump")
    ) {
      ClassicForms.jump(false);
      G.player.action.subKeyUpEnd();
    }
  }
  scene.onKeyDown = function (event) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    const extra = ClassicForms.shortcuts[event.keyCode];
    if (extra && canPlay(this)) {
      const key = "key" + event.keyCode;
      if (!held.has(key)) {
        press(this, key, "fire");
        if (held.has(key) && (G.playerTemp === 4 || G.activePlayer === 4))
          ClassicForms.choose(extra);
      }
      return;
    }
    const action = bindings[event.keyCode];
    if (!action || !canPlay(this)) return;
    if (event.preventDefault) event.preventDefault();
    press(this, "key" + event.keyCode, action);
  };
  scene.onKeyUp = function (event) {
    release(this, "key" + event.keyCode);
  };
  const init = scene.initController;
  scene.initController = function () {
    reset();
    owner = G.player;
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
      if (btn(3)) next.set("padYbutton", "roster");
      if (btn(4)) next.set("padLB", "wheel");
      if (btn(1)) next.set("padB", "ben");
      if (btn(0)) next.set("padA", "jump");
      if (btn(2)) next.set("padX", "attack");
      if (btn(12)) next.set("padUp", "up");
      if (btn(13)) next.set("padDown", "down");
      if (btn(14)) next.set("padLeft", "left");
      if (btn(15)) next.set("padRight", "right");
      // Vertical stick motion is reserved for selecting forms. A jumps.
      if (
        (btn(4) || G.activePanelChange) &&
        Math.abs(y) > Math.max(0.5, Math.abs(x))
      ) {
        next.set("padY", y < 0 ? "up" : "down");
      } else if (Math.abs(x) > (padKeys.has("padXaxis") ? 0.28 : 0.45)) {
        next.set("padXaxis", x < 0 ? "left" : "right");
      }
    }
    if (!padFresh) {
      for (const [key, value] of padKeys) {
        if (next.get(key) !== value) release(state, key);
      }
      for (const [key, value] of next) {
        if (padKeys.get(key) === value) continue;
        if (value === "roster")
          window.dispatchEvent(new CustomEvent("pursuitroster"));
        else if (value === "pause")
          window.dispatchEvent(new CustomEvent("pursuitpause"));
        else press(state, key, value);
      }
    }
    padKeys = next;
    // Start may have just opened the pause menu. Ignore the first sample
    // when resuming so the button used to confirm doesn't trigger a jump.
    padFresh = !enabled;
  }

  // Let mines detect the radar on a simulation tick before freezing the scene.
  // The original wall-clock timeout raced key-up and could leave the panel stuck.
  P.clsGame.prototype.createPanelWilmutt = function () {
    G.panelWilmutt = radarPending = true;
  };
  const update = scene.update;
  scene.update = function () {
    if (owner !== G.player) {
      reset();
      owner = G.player;
    }
    if (enabled && active(this)) pollPad(this);
    if (this.game.paused) return;
    if (canPlay(this) && !G.pause && !G.panelWilmutt) {
      const a = G.player.action,
        dir = horizontal();
      a.toLeft = dir < 0;
      a.toRight = dir > 0;
      if (dir) a.mDir = dir > 0 ? G.DIR_RIGHT : G.DIR_LEFT;
      if (
        a instanceof P.clsActionCannonbolt ||
        a instanceof P.clsActionWilmutt
      ) {
        a.toAction = false;
        attack = 0;
      } else {
        a.toAction = down("attack") || attack > 0;
      }
    }
    update.call(this);
    if (radarPending && G.panelWilmutt) {
      radarPending = false;
      if (G.pause || !canPlay(this) || !down("attack")) {
        G.panelWilmutt = false;
      } else {
        G.setPause(true);
        const panel = (G.mc_panel_wilmutt = this.game.make.graphics(0, 0));
        panel.beginFill(0, 0.7);
        panel.drawRect(0, 0, this.game.width, this.game.height);
        panel.endFill();
        this.backLayer.addChild(panel);
      }
    }
  };

  const check = actor.checkOrderKey;
  actor.checkOrderKey = function () {
    if (G.playerAlive && !G.panelWilmutt && enabled) {
      if (this.onground) grace = EDGE_GRACE;
      const launch = jump > 0 && grace > 0 && !this.shooting;
      const sustain =
        !this.onground &&
        this.jumping &&
        this.dy < 0 &&
        (down("up") || down("jump")) &&
        this.mElevation <= P.TactionPlayer.MAX_TIME_JUMP;
      if (launch) {
        // Consume the grace period exactly once, including when just off an edge.
        this.onground = true;
        this.jumping = false;
        this.mElevation = 0;
        jump = grace = 0;
      } else {
        if (!this.onground && grace > 0) --grace;
        if (jump > 0) --jump;
        if (!sustain) this.mElevation = 100;
      }
      this.toUp = launch || sustain;
      if (attack > 0) {
        if (!launch && !this.shooting && (this.onground || this.jumping))
          attack = 0;
        else --attack;
      }
    } else {
      jump = grace = attack = 0;
    }
    check.call(this);
  };

  const position = actor.updatePosition;
  actor.updatePosition = function () {
    // Preserve running speed when jumping. Aerial strikes also allow steering.
    if (!this.onground && !this.mSpecial && G.playerAlive && !G.panelWilmutt) {
      this.dx = this.toRight ? this.DX_MAX : this.toLeft ? -this.DX_MAX : 0;
    }
    position.call(this);
  };
  P.clsActionCannonbolt.DIF_SPIN = 0.6;
  const startRoll = cannon.subKeySpaceIni;
  cannon.subKeySpaceIni = function () {
    startRoll.call(this);
    // Apply the matching hitbox on this press, even at the apex of a jump.
    if (!this.onground) this.activeAnimation("SHOOT_R");
  };
  const rollAnimation = cannon.activeAnimation;
  cannon.activeAnimation = function (name) {
    // Entering the finish in ball mode must allow the scripted attack to play.
    if (!G.mode_collision) return actor.activeAnimation.call(this, name);
    rollAnimation.call(this, name);
  };
  const stopRoll = cannon.subKeySpaceEnd;
  cannon.subKeySpaceEnd = function () {
    if (!this.mSpecial) return;
    stopRoll.call(this);
    // The shipped code permanently lowered jump strength after the first roll
    // and only restored Cannonbolt's hitbox once the player stopped walking.
    this.IMPULSE = -15.5;
    if (G.mode_collision && G.playerAlive) {
      this.orderStand(this.mDir);
      if (!this.onground)
        this.activeAnimation(this.mDir === G.DIR_RIGHT ? "FALL_R" : "FALL_L");
    }
  };

  // Levels with an anchor set keep their native swing controller. On the maps
  // shipped without any anchors, use the existing jump sprites and shared physics.
  for (const name of [
    "init",
    "checkState",
    "updatePosition",
    "checkCollision",
    "onEndAnimation",
  ]) {
    const swing = vine[name];
    vine[name] = function () {
      if (this.mPlayer.mAnchorPoints.getCount())
        return swing.apply(this, arguments);
      if (name === "init") this.FLOOR_Y = 250;
      return actor[name].apply(this, arguments);
    };
  }
  vine.orderShoot = vine.orderShootJump = function (dir) {
    if (this.shooting) return;
    if (this.onground) this.dx = 0;
    this.shooting = true;
    this.activeAnimation(dir === G.DIR_RIGHT ? "SHOOT_R" : "SHOOT_L");
    G.game.createBulletPlayer(
      "mc_bullet_player_wildvine",
      this.mPlayer._x - G.world._x,
      this.mPlayer._y - 35 - G.world._y,
      10,
      G.SHOOT_ARC,
      5,
      dir,
      1,
      1,
    );
  };
})(window.TProject);
