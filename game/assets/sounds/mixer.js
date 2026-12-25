/* Savage Pursuit — mixing the supplied sound bank. */
(() => {
  "use strict";
  const mix = TProject.SoundMixer;
  const levels = { music: 85, effects: 95, muted: false };
  const silent = Object.freeze({ isPlaying: false, stop() {} });
  const effects = new Set();
  let ctx, marker, buffer, musicBus, fxBus, watchBus, master, background;
  const watchClips = new Map();
  // Per-clip trims, based on the loudest 5% of 19 ms windows in the atlas.
  // Leave ambient sounds quiet and give enemy attacks room beside player shots.
  const trims = new Map(
    Object.entries({
      snd_loop_menu: 0.73,
      snd_loopGame: 0.9,
      "alien-projectile": 0.88,
      "enemy-projectile": 1.38,
      "ben-punch": 1.28,
      "enemy-bite": 1.7,
      "frog-whip": 1.16,
      "ball-mode": 0.72,
      hamster2: 0.92,
      "hamster-acid": 1.2,
      "animo-die": 1.13,
      "bat-defeated": 1.26,
      "ben-dies": 0.87,
      "land-warn": 1.08,
      stampede2: 0.9,
      "Trex-die": 0.86,
      mine: 0.81,
      transformation: 0.83,
      crater: 0.89,
    }),
  );
  let ducked = false,
    requestedTrack = null;

  function ramp(parameter, value, seconds) {
    const t = ctx.currentTime;
    // Preserve the current value when a slider is moved mid-transition.
    if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(t);
    else {
      const current = parameter.value;
      parameter.cancelScheduledValues(t);
      parameter.setValueAtTime(current, t);
    }
    parameter.linearRampToValueAtTime(value, t + seconds);
  }

  function update(immediate = false) {
    if (!master) return;
    const apply = (node, value, seconds) => {
      if (immediate) node.gain.value = value;
      else ramp(node.gain, value, seconds);
    };
    apply(master, levels.muted || document.hidden ? 0 : 1, 0.016);
    apply(musicBus, (levels.music / 100) * (ducked ? 0.24 : 1), 0.13);
    apply(fxBus, ducked ? 0 : levels.effects / 100, 0.025);
    // The transformation wheel can be open while gameplay is paused.
    apply(watchBus, levels.effects / 100, 0.015);
  }

  function set(options = {}) {
    for (const key of ["music", "effects"]) {
      if (options[key] != null && Number.isFinite(+options[key])) {
        levels[key] = Math.max(0, Math.min(100, +options[key]));
      }
    }
    if ("muted" in options) levels.muted = !!options.muted;
    update();
  }
  function duck(paused) {
    if (ducked === !!paused) return;
    ducked = !!paused;
    update();
  }
  function stopEffects() {
    for (const sound of effects) sound.stop();
  }
  function unlock() {
    if (ctx && ctx.state !== "running" && ctx.state !== "closed") {
      ctx.resume().catch(() => {});
    }
  }
  for (const ev of ["pointerdown", "keydown", "touchend"]) {
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    update();
    if (!document.hidden) unlock();
  });

  // Four short mechanical/indicator effects. Render once per AudioContext,
  // then play each as a single mono source, including on Android WebView.
  function watch(cue) {
    if (
      !ctx ||
      ctx.state === "closed" ||
      !["spin", "slam", "red", "ready"].includes(cue)
    )
      return silent;
    let clip = watchClips.get(cue);
    if (!clip) {
      const length = { spin: 0.105, slam: 0.23, red: 0.31, ready: 0.25 }[cue];
      const rate = ctx.sampleRate;
      clip = ctx.createBuffer(1, Math.ceil(rate * length), rate);
      const out = clip.getChannelData(0);
      let noise = 0,
        seed = 27183;
      const tau = 2 * Math.PI;
      for (let i = 0; i < out.length; i++) {
        const t = i / rate;
        if (cue === "spin" || cue === "slam") {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          noise = noise * 0.62 + (seed / 2147483648 - 1) * 0.38;
        }
        let wave,
          u = t;
        if (cue === "spin") {
          // Two spring-loaded catches.
          u = t < 0.039 ? t : t - 0.039;
          wave =
            (noise + 0.44 * Math.sin(tau * u * (t < 0.039 ? 1590 : 2160))) *
            Math.exp(-93 * u);
        } else if (cue === "slam") {
          wave =
            noise * 1.1 * Math.exp(-61 * t) +
            0.58 *
              Math.sin(tau * (88 * t + 4 * (1 - Math.exp(-48 * t)))) *
              Math.exp(-20 * t);
        } else if (cue === "red") {
          u = t < 0.158 ? t : t - 0.158;
          wave =
            Math.tanh(2.4 * Math.sin(tau * u * (432 - 824 * u))) *
            0.26 *
            Math.exp(-18 * u);
        } else {
          wave =
            (0.31 * Math.sin(tau * t * (766 + 2360 * t)) +
              0.11 * Math.sin(tau * t * (1510 + 4210 * t))) *
            Math.exp(-13 * t);
        }
        const edge = cue === "spin" ? 0.039 : cue === "red" ? 0.158 : 0;
        const end = t < edge ? edge : length;
        out[i] = wave * Math.min(1, u * 800, (end - t) * 230);
      }
      watchClips.set(cue, clip);
    }
    return voice("watch-" + cue, 0.32, false, false, clip);
  }

  function voice(key, volume, music, loop, clip) {
    const data = clip || buffer;
    const m = clip ? { start: 0, end: clip.duration } : marker && marker[key];
    if (!data || !m || ctx.state === "closed") return silent;
    let overlap = 1;
    if (!music) {
      let copies = 0,
        oldest;
      for (const other of effects) {
        if (other.key !== key || other.loop !== loop) continue;
        // Duplicate contacts in a single simulation step should not stack.
        const age = ctx.currentTime - other.started;
        if (loop || age < (clip ? 0.036 : 0.05)) return other;
        // Avoid piling up sharp transients. Old tails barely affect the next hit.
        if (age < 0.22) overlap *= 0.78;
        if (!oldest) oldest = other;
        copies++;
      }
      if (copies >= (clip ? 1 : 3)) oldest.stop();
      if (effects.size >= 20) {
        const oldestOneShot = Array.from(effects).find((v) => !v.loop);
        if (oldestOneShot) oldestOneShot.stop();
        else return silent;
      }
    }
    const src = ctx.createBufferSource(),
      trim = ctx.createGain();
    src.buffer = data;
    src.connect(trim);
    trim.connect(music ? musicBus : clip ? watchBus : fxBus);
    const sound = {
      key,
      loop,
      started: ctx.currentTime,
      isPlaying: true,
      stop() {
        if (!sound.isPlaying) return;
        sound.isPlaying = false;
        effects.delete(sound);
        const release = music ? 0.075 : 0.01;
        ramp(trim.gain, 0, release);
        src.stop(ctx.currentTime + release + 0.005);
      },
    };
    src.onended = () => {
      sound.isPlaying = false;
      effects.delete(sound);
      src.disconnect();
      trim.disconnect();
    };
    const name = key.replace(/^Tenacious-snd-|-2007-.+$/g, "");
    const amount =
      Math.max(0, Math.min(1, volume)) * 1.4 * (trims.get(name) ?? 1) * overlap;
    trim.gain.value = loop ? 0 : amount;
    if (loop) {
      ramp(trim.gain, amount, music ? 0.055 : 0.008);
      // Schedule exact sample boundaries in Web Audio, outside the game tick.
      src.loop = true;
      src.loopStart = m.start;
      src.loopEnd = m.end;
      src.start(0, m.start);
    } else {
      // Atlas effects all have at least 6 ms of leading silence.
      const start = m.start + (clip ? 0 : 0.005);
      src.start(0, start, m.end - start);
    }
    if (!music) effects.add(sound);
    return sound;
  }

  function chooseTrack() {
    if (!requestedTrack || !buffer) return silent;
    const { key, volume } = requestedTrack;
    if (background?.isPlaying && background.key === key) return background;
    background?.stop();
    background = voice(key, volume, true, true);
    return background;
  }

  function init(game) {
    const manager = game.sound;
    // Muting is applied at the output bus. The game still needs live handles
    // to stop looped attacks during mute, particularly in the boss scenes.
    mix._playMusic = true;
    if (!manager?.usingWebAudio || !manager.context) return;
    if (ctx === manager.context && master) return;
    ctx = manager.context;
    marker = game.cache.getJSON("sfx-audioatlas")?.spritemap;
    musicBus = ctx.createGain();
    fxBus = ctx.createGain();
    watchBus = ctx.createGain();
    watchClips.clear();
    master = ctx.createGain();
    // One shared EQ, keeping rumble out of the detector and emphasizing
    // attack and voice articulation on small speakers.
    const cut = ctx.createBiquadFilter(),
      clarity = ctx.createBiquadFilter();
    cut.type = "highpass";
    cut.frequency.value = 42;
    cut.Q.value = -3;
    clarity.type = "peaking";
    clarity.frequency.value = 2350;
    clarity.Q.value = 0.85;
    clarity.gain.value = 1.3;
    const guard = ctx.createDynamicsCompressor();
    guard.threshold.value = -5;
    guard.knee.value = 2;
    guard.ratio.value = 16;
    guard.attack.value = 0.001;
    guard.release.value = 0.14;
    musicBus.connect(guard);
    fxBus.connect(cut);
    cut.connect(clarity);
    clarity.connect(guard);
    watchBus.connect(guard);
    // Soft ceiling for coincident hits that outrun the compressor's attack.
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = i / 1024 - 1,
        a = Math.abs(x);
      return a <= 0.76
        ? x
        : Math.sign(x) * (0.76 + 0.18 * Math.tanh((a - 0.76) / 0.18));
    });
    guard.connect(ceiling);
    ceiling.connect(master);
    master.connect(ctx.destination);
    update(true);
    const ready = (key) => {
      if (key !== "sfx" || !game.cache.isSoundDecoded(key)) return;
      manager.onSoundDecode.remove(ready);
      buffer = game.cache.getSoundData(key);
      chooseTrack();
    };
    const item = game.cache.getSound("sfx");
    if (item?.decoded) ready("sfx");
    else if (item) {
      manager.onSoundDecode.add(ready);
      if (!item.isDecoding) manager.decode("sfx");
    }
  }

  function play(key, volume = 0.3, music = false, loop = false) {
    if (!music) return voice(key, volume, false, !!loop);
    stopEffects();
    requestedTrack = { key, volume };
    return chooseTrack();
  }

  Object.assign(mix, {
    init,
    play,
    bgStop() {
      requestedTrack = null;
      background?.stop();
    },
    on() {
      set({ muted: false });
    },
    off() {
      set({ muted: true });
    },
  });
  window.BenAudio = Object.freeze({
    set,
    get: () => ({ ...levels }),
    duck,
    stopEffects,
    watch,
    unlock,
  });
})();
