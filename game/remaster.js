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
    hd: true,
    fx: true,
    ...read("options", {}),
  };
  const chapters = [
    "",
    "Vale selvagem",
    "Confronto no vale",
    "Fuga pelo vale",
    "Ruínas inundadas",
    "Confronto nas ruínas",
    "Fuga pelas ruínas",
  ];
  const names = [
    "",
    "BEN",
    "BESTA",
    "BALA DE CANHÃO",
    "CHAMA",
    "CIPÓ SELVAGEM",
  ];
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
      ? game?.renderType !== Phaser.CANVAS &&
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
    if (!ok) notify("Não foi possível salvar neste dispositivo.");
    else if (isCheckpoint) notify("Progresso salvo", 1450);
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
  window.Remaster = { clock, resolution, checkpoint, renderer };
  window.addEventListener("resize", fit);
  function setMode(which) {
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
    $("#main .action span").textContent = save ? "Continuar" : "Jogar";
    $("#main [data-go=new]").hidden = !save;
    $("#main .action").title = save ? chapters[save.level] : "Iniciar campanha";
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
      notify("Omnitrix indisponível durante a transição.", 1300);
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
        controls.chooseSlot(i);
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
    else if (["help", "options", "restart"].includes(panel))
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
  const toggle = (label, key, value) =>
    "<label>" + label + btn(value, key) + "</label>";
  function show(id) {
    setMode(id);
    let sub = "SAVAGE PURSUIT",
      title = "",
      text = "";
    switch (id) {
      case "pause":
        sub = "FASE 0" + (G.level <= 3 ? 1 : 2) + "  /  " + chapters[G.level];
        title = "Jogo pausado";
        text =
          btn("Continuar", "back", "play", true) +
          btn("Como jogar", "help", "pad") +
          btn("Opções", "options", "cog") +
          btn("Voltar ao último ponto salvo", "restart", "back") +
          btn("Menu principal", "home", "exit");
        break;
      case "help":
        title = "Como jogar";
        sub = "BEN 10  /  MANUAL";
        text =
          "<p>Recupere as peças do Transmodulador antes do Dr. Animal. Derrote o chefe e volte para a Lata Velha. Colete cartas para ganhar pontos e vidas.</p>" +
          '<div class="grid"><div><kbd>A</kbd><kbd>D</kbd> ou ← → &nbsp; Mover</div><div><kbd>W</kbd>, K ou ↑ &nbsp; Pular</div><div><kbd>Espaço</kbd> ou J &nbsp; Atacar</div><div><kbd>Esc</kbd> Pausar</div></div>' +
          "<p>Use <b>Z</b> ou <b>Tab</b> para escolher um alien, inclusive no ar. <b>0</b> volta ao Ben. Segure <b>J</b> para repetir o ataque. A mira verde indica o alvo automático. Pule sobre inimigos comuns para quicar.</p>" +
          '<div class="grid"><div><kbd>1</kbd> Chama</div><div><kbd>2</kbd> Bala de Canhão</div><div><kbd>3</kbd> Besta</div><div><kbd>4</kbd> Cipó Selvagem</div></div>' +
          "<p><b>5</b> Diamante · <b>6</b> XLR8 · <b>7</b> Quatro Braços · <b>8</b> Massa Cinzenta · <b>9</b> Insectoide · <b>Q</b> Aquático · <b>E</b> Ultra T · <b>R</b> Fantasmático. Na Operação Mutante, abra o seletor com <b>Z</b>.</p>" +
          '<p><b>Controle</b> &nbsp; Analógico ou direcional para mover, A para pular, X para atacar, Y abre os 12 aliens. Start pausa o jogo.</p><div class="row">' +
          btn("Prólogo original", "comic") +
          btn("Voltar", "back", "back") +
          "</div>";
        break;
      case "comic":
        title = "A missão";
        sub = "PRÓLOGO ORIGINAL";
        text = '<div id="comic"></div>' + btn("Voltar", "back", "back");
        break;
      case "options":
        title = "Opções";
        sub = "ÁUDIO  /  VÍDEO";
        text =
          volume("Música", "music") +
          volume("Efeitos", "effects") +
          toggle("Som geral", "mute", opts.muted ? "Desligado" : "Ligado") +
          toggle("Gráficos", "hd", opts.hd ? "Remasterizados" : "Clássicos") +
          toggle("Efeitos visuais", "fx", opts.fx ? "Ligados" : "Desligados") +
          btn("Alternar tela cheia &nbsp; [F11]", "full", "expand") +
          btn("Voltar", "back", "back");
        break;
      case "lost":
      case "won":
        sub =
          id === "won" ? "TRANSMODULADOR RECUPERADO" : "BEN 10  /  SEM VIDAS";
        title = id === "won" ? "Missão cumprida!" : "Fim de jogo";
        text =
          "<p>Pontos &nbsp; <b>" +
          G.score +
          "</b> &nbsp; &nbsp; Recorde &nbsp; <b>" +
          record +
          "</b></p>" +
          btn(
            id === "won" ? "Jogar de novo" : "Tentar de novo",
            id === "won" ? "fresh" : "retry",
            "play",
            true,
          ) +
          btn("Menu principal", "home", "exit");
        break;
      case "halfway":
        title = "Fase 01 concluída";
        sub = "A CAMINHO DAS RUÍNAS";
        text =
          "<p>Pontos &nbsp; <b>" +
          G.score +
          "</b> &nbsp; &nbsp; Cartas &nbsp; <b>" +
          G.game.coinsTaken() +
          " / 10</b></p>" +
          btn("Próxima fase", "advance", "play", true);
        break;
      case "reset":
      case "exit":
      case "restart":
        const exiting = id === "exit",
          restarting = id === "restart";
        title = exiting
          ? "Sair do jogo?"
          : restarting
            ? "Recarregar?"
            : "Novo jogo?";
        text =
          "<p>" +
          (exiting
            ? "O progresso fica salvo até o último ponto de controle."
            : restarting
              ? "Você voltará ao último ponto salvo em " +
                chapters[save?.level || 1] +
                "."
              : "Isso substituirá a campanha salva em " +
                chapters[save?.level || 1] +
                ".") +
          "</p>" +
          '<div class="row">' +
          btn("Cancelar", "back") +
          btn(
            exiting ? "Sair" : restarting ? "Recarregar" : "Começar",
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
    if (id === "comic") {
      const rect = game.cache.getFrameByName("ui", "prologue"),
        page = document.createElement("canvas");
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
    switch (key) {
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
      case "mute":
      case "hd":
      case "fx":
        const opt = key === "mute" ? "muted" : key;
        opts[opt] = !opts[opt];
        apply();
        if (panel === "options") {
          const selected = $("#content [data-go=" + key + "]");
          selected.textContent =
            key === "mute"
              ? opts.muted
                ? "Desligado"
                : "Ligado"
              : key === "hd"
                ? opts.hd
                  ? "Remasterizados"
                  : "Clássicos"
                : opts.fx
                  ? "Ligados"
                  : "Desligados";
        } else if (panel === "game")
          notify(opts.muted ? "Som desligado" : "Som ligado", 1000);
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
  $("#watch").onclick = openRoster;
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
        "Minas! Use o Besta (3) para revelá-las ou destrua-as à distância.",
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
      (G.level < 4 ? "FASE 01" : "FASE 02") +
      "   /   " +
      (boss ? "CHEFE" : back ? "RETORNO" : "EXPLORAÇÃO");
    $("#banner strong").textContent = boss
      ? "Derrote o mutante"
      : back
        ? "← Volte para a Lata Velha"
        : chapters[G.level] + "  →";
    startUntil = clock.now + 2000;
    messageUntil = 0;
    storeProgress(state?.checkpoint || false);
    if (!state?.checkpoint && G.level === 1)
      notify(
        "A / D   Mover   •   W   Pular   •   J   Atacar   •   Z   Omnitrix",
        5500,
      );
  };
  function finish(won) {
    playing = false;
    view.hidden = true;
    best();
    if (won) {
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
      h.penaltyStatus ? "RECARGA" : ClassicForms.name || names[G.activePlayer],
    );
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
    update.call(this);
    if (!playing || game.paused || !G.game || !G.player || !G.world) return;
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
