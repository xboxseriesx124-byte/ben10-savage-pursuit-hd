/* Savage Pursuit — mixagem do banco de áudio fornecido com o jogo. */
(() => {
  "use strict";
  const mix = TProject.SoundMixer;
  const levels = { music: 85, effects: 95, muted: false };
  const silent = Object.freeze({ isPlaying: false, stop() {} });
  const effects = new Set();
  let ctx, marker, buffer, musicBus, fxBus, master, background;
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

  function voice(key, volume, music, loop) {
    const m = marker && marker[key];
    if (!buffer || !m || ctx.state === "closed") return silent;
    if (!music) {
      let copies = 0,
        oldest;
      for (const other of effects) {
        if (other.key !== key || other.loop !== loop) continue;
        // Duplicate contacts in a single simulation step should not stack.
        if (loop || ctx.currentTime - other.started < 0.026) return other;
        if (!oldest) oldest = other;
        copies++;
      }
      if (copies >= 3) oldest.stop();
      if (effects.size >= 20) {
        const oldestOneShot = Array.from(effects).find((v) => !v.loop);
        if (oldestOneShot) oldestOneShot.stop();
        else return silent;
      }
    }
    const src = ctx.createBufferSource(),
      trim = ctx.createGain();
    src.buffer = buffer;
    src.connect(trim);
    trim.connect(music ? musicBus : fxBus);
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
    const amount = Math.max(0, Math.min(1, volume)) * 1.4;
    trim.gain.value = music ? 0 : amount;
    if (music) ramp(trim.gain, amount, 0.055);
    if (loop) {
      // Schedule exact sample boundaries in Web Audio, outside the game tick.
      src.loop = true;
      src.loopStart = m.start;
      src.loopEnd = m.end;
      src.start(0, m.start);
    } else src.start(0, m.start, m.end - m.start);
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
    master = ctx.createGain();
    const guard = ctx.createDynamicsCompressor();
    guard.threshold.value = -2;
    guard.knee.value = 2;
    guard.ratio.value = 16;
    guard.attack.value = 0.002;
    guard.release.value = 0.14;
    musicBus.connect(guard);
    fxBus.connect(guard);
    guard.connect(master);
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
    unlock,
  });
})();
