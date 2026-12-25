/* Ben 10 • Savage Pursuit — menus, game clock and local campaign saves. */
(() => {
  "use strict";
  const P = TProject,
    G = P.Global,
    scene = P.BaseGame.prototype,
    $ = (s) => document.querySelector(s);
  const home = $("#home"),
    menu = $("#main"),
    overlay = $("#overlay"),
    content = $("#content"),
    view = $("#view");
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem("pursuit.v1." + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, val) => {
    try {
      localStorage.setItem("pursuit.v1." + key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  };
  const opts = {
    music: 78,
    effects: 93,
    muted: false,
    autoFire: false,
    padSize: "normal",
    hd: true,
    fx: true,
    finishers: true,
    ...read("options", {}),
  };
  const chapters = [
    "",
    "Wild Valley",
    "Valley Showdown",
    "Valley Escape",
    "Flooded Ruins",
    "Ruins Showdown",
    "Escape from the Ruins",
  ];
  const names = ["", "BEN", "WILDMUTT", "CANNONBOLT", "HEATBLAST", "WILDVINE"];
  const controls = window.PursuitControls;
  let save = read("save", null),
    record = +read("record", 0) || 0,
    restoring = null,
    panel = "loading",
    game = null,
    playing = false;
  let messageUntil = 0,
    startUntil = 0,
    waitPad = true,
    lastActions = [],
    navIndex = -1,
    worldArt = null;

  if (
    !save ||
    !Number.isInteger(save.level) ||
    save.level < 1 ||
    save.level > 6 ||
    ![save.x, save.y, save.score, save.extra, save.lives].every(
      Number.isFinite,
    ) ||
    !Array.isArray(save.cards) ||
    !save.cards.every((a) => Array.isArray(a) && a.length === 3)
  )
    save = null;
  const events = new Set();
  function schedule(callback, delay = 0, repeat) {
    const e = { callback, delay, due: clock.now + delay, repeat };
    events.add(e);
    return e;
  }
  const clock = {
    now: 0,
    after: (fn, ms) => schedule(fn, ms, false),
    loop: (fn, ms) => schedule(fn, ms, true),
    cancel: (e) => events.delete(e),
    tick() {
      clock.now += 1000 / 60;
      dragonBones.PhaserFactory._clockHandler(1 / 60);
      for (const e of events) {
        if (e.due > clock.now + 0.0001) continue;
        if (e.repeat) e.due += e.delay;
        else events.delete(e);
        e.callback();
      }
    },
  };
  function resolution() {
    return opts.hd
      ? !TouchPad.enabled &&
        game?.renderType !== Phaser.CANVAS &&
        Math.min(innerHeight, innerWidth / 1.5) * devicePixelRatio > 850
        ? 3
        : 2
      : 1;
  }
  function fit() {
    if (!game?.renderer) return;
    const r = resolution(),
      renderer = game.renderer;
    if (renderer.resolution !== r || game.canvas.width !== 600 * r) {
      renderer.resolution = game.resolution = r;
      renderer.renderSession.resolution = r;
      renderer.resize(600, 400);
    }
    if ($("#fx").width !== 600 * r) {
      $("#fx").width = 600 * r;
      $("#fx").height = 400 * r;
    }
  }
  function apply() {
    TouchPad.resize(opts.padSize);
    BenAudio.set(opts);
    Frontier.configure(opts);
    HDCharacters.enabled = !!opts.hd;
    document.body.classList.toggle("calm", !opts.fx);
    $("#footer [data-go=mute] use").setAttribute(
      "href",
      opts.muted ? "#silent" : "#speaker",
    );
    fit();
    worldArt?.draw(opts.hd, opts.fx);
    if (playing) game.canvas.style.filter = "";
    write("options", opts);
  }
  function best() {
    if (G.score > record) {
      record = G.score;
      write("record", record);
    }
  }
  function notify(s, ms = 2200) {
    const bar = $("#notice");
    bar.textContent = s;
    bar.hidden = false;
    messageUntil = clock.now + ms;
  }
  function storeProgress(isCheckpoint = false) {
    if (G.level < 1 || G.level > 6) return;
    const cards = (G.mzCoins || []).map((x) => [x[1], x[2], x[3]]);
    save = {
      level: G.level,
      x: G.posX,
      y: G.posY,
      score: G.score,
      extra: G.scoreExtraLife,
      lives: G.playerNumLife,
      cards,
      checkpoint: isCheckpoint,
      foes: G.enemiesDie || 0,
    };
    best();
    const ok = write("save", save);
    if (!ok) notify("Could not save on this device.");
    else if (isCheckpoint) notify("Progress saved", 1450);
  }
  function checkpoint() {
    if (save?.level === G.level && Math.abs(save.x - G.posX) < 2) return;
    storeProgress(true);
  }
  function renderer() {
    // Do not spend the CPU budget on a software GL driver.
    const node = document.createElement("canvas");
    const gl = node.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    if (!gl) return Phaser.CANVAS;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const useCanvas =
      info &&
      /swiftshader|llvmpipe|software rasterizer/i.test(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      );
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return useCanvas ? Phaser.CANVAS : Phaser.AUTO;
  }
  window.Remaster = {
    clock,
    resolution,
    checkpoint,
    renderer,
    get finishers() {
      return opts.fx && opts.finishers;
    },
    get autoFire() {
      return !!opts.autoFire;
    },
    get playable() {
      return (
        playing &&
        panel === "game" &&
        !game?.paused &&
        G.playerAlive &&
        !G.pause &&
        !G.levelChanging &&
        G.mode_collision &&
        !G.actionEndEscene
      );
    },
    backAndroid() {
      if (Wrist.dismiss()) return true;
      if (panel === "home" || panel === "loading") return false;
      if (panel === "frontier") Frontier.back();
      else back();
      return true;
    },
  };
  window.addEventListener("resize", fit);
  function setMode(which) {
    if (which !== "game") Wrist.close();
    TouchPad.clear?.();
    panel = which;
    navIndex = -1;
    waitPad = true;
    document
      .querySelectorAll(".selected")
      .forEach((b) => b.classList.remove("selected"));
    document.activeElement?.blur();
    overlay.hidden = ["home", "game", "loading", "frontier"].includes(which);
    if (overlay.hidden) content.replaceChildren();
    controls.enabled = which === "game";
  }
  function showMenu() {
    playing = false;
    view.hidden = true;
    home.hidden = false;
    $("#boot").hidden = true;
    $("#footer").hidden = menu.hidden = false;
    $("#quit").hidden = !window.BenDesktop;
    $("#main .action span").textContent = save ? "Continue" : "Play";
    $("#main [data-go=new]").hidden = !save;
    $("#main .action").title = save ? chapters[save.level] : "Start campaign";
    setMode("home");
    BenAudio.duck(false);
    game.canvas.style.filter = "";
  }
  function pause() {
    if (
      !playing ||
      panel !== "game" ||
      !game ||
      (G.levelChanging && G.level === 7)
    )
      return;
    game.paused = true;
    BenAudio.duck(true);
    show("pause");
  }
  function openRoster() {
    if (
      !playing ||
      panel !== "game" ||
      game.paused ||
      G.pause ||
      !G.playerAlive ||
      G.levelChanging ||
      G.playerTemp
    )
      return;
    const a = G.player?.action;
    if (
      !a ||
      !G.mode_collision ||
      !G.playerActiveChange ||
      G.actionEndEscene ||
      G.pieceModulator
    ) {
      notify("Omnitrix unavailable during transitions.", 1300);
      return;
    }
    setMode("frontier");
    game.paused = true;
    BenAudio.duck(true);
    Frontier.selectClassic(
      game,
      opts,
      ClassicForms.id,
      (i) => {
        resume();
        if (i != null) Wrist.activate("story", i);
      },
      () => go("mute"),
    );
  }
  function resume() {
    setMode("game");
    game.paused = false;
    BenAudio.duck(false);
  }
  function launch(fresh) {
    if (fresh) {
      save = null;
      write("save", null);
    }
    restoring = save;
    G.level = save?.level || 1;
    game.paused = false;
    BenAudio.duck(false);
    BenAudio.stopEffects();
    setMode("loading");
    game.state.start("BaseGame", true);
  }
  function exitToMenu() {
    best();
    game.paused = false;
    events.clear();
    ClassicForms.clear();
    playing = false;
    worldArt?.close();
    worldArt = null;
    game.state.start("MainMenu", true);
    setMode("loading");
  }
  function back() {
    if (panel === "pause") resume();
    else if (panel === "comic") show("help");
    else if (["exit", "reset"].includes(panel)) showMenu();
    else if (["help", "skins", "options", "restart"].includes(panel))
      playing ? show("pause") : showMenu();
    else if (panel === "game") pause();
    else if (panel === "home" && window.BenDesktop) show("exit");
    else if (["lost", "won"].includes(panel)) exitToMenu();
  }
  const icon = (id) => '<svg><use href="#' + id + '"/></svg>';
  const btn = (label, go, shape = "", primary = false) =>
    '<button data-go="' +
    go +
    '" ' +
    (primary ? 'class="action"' : "") +
    ">" +
    (shape ? icon(shape) : "") +
    label +
    (primary ? icon("next") : "") +
    "</button>";
  const volume = (label, key) =>
    "<label>" +
    label +
    '<input type="range" min="0" max="100" step="1" data-volume="' +
    key +
    '" value="' +
    opts[key] +
    '"><output>' +
    opts[key] +
    "</output></label>";
  const sizeNames = { small: "Small", normal: "Normal", large: "Large" };
  const toggle = (label, key, value) =>
    "<label>" + label + btn(value, key) + "</label>";
  function show(id) {
    setMode(id);
    let sub = "SAVAGE PURSUIT",
      title = "",
      text = "";
    switch (id) {
      case "pause":
        sub = "STAGE 0" + (G.level <= 3 ? 1 : 2) + "  /  " + chapters[G.level];
        title = "Game Paused";
        text =
          btn("Resume", "back", "play", true) +
          btn("Ben’s Outfits", "skins", "shirt") +
          btn("How to Play", "help", "controller") +
          btn("Options", "options", "cog") +
          btn("Restart from Checkpoint", "restart", "back") +
          btn("Main Menu", "home", "exit");
        break;
      case "skins":
        title = "Ben’s Outfits";
        sub = "OMNITRIX   /   CUSTOMIZE";
        text = Omnitrix.closet();
        break;
      case "help":
        const fieldGuide =
          "<p><b>Alien moves</b> &nbsp; Hold Attack for three hits. Press <b>U</b>, D-pad Down or the Special button to use an alien’s signature move. All forms share a recharge timer. Open the Omnitrix list and select <b>Move List</b> to watch each attack.</p>" +
          "<p><b>Team attacks</b> &nbsp; Gwen hunts fliers and Max covers the ground. Hold Attack for Ben’s three-punch combo or strike in midair. Dodge just before impact to power up your next hit. Finish a foe yourself to trigger a team move. Disable finishers in Options.</p>" +
          "<p><b>Family support</b> &nbsp; At 60 HP or less, Gwen blocks the next regular hit and shields you for 2.8 seconds. At 30 HP or less, Grandpa Max sends a kit worth 30 HP. Each can help once per attempt. Watch out for pits!</p>";
        title = "How to Play";
        sub = "BEN 10  /  FIELD GUIDE";
        if (TouchPad.enabled) {
          text =
            "<p>Find the Transmodulator parts before Dr. Animo does. Defeat the boss and return to the Rust Bucket.</p>" +
            fieldGuide +
            '<div class="touchGuide"><div><b>MOVE</b>Slide between the arrows to change direction.</div>' +
            "<div><b>JUMP</b>Hold to jump higher. Land on regular enemies to bounce.</div>" +
            "<div><b>ATTACK</b>Hold to keep attacking. Swipe up to jump while attacking.</div>" +
            "<div><b>ROLL / DODGE</b>Ben rolls on the ground. Dodge in midair or as an alien. The ring shows the cooldown.</div>" +
            "<div><b>OMNITRIX</b>Tap the watch while running or jumping. Use the dial arrows to pick an alien. Tap the center to transform.</div>" +
            "<div><b>LIST</b>Tap LIST to pause and choose from all 12 aliens. A red dial means the Omnitrix is recharging.</div></div>" +
            "<p>Hold Jump to fly as Stinkfly or glide as Ghostfreak. Avoid the orange warning lines and strike when you see <b>ATTACK!</b></p>" +
            '<div class="row">' +
            btn("Original Comic", "comic") +
            btn("Back", "back", "back") +
            "</div>";
          break;
        }
        text =
          "<p>Find the Transmodulator parts before Dr. Animo does. Defeat the boss and return to the Rust Bucket. Collect cards for points and extra lives.</p>" +
          fieldGuide +
          '<div class="grid"><div><kbd>A</kbd><kbd>D</kbd> or ← → &nbsp; Move</div><div><kbd>W</kbd>, K or ↑ &nbsp; Jump</div><div><kbd>Space</kbd> or J &nbsp; Attack</div><div><kbd>Esc</kbd> Pause</div></div>' +
          "<p>Press <b>Z</b> to open the Omnitrix while running or jumping. Turn the dial with <b>Q / E</b>. Press <b>Z</b> again or <b>Enter</b> to transform. <b>Tab</b> pauses the game to show all 12 aliens. Press <b>0</b> to return to Ben.</p>" +
          "<p>Press <b>L</b> or <b>Shift</b> to roll as Ben. In midair or as an alien, the same key makes you dodge. Hold <b>J</b> to keep attacking. Hold Jump to fly as Stinkfly or glide as Ghostfreak.</p>" +
          "<p><b>Shortcuts with the dial closed</b><br><b>1</b> Heatblast · <b>2</b> Cannonbolt · <b>3</b> Wildmutt · <b>4</b> Wildvine · <b>5</b> Diamondhead · <b>6</b> XLR8 · <b>7</b> Four Arms · <b>8</b> Grey Matter · <b>9</b> Stinkfly · <b>Q</b> Ripjaws · <b>E</b> Upgrade · <b>R</b> Ghostfreak</p>" +
          '<p><b>Gamepad</b> &nbsp; Use the stick or D-pad to move, A to jump, X to attack, Y to choose an alien, RB to roll or dodge and Start to pause.</p><div class="row">' +
          btn("Original Comic", "comic") +
          btn("Back", "back", "back") +
          "</div>";
        break;
      case "comic":
        title = "The Mission";
        sub = "ORIGINAL COMIC";
        text = '<div id="comic"></div>' + btn("Back", "back", "back");
        break;
      case "options":
        title = "Options";
        sub = "CONTROLS  /  AUDIO  /  VIDEO";
        text =
          toggle("Auto-fire", "autoFire", opts.autoFire ? "On" : "Off") +
          (TouchPad.enabled
            ? toggle("Button size", "padSize", sizeNames[opts.padSize])
            : "") +
          volume("Music", "music") +
          volume("Sound effects", "effects") +
          toggle("Master sound", "mute", opts.muted ? "Off" : "On") +
          toggle("Graphics", "hd", opts.hd ? "Remastered" : "Classic") +
          toggle("Team finishers", "finishers", opts.finishers ? "On" : "Off") +
          toggle("Visual effects", "fx", opts.fx ? "On" : "Off") +
          btn("Toggle Fullscreen &nbsp; [F11]", "full", "expand") +
          btn("Back", "back", "back");
        break;
      case "lost":
      case "won":
        sub =
          id === "won" ? "TRANSMODULATOR RECOVERED" : "BEN 10  /  OUT OF LIVES";
        title = id === "won" ? "Mission Complete!" : "Game Over";
        text =
          "<p>Score &nbsp; <b>" +
          G.score +
          "</b> &nbsp; &nbsp; High score &nbsp; <b>" +
          record +
          "</b></p>" +
          (id === "won"
            ? "<p><b>Gwen</b> &nbsp; Both parts are safe. I wiped the signal before Animo could lock on.</p><p><b>Grandpa Max</b> &nbsp; Good work, you two. Now who wants to explain the scorch marks on the RV?</p>" +
              "<p><b>Master Control unlocked!</b> Enable it in the Omnitrix.</p>" +
              btn("New Stages", "expedition", "dial")
            : "") +
          btn(
            id === "won" ? "Play Again" : "Retry",
            id === "won" ? "fresh" : "retry",
            "play",
            true,
          ) +
          btn("Main Menu", "home", "exit");
        break;
      case "halfway":
        title = "Stage 01 Clear";
        sub = "ON TO THE RUINS";
        text =
          "<p>Score &nbsp; <b>" +
          G.score +
          "</b> &nbsp; &nbsp; Cards &nbsp; <b>" +
          G.game.coinsTaken() +
          " / 10</b></p>" +
          "<p><b>Grandpa Max</b> &nbsp; The first part is locked in my Plumber case. Gwen, did you get a reading?</p><p><b>Gwen</b> &nbsp; Two, actually. One at the ruins and one in the sky above them. Ben, bring your flying gear.</p>" +
          btn("Next Stage", "advance", "play", true);
        break;
      case "reset":
      case "exit":
      case "restart":
        const exiting = id === "exit",
          restarting = id === "restart";
        title = exiting ? "Quit Game?" : restarting ? "Reload?" : "New Game?";
        text =
          "<p>" +
          (exiting
            ? "Your progress is saved up to the last checkpoint."
            : restarting
              ? "You’ll return to the last checkpoint in " +
                chapters[save?.level || 1] +
                "."
              : "This will overwrite your saved campaign in " +
                chapters[save?.level || 1] +
                ".") +
          "</p>" +
          '<div class="row">' +
          btn("Cancel", "back") +
          btn(
            exiting ? "Quit" : restarting ? "Reload" : "Start",
            exiting ? "quit" : restarting ? "retry" : "fresh",
          ) +
          "</div>";
        break;
    }
    overlay.dataset.panel = id;
    $("#eyebrow").textContent = sub;
    $("h1").textContent = title;
    $("#close").hidden = ["lost", "won", "halfway"].includes(id);
    content.innerHTML = text;
    if (id === "skins") Omnitrix.portraits();
    $("article").scrollTop = 0;
    if (id === "comic") {
      const rect = game.cache.getFrameByName("ui", "prologue"),
        page = document.createElement("canvas");
      page.setAttribute("role", "img");
      page.setAttribute(
        "aria-label",
        "Dr. Animo sends his mutants to find parts for his Transmodulator. Ben, Gwen and Grandpa Max investigate. Ben must recover the parts before Animo can finish his device.",
      );
      page.width = rect.width;
      page.height = rect.height;
      page.style.width = "100%";
      page
        .getContext("2d")
        .drawImage(
          game.cache.getImage("ui"),
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          0,
          0,
          rect.width,
          rect.height,
        );
      $("#comic").append(page);
    }
  }
  function go(key) {
    if (panel === "skins" && (/^look[0-5]$/.test(key) || key === "master")) {
      if (key === "master") Omnitrix.toggle();
      else Omnitrix.equip(Number(key.slice(4)));
      const before = $("article").scrollTop;
      content.innerHTML = Omnitrix.closet();
      Omnitrix.portraits();
      $("article").scrollTop = before;
      return;
    }
    switch (key) {
      case "expedition":
      case "frontier":
        setMode("frontier");
        home.hidden = true;
        return Frontier.open(
          game,
          opts,
          () => {
            P.SoundMixer.play("snd_loop_menu", 0.3, true);
            showMenu();
          },
          () => go("mute"),
          key === "expedition",
        );
      case "start":
      case "retry":
        return launch(false);
      case "fresh":
        return launch(true);
      case "new":
        return show("reset");
      case "quit":
        return window.BenDesktop?.quit();
      case "pause":
        return pause();
      case "home":
        return exitToMenu();
      case "back":
        return back();
      case "advance":
        setMode("game");
        return G.game.panelDestroyAndGotoNextLevel();
      case "full":
        if (window.BenDesktop) window.BenDesktop.fullscreen();
        else if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
        return;
      case "padSize": {
        opts.padSize =
          { small: "normal", normal: "large", large: "small" }[opts.padSize] ||
          "normal";
        apply();
        $("#content [data-go=padSize]").textContent = sizeNames[opts.padSize];
        return;
      }
      case "autoFire":
      case "mute":
      case "hd":
      case "finishers":
      case "fx":
        const opt = key === "mute" ? "muted" : key;
        opts[opt] = !opts[opt];
        apply();
        if (panel === "options") {
          const selected = $("#content [data-go=" + key + "]");
          selected.textContent =
            key === "hd"
              ? opts.hd
                ? "Remastered"
                : "Classic"
              : (key === "mute" ? !opts.muted : opts[opt])
                ? "On"
                : "Off";
        } else if (panel === "game")
          notify(opts.muted ? "Sound off" : "Sound on", 1000);
        return;
      default:
        return show(key);
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) {
      b.blur();
      go(b.dataset.go);
    }
  });
  document.addEventListener("input", (e) => {
    const b = e.target;
    if (b.dataset.volume) {
      opts[b.dataset.volume] = +b.value;
      b.nextElementSibling.textContent = b.value;
      apply();
    }
  });
  function choices() {
    const root = panel === "home" ? "#home" : "#content";
    return [
      ...document.querySelectorAll(root + " button," + root + " input"),
    ].filter((b) => b.getClientRects().length);
  }
  function nav(key) {
    if (panel === "game" || panel === "loading") return;
    const a = choices();
    if (!a.length) return;
    let i = a.indexOf(document.activeElement);
    if (key === "enter") {
      (a[i] || a[0]).click();
      return;
    }
    if (key === "left" || key === "right") {
      if (a[i]?.tagName === "INPUT") {
        const b = a[i];
        b.value = +b.value + (key === "left" ? -5 : 5);
        b.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
    }
    const size = a.length,
      d = key === "up" || key === "left" ? -1 : 1;
    navIndex = i < 0 ? (d < 0 ? size - 1 : 0) : (i + size + d) % size;
    a.forEach((b) => b.classList.remove("selected"));
    a[navIndex].focus();
    a[navIndex].classList.add("selected");
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (panel === "frontier") return;
      const key = e.code;
      if (panel === "game" && key === "KeyC") {
        if (!e.repeat) ClassicForms.quick();
        return;
      }
      if (panel === "game" && (key === "Tab" || key === "KeyZ")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) openRoster();
        return;
      }
      if (
        key === "KeyM" ||
        key === "Escape" ||
        (key === "KeyP" && ["pause", "game"].includes(panel))
      ) {
        if (!e.repeat && panel !== "loading")
          key === "KeyM" ? go("mute") : back();
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }
      if (panel === "game") {
        if (
          ["Space", "ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft"].includes(
            key,
          )
        )
          e.preventDefault();
        return;
      }
      const command = {
        Enter: "enter",
        NumpadEnter: "enter",
        Space: "enter",
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        KeyW: "up",
        KeyS: "down",
        KeyA: "left",
        KeyD: "right",
      }[key];
      if (command) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (!e.repeat || command !== "enter") nav(command);
      }
    },
    true,
  );
  window.addEventListener("blur", pause);
  window.addEventListener("pursuitpause", pause);
  window.addEventListener("pursuitroster", openRoster);
  $("#watch").onclick = () => Wrist.toggle("story");
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  function menuPad() {
    requestAnimationFrame(menuPad);
    if (
      panel === "frontier" ||
      panel === "game" ||
      panel === "loading" ||
      !navigator.getGamepads
    )
      return;
    let pad;
    try {
      pad = Array.from(navigator.getGamepads()).find(
        (p) => p?.mapping === "standard",
      );
    } catch {
      return;
    }
    if (!pad) return;
    const down = (i) => pad.buttons[i]?.pressed;
    const a = [
      down(0),
      down(1),
      down(9),
      down(12) || pad.axes[1] < -0.55,
      down(13) || pad.axes[1] > 0.55,
      down(14) || pad.axes[0] < -0.55,
      down(15) || pad.axes[0] > 0.55,
    ];
    const hit = a.findIndex((p, i) => p && !lastActions[i]);
    lastActions = a;
    if (waitPad) {
      waitPad = false;
      return;
    }
    if (hit === 1 || (hit === 2 && panel === "pause")) back();
    else if (hit >= 0)
      nav(["enter", "", "enter", "up", "down", "left", "right"][hit]);
  }
  requestAnimationFrame(menuPad);
  const loading = P.BasePreloader.prototype.loadingUpdate;
  P.BasePreloader.prototype.loadingUpdate = function (n) {
    $("#loading i").style.transform = "scaleX(" + n / 100 + ")";
    $("#amount").textContent = n + "%";
    return loading.apply(this, arguments);
  };
  P.MainMenu.prototype.create = function () {
    game = this.game;
    HDCharacters.bind(game);
    apply();
    showMenu();
    P.SoundMixer.play("snd_loop_menu", 0.3, true);
  };
  // Follow the landing line, with look-ahead reversed on the return run.
  const move = P.TactionPlayer.prototype.moveWorld;
  P.TactionPlayer.prototype.moveWorld = function () {
    if (G.world.height <= 400 || G.levelChanging || !G.mode_collision)
      return move.call(this);
    const world = G.world,
      p = this.mPlayer,
      cam = p._follow || {};
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    this.x = clamp(this.x, p.x_limit_lf, p.x_limit_rg);
    const targetX = clamp(
      this.x - (G.bossReturn ? 368 : 232),
      0,
      world.width - 600,
    );
    const targetY = clamp(this.y - 302, 0, world.height - 400);
    const snap =
      !p._follow ||
      Math.abs(cam.x - targetX) > 166 ||
      Math.abs(cam.y - targetY) > 236;
    cam.x = snap
      ? targetX
      : cam.x + (targetX - cam.x) * (1 - Math.exp(-9 / 60));
    if (snap) cam.y = targetY;
    else {
      const follow = this.onground ? 0.27 : this.dy > 0 ? 0.112 : 0.047;
      cam.y = clamp(
        cam.y + (targetY - cam.y) * follow,
        this.y - 338,
        this.y - 100,
      );
    }
    p._follow = cam;
    world._x = -Math.round(clamp(cam.x, 0, world.width - 600));
    world._y = -Math.round(clamp(cam.y, 0, world.height - 400));
    p._x = Math.round(this.x + world._x);
    p._y = Math.round(this.y + world._y);
  };
  const gameCreate = scene.create;
  scene.create = function () {
    game = this.game;
    events.clear();
    ClassicForms.clear();
    clock.now = 0;
    playing = true;
    home.hidden = true;
    view.hidden = false;
    $("#notice").hidden = true;
    messageUntil = 0;
    controls.enabled = true;
    setMode("game");
    fit();
    gameCreate.call(this);
    this._hud._btnHelp.inputEnabled = this._hud._btnSound.inputEnabled = false;
    for (const k of [
      "_bgHero",
      "_scoreText",
      "_btnHelp",
      "_btnSound",
      "_wayInd",
      "_enemyHp",
    ])
      this._hud[k].visible = false;
    for (const k of ["_bgHero", "_scoreText", "_wayInd", "_enemyHp"])
      this._hud[k].alpha = 0;
    // The supplied mobile selector also places its touch targets around the center.
    this._hud._blackDick.children[0].x = 250;
    updateHUD(this);
  };
  const gameShutdown = scene.shutdown;
  scene.shutdown = function () {
    events.clear();
    ClassicForms.clear();
    worldArt?.close();
    worldArt = null;
    playing = false;
    game.input.keyboard.onDownCallback = game.input.keyboard.onUpCallback =
      null;
    const armatures = dragonBones.PhaserFactory.clock;
    if (armatures) armatures.clear();
    if (gameShutdown) gameShutdown.call(this);
  };
  P.HUD.prototype.showStartLvl = function () {};
  P.HUD.prototype.showHint = function (number) {
    if (number === 5)
      notify(
        "Mines! Use Wildmutt to spot them or shoot them from a distance.",
        4400,
      );
    else pause();
  };
  P.clsFla.mediumFadeChangeLevel = function () {
    if (G.level === 4) show("halfway");
    else G.game.panelDestroyAndGotoNextLevel();
  };
  const originalCreate = G.createGame;
  G.createGame = function () {
    G.actionEndEscene = null;
    G.playerTemp = 0;
    G.infiniteTransformation = true;
    G.alertPanelWildmutt = false;
    G.pieceModulator = null;
    G.activePanelChange = false;
    G.invincible = false;
    G.panelWilmutt = false;
    G.playerEnergyLife = G.playerEnergyTrans = 100;
    // Rebuild the existing card objects in return levels, retaining collected flags.
    const state = restoring;
    restoring = null;
    const back = G.level === 3 || G.level === 6,
      boss = G.level === 2 || G.level === 5;
    if (state) {
      G.score = state.score;
      G.scoreExtraLife = state.extra;
      G.enemiesDie = state.foes;
      G.playerNumLife = Math.max(3, state.lives);
      if (state.cards?.length && (back || boss))
        G.mzCoins = state.cards.map((c) => [null, ...c]);
    }
    worldArt?.close();
    worldArt = null;
    originalCreate.call(this);
    if (state?.checkpoint && !boss) {
      G.posX = G.player.action.x = state.x;
      G.posY = G.player.action.y = state.y;
      if (G.bossReturn) G.bossReturn.mGpx.x = G.posX + 1800;
      if (!back && state.cards)
        state.cards.forEach((item, i) => {
          const card = G.mzCoins[i];
          if (!item[2] && card) {
            card[0]?.destroy(true);
            card[0] = null;
            card[3] = false;
          }
        });
    }
    G.player.action.moveWorld();
    P.BaseGame.instance._hud._blackDick.exists = false;
    worldArt = Landscape.create(game);
    BenAudio.stopEffects();
    PursuitFX.reset();
    apply();
    const banner = $("#banner");
    banner.hidden = false;
    $("#banner small").textContent =
      (G.level < 4 ? "STAGE 01" : "STAGE 02") +
      "   /   " +
      (boss ? "BOSS" : back ? "RETURN" : "EXPLORATION");
    $("#banner strong").textContent = boss
      ? "Defeat the mutant"
      : back
        ? "← Return to the Rust Bucket"
        : chapters[G.level] + "  →";
    startUntil = clock.now + 2000;
    messageUntil = 0;
    storeProgress(state?.checkpoint || false);
    if (!state?.checkpoint && G.level === 1 && !TouchPad.enabled)
      notify(
        "A/D   Move   •   W   Jump   •   J   Attack   •   U   Special   •   L   Dodge   •   Z   Omnitrix",
        5500,
      );
  };
  function finish(won) {
    playing = false;
    view.hidden = true;
    best();
    if (won) {
      Omnitrix.complete();
      save = null;
      write("save", null);
    } else if (save) {
      save.lives = 3;
      write("save", save);
    }
    game.add.image(0, 0, "ui", won ? "bgyouWin" : "bgyouLose");
    P.SoundMixer.play("snd_loop_menu", 0.3, true);
    show(won ? "won" : "lost");
  }
  P.GameOver.prototype.create = () => finish(false);
  P.Win.prototype.create = () => finish(true);
  const text = (el, s) => {
    if (el.textContent !== s) el.textContent = s;
  };
  const bars = Object.fromEntries(
    ["health", "charge", "progress", "bossHealth"].map((n) => [
      n,
      $("#" + n + " i"),
    ]),
  );
  const points = $("#score"),
    lives = $("#life b"),
    hero = $("#name"),
    route = $("#route"),
    boss = $("#boss"),
    arrow = $("#goal"),
    marker = $("#progress b");
  const pursuer = document.createElement("em");
  $("#progress").append(pursuer);
  function updateHUD(state) {
    const h = state._hud;
    text(points, String(G.score).padStart(7, 0));
    text(lives, String(Math.max(0, G.playerNumLife)));
    text(
      hero,
      h.penaltyStatus
        ? "RECHARGING"
        : ClassicForms.name || names[G.activePlayer],
    );
    text($("#vital"), String(Math.max(0, Math.ceil(G.playerEnergyLife))));
    $("#status").classList.toggle("critical", G.playerEnergyLife <= 30);
    $("#status").classList.toggle("master", Omnitrix.active);
    bars.health.style.transform = "scaleX(" + G.playerEnergyLife / 100 + ")";
    bars.charge.style.transform = "scaleX(" + ClassicForms.ready + ")";
    bars.charge.style.background = h.penaltyStatus ? "#ff735a" : "";
    const battle = [2, 5].includes(G.level),
      returning = [3, 6].includes(G.level);
    route.hidden = battle;
    boss.hidden = !battle;
    if (battle)
      bars.bossHealth.style.transform =
        "scaleX(" + (G.boss ? h._hpBoss.scale.x : 0) + ")";
    else {
      const position = Math.min(
        1,
        Math.max(0, (G.player?.action?.x || 0) / G.world.width),
      );
      bars.progress.style.transform =
        "scaleX(" + (returning ? 1 - position : position) + ")";
      bars.progress.style.transformOrigin = returning ? "right" : "left";
      marker.style.left = position * 100 + "%";
      text(
        $("#distance"),
        Math.floor((returning ? 1 - position : position) * 100) + "%",
      );
      text(arrow, returning ? "←" : "→");
      route.style.flexDirection = returning ? "row-reverse" : "row";
      pursuer.hidden = !G.bossReturn;
      if (G.bossReturn)
        pursuer.style.left =
          Math.min(
            100,
            Math.max(0, (G.bossReturn.mGpx.x / G.world.width) * 100),
          ) + "%";
    }
    $("#wheel").hidden = !G.activePanelChange;
    $("#banner").hidden =
      !!G.activePanelChange || clock.now >= startUntil || G.levelChanging;
    $("#notice").hidden =
      !!G.activePanelChange || clock.now >= messageUntil || G.levelChanging;
    $("#status").hidden = $("#points").hidden = !!G.activePanelChange;
    if (G.activePanelChange) route.hidden = boss.hidden = true;
  }
  const update = scene.update;
  scene.update = function () {
    if (
      playing &&
      !game.paused &&
      !G.pause &&
      ClassicForms.film(opts.hd && worldArt?.background, Remaster.finishers)
    )
      return;
    update.call(this);
    if (!playing || game.paused || !G.game || !G.player || !G.world) return;
    if (!Remaster.playable) Wrist.close();
    worldArt?.draw(opts.hd, opts.fx);
    updateHUD(this);
    ClassicForms.tick(opts.hd);
    PursuitFX.tick(G, opts.fx && !G.levelChanging && !G.activePanelChange);
    window.Tactics?.tick(
      G,
      opts.fx && !G.levelChanging && !G.activePanelChange,
    );
  };
  apply();
})();
