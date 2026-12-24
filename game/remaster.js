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
    HDCharacters.enabled = !!opts.hd;
    document.body.classList.toggle("calm", !opts.fx);
    $("#footer [data-go=mute] use").setAttribute(
      "href",
      opts.muted ? "#silent" : "#speaker",
    );
    fit();
    if (worldArt?.image?.game) {
      worldArt.original.forEach((img) => (img.visible = !opts.hd));
      worldArt.image.visible = worldArt.haze.visible = opts.hd;
    }
    if (playing)
      game.canvas.style.filter = opts.hd ? "saturate(1.13) contrast(1.04)" : "";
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
  // Build the arena decks from the original floor rectangles. The glow and
  // rims may extend below them, but each top edge is also the landing plane.
  function arena(group, classic, rects) {
    const forest = G.level === 2;
    const image = game.make.image(0, 0, forest ? "bosque" : "gruta");
    image.width = 600;
    image.height = 400;
    group.addChild(image);
    const art = game.make.graphics(0, 0);
    group.addChild(art);
    function poly(color, ...points) {
      art.beginFill(color);
      art.drawPolygon(...points);
      art.endFill();
    }
    function rect(color, x, y, w, h) {
      art.beginFill(color);
      art.drawRect(x, y, w, h);
      art.endFill();
    }
    function disc(color, x, y, r) {
      art.beginFill(color);
      art.drawCircle(x, y, r * 2);
      art.endFill();
    }
    for (const [x, y, w] of rects) {
      const r = x + w;
      poly(
        0x071a18,
        x - 1,
        y - 2,
        r + 1,
        y - 2,
        r + 4,
        y + 6,
        r - 4,
        y + 17,
        x + 4,
        y + 17,
        x - 4,
        y + 6,
      );
      if (forest) {
        poly(
          0x603415,
          x,
          y,
          r,
          y,
          r + 2,
          y + 6,
          r - 6,
          y + 15,
          x + 6,
          y + 15,
          x - 2,
          y + 6,
        );
        const n = 6,
          step = (w - 4) / n;
        for (let i = 0; i < n; i++) {
          const u = x + 2 + step * (i + 0.5),
            v = y + 10;
          poly(
            0x946520,
            u - step * 0.41,
            y,
            u + step * 0.41,
            y,
            u + step * 0.5,
            y + 8,
            u - step * 0.5,
            y + 8,
          );
          disc(0x241c11, u, v, step * 0.485);
          disc(0xd89340, u, v, step * 0.375);
          disc(0x7e441a, u, v, step * 0.244);
          disc(0xffcc69, u, v, step * 0.17);
        }
        poly(
          0x38741e,
          x,
          y,
          r,
          y,
          r + 1,
          y + 5,
          r - 9,
          y + 4,
          r - 10,
          y + 11,
          r - 12,
          y + 5,
          x + 22,
          y + 5,
          x + 19,
          y + 9,
          x + 16,
          y + 5,
          x + 9,
          y + 5,
          x + 7,
          y + 13,
          x + 5,
          y + 5,
          x - 1,
          y + 5,
        );
        rect(0xbadf38, x, y, w, 2.5);
        rect(0xfff292, x + 3, y, w * 0.36, 1);
      } else {
        poly(
          0x25444a,
          x,
          y,
          r,
          y,
          r + 2,
          y + 6,
          r - 5,
          y + 15,
          x + 5,
          y + 15,
          x - 2,
          y + 6,
        );
        poly(
          0x476769,
          x,
          y + 1,
          r,
          y + 1,
          r + 1,
          y + 5,
          r - 3,
          y + 9,
          x + 6,
          y + 9,
          x - 2,
          y + 5,
        );
        rect(0x98e5cd, x, y, w, 2);
        rect(0x092128, x + 6, y + 6, w - 12, 5);
        rect(0x3affdd, x + 8, y + 7, w - 16, 1.7);
        for (const u of [x + 10, x + w / 2, r - 10]) {
          poly(0x142c32, u - 8, y + 8, u, y + 1, u + 8, y + 8, u, y + 15);
          poly(0x2ed1c2, u - 4, y + 8, u, y + 4, u + 4, y + 8, u, y + 12);
          disc(0xcefff9, u, y + 7.5, 1.3);
        }
      }
    }
    classic.visible = !opts.hd;
    image.visible = art.visible = opts.hd;
    worldArt = { original: [classic], image, haze: art };
  }
  window.Remaster = { clock, resolution, checkpoint, renderer, arena };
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
    if (!a?.onground || a.shooting || !G.playerActiveChange) {
      notify("Pouse e aguarde a recarga do Omnitrix.", 1700);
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
          '<div class="grid"><div><kbd>A</kbd><kbd>D</kbd> ou ← → &nbsp; Mover</div><div><kbd>W</kbd> ou ↑ &nbsp; Pular</div><div><kbd>Espaço</kbd> ou J &nbsp; Atacar</div><div><kbd>Esc</kbd> Pausar</div></div>' +
          "<p>No chão, aperte <b>Tab</b> para ver os 12 aliens. Segure <b>Z</b> e escolha uma direção para a troca rápida. Aperte <b>0</b> para voltar ao Ben.</p>" +
          '<div class="grid"><div><kbd>1</kbd> ↑ Chama</div><div><kbd>2</kbd> → Bala de Canhão</div><div><kbd>3</kbd> ↓ Besta</div><div><kbd>4</kbd> ← Cipó Selvagem</div></div>' +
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
      if (panel === "game" && key === "Tab") {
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
  // Keep the original tile coordinates and collision tests. Follow a jump
  // vertically with a short lag, clamped to keep the landing area in view.
  const move = P.TactionPlayer.prototype.moveWorld;
  P.TactionPlayer.prototype.moveWorld = function () {
    const y0 = G.world._y;
    move.call(this);
    if (G.world.height <= 400 || G.levelChanging || !G.mode_collision) return;
    const target = G.world._y,
      delta = target - y0;
    if (Math.abs(delta) > 175 || !this.mPlayer._hasCamera) {
      this.mPlayer._hasCamera = true;
      return;
    }
    const maxLag = delta > 0 ? 88 : 49;
    const offset = Math.min(
      maxLag,
      Math.abs(delta) * (this.onground ? 0.72 : 0.87),
    );
    G.world._y = target - Math.sign(delta) * Math.floor(offset);
    this.mPlayer._y = Math.floor(this.y + G.world._y);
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
        "Minas! Use o Besta (3) e segure o ataque para localizá-las.",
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
    if (G.world_move) {
      const root = G.world_move.mGpx,
        original = root.children.slice();
      const key = G.level < 4 ? "vale" : "ruinas";
      const image = game.make.image(0, 0, key);
      image.width = 1200;
      image.height = 800;
      root.addChild(image);
      const haze = game.make.graphics(0, 0);
      haze.beginFill(G.level < 4 ? 0xe9f6cb : 0xffd9ae, 0.17);
      haze.drawRect(0, 0, 1200, 800);
      haze.endFill();
      root.addChild(haze);
      worldArt = { image, haze, original };
    }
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
        "A / D  Mover　  •　  W  Pular　  •　  Espaço  Atacar　  •　  Tab  Omnitrix",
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
    bars.charge.style.transform =
      "scaleX(" + Math.max(0, h._mana.scale.x) + ")";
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
    if (worldArt && opts.hd && G.world_move?.mGpx && G.world.height > 400) {
      const pos = Math.max(
        0,
        Math.min(1, -G.world._y / (G.world.height - 400)),
      );
      G.world_move.mGpx.y = -(pos * 68 + 332 * Math.pow(pos, 5));
    }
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
