// Profile is independent of chapter checkpoints and of starting a new game.
window.Omnitrix = (() => {
  const key = "pursuit.omnitrix.v1";
  const costumes = [
    ["Classic", "#c7ff34"],
    ["Pilot", "#ff7147"],
    ["Polar", "#63ecff"],
    ["Shadow", "#d899ff"],
    ["Patrol", "#67ff9a"],
    ["Solar", "#ffc33b"],
  ];
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const profile = read(key) || {};
  let skin =
    Number.isInteger(profile.skin) && costumes[profile.skin] ? profile.skin : 0;
  let unlocked = profile.unlocked === true,
    active = unlocked && profile.active === true,
    dna = 0;
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ skin, unlocked, active }));
    } catch {}
  }
  function complete() {
    if (unlocked) return false;
    unlocked = true;
    save();
    return true;
  }
  function record(progress) {
    if (!Array.isArray(progress)) return false;
    dna = progress
      .slice(0, 6)
      .reduce(
        (n, s) =>
          n + (Number.isInteger(s?.dna) ? Math.max(0, Math.min(3, s.dna)) : 0),
        0,
      );
    return dna >= 9 && complete();
  }
  record(read("pursuit.mutante.v2"));
  function toggle() {
    if (!unlocked) return;
    active = !active;
    save();
  }
  function equip(i) {
    if (Number.isInteger(i) && costumes[i]) {
      skin = i;
      save();
    }
  }
  function closet() {
    return (
      '<div id="looks">' +
      costumes
        .map(
          ([name, color], i) =>
            '<button data-go="look' +
            i +
            '" style="--accent:' +
            color +
            '" aria-pressed="' +
            (skin === i) +
            '"><canvas width="240" height="314"></canvas><span>' +
            name +
            "</span></button>",
        )
        .join("") +
      '</div><div id="masterInfo"><div><strong>Master Control</strong><div>' +
      (unlocked
        ? "Quick swap, double jump, and a 50% shorter dodge cooldown."
        : "Finish the campaign or collect 9 DNA samples across completed missions.") +
      '</div></div><button data-go="master" ' +
      (!unlocked ? "disabled" : 'aria-pressed="' + active + '"') +
      ">" +
      (unlocked ? (active ? "Active ✓" : "Enable") : dna + " / 9 DNA") +
      "</button></div>"
    );
  }
  function portraits() {
    document.querySelectorAll("#looks canvas").forEach((el, i) => {
      const c = el.getContext("2d");
      const start = performance.now();
      let last = -Infinity;
      function render(now) {
        if (!el.isConnected) return;
        if (now - last >= 32) {
          const sec = (now - start) / 1000;
          c.clearRect(0, 0, 240, 314);
          c.save();
          c.translate(116, 286);
          c.scale(3.95, 3.95);
          const pose = sec % 5;
          window.paintBen(
            c,
            sec + 0.3,
            i === skin && pose > 2.6 && pose < 3.7 ? "change" : "idle",
            (pose - 2.6) / 1.1,
            i,
          );
          c.restore();
          last = now;
        }
        if (i === skin) requestAnimationFrame(render);
      }
      render(start);
    });
  }
  return {
    record,
    complete,
    closet,
    portraits,
    toggle,
    equip,
    get skin() {
      return skin;
    },
    get active() {
      return active;
    },
    get unlocked() {
      return unlocked;
    },
    get dna() {
      return dna;
    },
  };
})();
