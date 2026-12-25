(style) => {
  const q = QA,
    dt = 1 / 60,
    results = [];
  for (let i = 0; i < 6; i++) {
    q.start(i);
    q.keyDown(style);
    const log = [],
      bossPhases = [],
      actions = [];
    const steps = [
      [
        543, 731, 890, 1160, 1330, 1490, 1790, 1934, 2170, 2385, 2605, 2962,
        3260, 3470,
      ],
      [
        399, 596, 765, 1215, 1707, 1949, 2090, 2300, 2574, 2955, 3210, 3415,
        3636, 4055,
      ],
      [
        320, 528, 976, 1337, 1629, 1903, 2424, 2847, 3299, 3500, 3725, 3920,
        4445, 4782,
      ],
      [477, 665, 855, 1341, 1810, 2450, 2920, 3303, 3515, 3700, 4197, 4692],
      [437, 850, 1384, 1797, 2184, 2332, 2672, 3263, 3636, 4070, 4518, 5078],
      [
        505, 875, 1016, 1316, 1712, 2280, 2748, 3130, 3774, 4230, 4372, 4648,
        5036, 5508,
      ],
    ][i];
    const round = (x) => Math.round(x);
    for (let tick = 0; tick < 7200 && q.state.mode === "play"; tick++) {
      const { me: m, lv: l, boss: b, battle, arena, t } = q.state;
      const hp = m.hp,
        dna = q.state.loot.filter((z) => z.i < 3 && z.got).length;
      let jump = false,
        attack = true,
        go = 1;
      if (!battle) {
        if (m.ground) {
          while (steps.length && steps[0] < m.x - 110) steps.shift();
          if (steps.length && m.x >= steps[0]) {
            jump = true;
            steps.shift();
          }
        }
      } else {
        if (!bossPhases.includes(b.phase)) bossPhases.push(b.phase);
        if (b.act && !actions.includes(b.act)) actions.push(b.act);
        const dx = b.x - m.x,
          dist = Math.abs(dx),
          d = Math.sign(dx);
        go = dist > 360 ? d : 0;
        if (m.face !== d && dist > 20) {
          go = d;
          attack = false;
        }
        if (
          m.ground &&
          ((dist < 155 && m.face === d) ||
            (b.act === "shockwave" && b.rem < 0.21))
        )
          jump = true;
      }
      const keys = [
        go > 0 ? "ArrowRight" : go < 0 ? "ArrowLeft" : null,
        jump ? "ArrowUp" : null,
        attack ? "KeyJ" : null,
      ].filter(Boolean);
      for (let k of q.held) if (!keys.includes(k)) q.held.delete(k);
      for (const k of keys) if (!q.held.has(k)) q.keyDown(k);
      q.update(dt);
      q.taps.clear();
      if (tick % 210 === 0) q.world();
      if (
        jump ||
        m.hp != hp ||
        dna !== q.state.loot.filter((z) => z.i < 3 && z.got).length
      )
        log.push([
          round(t),
          round(m.x),
          round(m.y),
          m.hp,
          jump ? "jump" : m.hp !== hp ? "hit" : "dna",
        ]);
    }
    const {
      me: m,
      lv: l,
      boss: b,
      battle,
      arena,
      t,
      score,
      respawn,
      mode,
      progress,
    } = q.state;
    results.push({
      map: l.name,
      boss: l.title,
      mode,
      score,
      dna: progress[i]?.dna,
      hp: m.hp,
      bossHP: b?.hp,
      t: round(t),
      x: round(m.x),
      respawn: respawn.x,
      bossPhases,
      actions,
      log,
    });
  }
  return results;
};
