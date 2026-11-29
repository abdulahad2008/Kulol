import test from "node:test";
import assert from "node:assert/strict";
import { Throwing, BANDS, SECTORS, TAU, tuning, type Hand } from "./throwing";
import { models, score } from "./core";
export function pass(
  s: Throwing,
  seconds: number,
  mode: Hand["mode"],
  y: number,
  offset = 0,
  vy = 0,
) {
  const start = s.time,
    id = Math.round(start * 1000) + 1;
  s.enqueue({ time: start, hand: { id, mode, y, offset, azimuth: 0 } });
  s.enqueue({
    time: start + seconds,
    hand: { id, mode, y: y + vy * seconds, offset, azimuth: 0 },
  });
  s.enqueue({ time: start + seconds + 1e-6, hand: null });
  s.advanceTo(start + seconds + 1 / 120);
}
export function opened(index = 0) {
  const s = new Throwing(models[index]);
  pass(s, 10, "center", 0.3);
  assert.equal(s.stage, "open");
  pass(s, 10, "open", 0.5, 0.2);
  assert.equal(s.stage, "shape");
  return s;
}
test("centering uses actual runout and stationary wheel cannot center a complete circumference", () => {
  const s = new Throwing(models[0]);
  s.speed = 0;
  s.speedMode = 0;
  const r = s.runout();
  pass(s, 10, "center", 0.3);
  assert.equal(s.stage, "center");
  assert.ok(s.runout() > 0.018);
  const spinning = new Throwing(models[0]);
  pass(spinning, 10, "center", 0.3);
  assert.equal(spinning.stage, "open");
  assert.ok(spinning.runout() < r * 0.25);
});
test("stationary contact makes a local edit; one full revolution works all sectors", () => {
  const stopped = opened(),
    spinning = opened();
  for (const s of [stopped, spinning]) {
    s.speed = 0;
    s.speedMode = 0;
  }
  spinning.speed = TAU; // use 4.2 rad/s actual working setting, 1.50 seconds
  spinning.speed = 4.2;
  spinning.speedMode = 2;
  const before = stopped.cells.map((c) => c[8].r),
    beforeSpin = spinning.cells.map((c) => c[8].r);
  pass(stopped, TAU / 4.2, "pull", 0.35, 0.15);
  pass(spinning, TAU / 4.2, "pull", 0.35, 0.15);
  const changed = stopped.cells.filter(
    (c, j) => Math.abs(c[8].r - before[j]) > 0.0001,
  ).length;
  const all = spinning.cells.filter(
    (c, j) => Math.abs(c[8].r - beforeSpin[j]) > 0.0001,
  ).length;
  assert.ok(changed < SECTORS / 2);
  assert.equal(all, SECTORS);
});
test("quick flick and steady climb leave different circumferential traces, gentle pass reduces wobble", () => {
  const fast = opened(),
    slow = opened();
  pass(fast, 0.25, "pull", 0.15, 0.035, 2);
  pass(slow, 6, "pull", 0.15, 0.035, 0.5 / 6);
  assert.ok(fast.rushed);
  assert.notDeepEqual(fast.cells, slow.cells);
  assert.ok(
    slow.cells.reduce((v, _, j) => v + slow.height(j), 0) >
      fast.cells.reduce((v, _, j) => v + fast.height(j), 0),
  );
  const before = fast.rimVariation();
  for (let i = 0; i < 5; i++) pass(fast, 5, "pull", 0.15, 0.01, 0.08);
  console.log("rim recovery", before, fast.rimVariation());
  assert.ok(fast.rimVariation() < before);
  assert.equal(fast.rushed, false);
});
test("material accounting and geometric cell volume stay finite, including floor", () => {
  for (const index of [0, 4, 8, 12, 16, 20]) {
    const s = opened(index);
    for (let n = 0; n < 3; n++) pass(s, 6, "pull", 0.15, 0.06, 0.13);
    assert.ok(Math.abs(s.volume() - s.initialVolume) < 1e-10);
    for (let j = 0; j < SECTORS; j++) {
      assert.ok(s.base(j) >= tuning.baseMin - 1e-9);
      for (let i = 0; i < BANDS; i++) {
        const c = s.cells[j][i],
          inner = s.inner(j, i),
          volume = (((c.r * c.r - inner * inner) * TAU) / SECTORS) * 0.5 * c.h;
        assert.ok(Math.abs(volume - c.mass) < 1e-9);
        assert.ok(c.h > 0);
      }
    }
  }
});
test("a sound poor match can finish; idle spinning does not break sound clay", () => {
  const s = opened();
  assert.ok(s.canFinish);
  assert.ok(score(s.shape(), models[0]) < 80);
  s.advanceTo(s.time + 40);
  assert.equal(s.stage, "shape");
  assert.ok(s.canFinish);
});
test("forceful repeated work warns before local collapse, whereas equal gentle passes survive", () => {
  const weak = opened(),
    gentle = opened();
  let warning = false,
    warningTime = 0;
  for (let i = 0; i < 1000 && weak.stage !== "collapsed"; i++) {
    const t = weak.time;
    weak.enqueue({
      time: t,
      hand: { id: 1, mode: "pull", y: 0.2, offset: 0.3, azimuth: 0 },
    });
    weak.advanceTo(t + 0.1);
    if (weak.warning && !warning) {
      warning = true;
      warningTime = weak.time;
    }
    gentle.enqueue({
      time: gentle.time,
      hand: { id: 1, mode: "pull", y: 0.2, offset: 0.015, azimuth: 0 },
    });
    gentle.advanceTo(gentle.time + 0.1);
  }
  assert.ok(warning);
  assert.equal(weak.stage, "collapsed");
  assert.ok(weak.time - warningTime >= 2.4);
  assert.equal(gentle.stage, "shape");
  assert.ok(weak.failure);
  assert.equal(weak.section().weak.band, weak.failure!.band);
  weak.advanceTo(weak.time + 2);
  const slice = weak.section();
  assert.ok(slice.outer.some((p, i) => i > 0 && p.y < slice.outer[i - 1].y));
  assert.ok(Math.abs(weak.volume() - weak.initialVolume) < 1e-9);
  console.log(
    "collapse",
    weak.failure,
    "warning seconds",
    weak.time - warningTime,
  );
});
test("timestamped input is frame-rate independent at 30/60fps and dropped frames", () => {
  const run = (fps: number) => {
    const s = new Throwing(models[0]);
    for (const e of [
      {
        time: 0,
        hand: { id: 1, mode: "center" as const, y: 0.3, offset: 0, azimuth: 0 },
      },
      { time: 10, hand: null },
      {
        time: 10.1,
        hand: { id: 2, mode: "open" as const, y: 0.5, offset: 0.2, azimuth: 0 },
      },
      { time: 20.1, hand: null },
      {
        time: 20.2,
        hand: {
          id: 3,
          mode: "pull" as const,
          y: 0.15,
          offset: 0.06,
          azimuth: 0,
        },
      },
      {
        time: 26.2,
        hand: {
          id: 3,
          mode: "pull" as const,
          y: 0.93,
          offset: 0.06,
          azimuth: 0,
        },
      },
      { time: 26.21, hand: null },
    ])
      s.enqueue(e);
    for (let t = 0; t < 28; t += 1 / fps) s.advanceTo(t);
    s.advanceTo(28);
    return s;
  };
  const a = run(30),
    b = run(60),
    c = run(7);
  assert.deepEqual(a.cells, b.cells);
  assert.deepEqual(a.cells, c.cells);
  assert.equal(score(a.shape(), models[0]), score(b.shape(), models[0]));
  assert.equal(a.stage, b.stage);
});
test("all 24 targets fit height/radius and available material at healthy wall thickness", () => {
  for (const m of models) {
    const s = new Throwing(m);
    const wallVolume = m.radii.reduce(
      (sum, r) => sum + (TAU * r * 0.08 * m.height) / m.radii.length,
      0,
    );
    const floor = Math.PI * m.radii[0] ** 2 * 0.1;
    assert.ok(
      wallVolume + floor <= s.initialVolume,
      `${m.id} needs ${wallVolume + floor}`,
    );
    const solidVolume = m.radii.reduce(
      (sum, r) => sum + (Math.PI * r * r * m.height) / m.radii.length,
      0,
    );
    assert.ok(
      s.initialVolume < solidVolume * 0.8,
      `${m.id}: insufficient room for a hollow`,
    );
    assert.ok(m.height <= tuning.maxHeight);
    assert.ok(Math.max(...m.radii) <= tuning.maxRadius);
  }
});

test("mean-radius score does not depend on displayed wheel angle", () => {
  const s = opened();
  pass(s, 6, "pull", 0.15, 0.05, 0.13);
  const before = score(s.shape(), models[0]);
  for (const angle of [0, 0.3, Math.PI, TAU * 13]) {
    s.angle = angle;
    assert.equal(score(s.shape(), models[0]), before);
  }
});
test("30 and 120 Hz linear pointer samples produce matching material and geometry", () => {
  const run = (rate: number) => {
    const s = opened();
    const start = s.time;
    for (let i = 0; i <= rate * 6; i++)
      s.enqueue({
        time: start + i / rate,
        hand: {
          id: 9,
          mode: "pull",
          y: 0.15 + (i / rate) * 0.13,
          offset: 0.06,
          azimuth: 0,
        },
      });
    s.enqueue({ time: start + 6.001, hand: null });
    s.advanceTo(start + 6.1);
    return s;
  };
  const a = run(30),
    b = run(120);
  let error = 0;
  for (let j = 0; j < SECTORS; j++)
    for (let i = 0; i < BANDS; i++)
      for (const key of ["r", "h", "mass"] as const)
        error = Math.max(
          error,
          Math.abs(a.cells[j][i][key] - b.cells[j][i][key]),
        );
  assert.ok(error < 1e-9, `max error ${error}`);
  assert.equal(score(a.shape(), models[0]), score(b.shape(), models[0]));
});
test("release settles marginal sag without replacing missing material", () => {
  const s = opened();
  for (let i = 0; i < 900 && !s.warning; i++) pass(s, 0.1, "pull", 0.2, 0.3);
  assert.ok(s.warning);
  const masses = s.cells.map((c) => c.map((b) => b.mass)),
    thickness = s.weakest.thickness;
  s.enqueue({ time: s.time, hand: null });
  s.advanceTo(s.time + 10);
  assert.equal(s.stage, "shape");
  assert.deepEqual(
    s.cells.map((c) => c.map((b) => b.mass)),
    masses,
  );
  assert.ok(Math.abs(s.weakest.thickness - thickness) < 1e-8);
});
