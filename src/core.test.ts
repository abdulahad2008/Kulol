import test from "node:test";
import assert from "node:assert/strict";
import {
  models,
  N,
  limits,
  score,
  fresh,
  widen,
  Records,
  KEY,
  correction,
} from "./core";
const clone = <T>(x: T): T => structuredClone(x);
test("24 stable unique profiles, all inside workshop limits", () => {
  assert.equal(models.length, 24);
  assert.equal(new Set(models.map((m) => m.id)).size, 24);
  assert.equal(
    new Set(models.map((m) => JSON.stringify([m.height, m.radii]))).size,
    24,
  );
  for (const m of models) {
    assert.equal(m.radii.length, N);
    assert.ok(m.height >= limits.minHeight && m.height <= limits.maxHeight);
    assert.ok(
      m.radii.every((r) => r >= limits.minRadius && r <= limits.maxRadius),
    );
    assert.equal(score(m, m), 100);
  }
});
test("physical overlap penalizes scale, height, rim, neck and shoulder errors", () => {
  for (const m of [models[0], models[8], models[18]]) {
    for (const wrong of [
      { height: m.height * 0.8, radii: m.radii.map((r) => r * 0.8) },
      { ...m, height: m.height * 1.15 },
      widen(m, 1, 0.2),
      widen(m, 0.7, -0.15),
      widen(widen(m, 0.6, 0.15), 0.4, -0.15),
    ])
      assert.ok(score(wrong, m) < 100);
  }
});
test("both sides of height and radius perfect thresholds", () => {
  for (const m of models) {
    for (const sign of [-1, 1]) {
      assert.equal(
        score({ ...m, height: m.height * (1 + sign * 0.00999) }, m),
        100,
      );
      assert.ok(
        score({ ...m, height: m.height * (1 + sign * 0.01001) }, m) < 100,
      );
      const max = Math.max(...m.radii);
      assert.equal(
        score({ ...m, radii: m.radii.map((r) => r + sign * max * 0.01499) }, m),
        100,
      );
      assert.ok(
        score(
          { ...m, radii: m.radii.map((r) => r + sign * max * 0.01501) },
          m,
        ) < 100,
      );
    }
  }
});
test("correcting known error improves monotonically; partial score remains real", () => {
  const m = models[0];
  let previous = 0;
  for (let e = 0.3; e >= 0; e -= 0.01) {
    const value = score({ ...m, radii: m.radii.map((r) => r + e) }, m);
    assert.ok(value >= previous);
    previous = value;
  }
  assert.ok(score(fresh(), m) > 20);
});
test("Gaussian brush can reach all 24 contours to at least 99% without direct profile replacement", () => {
  for (const target of models) {
    let s = { ...fresh(), height: target.height };
    for (let pass = 0; pass < 160; pass++) {
      for (let i = 0; i < N; i += 2) {
        const error = target.radii[i] - s.radii[i];
        s = widen(s, i / (N - 1), error * 0.45);
      }
    }
    const value = score(s, target);
    assert.ok(value >= 99, `${target.id}: ${value}`);
  }
});
test("records preserve other targets, strict higher precision, reload, first and worse attempts", () => {
  let raw: string | null = null;
  const store = {
    getItem: () => raw,
    setItem: (_: string, v: string) => {
      raw = v;
    },
  };
  let r = new Records(store);
  assert.equal(r.get(models[0].id), null);
  assert.equal(r.record(models[0].id, 82).previous, null);
  r.record(models[1].id, 77);
  assert.equal(r.record(models[0].id, 89).previous, 82);
  assert.equal(r.record(models[0].id, 83).best, 89);
  assert.equal(r.record(models[0].id, 89.01).improved, false);
  r = new Records(store);
  assert.equal(r.get(models[0].id), 89);
  assert.equal(r.get(models[1].id), 77);
  assert.ok(raw?.includes(KEY) === false);
});
test("invalid and unavailable storage stays playable", () => {
  for (const raw of [
    "no JSON",
    "null",
    '{"version":2,"best":{}}',
    '{"version":1,"best":{"piyola-01":"100","kosa-01":-3}}',
  ]) {
    const r = new Records({ getItem: () => raw, setItem: () => {} });
    assert.equal(r.get("piyola-01"), null);
  }
  const r = new Records({
    getItem: () => {
      throw Error();
    },
    setItem: () => {
      throw Error();
    },
  });
  assert.equal(r.record("piyola-01", 75).best, 75);
  assert.equal(r.available, false);
  assert.equal(r.get("piyola-01"), 75);
});
test("correction refers to selected target", () => {
  const m = models[18];
  assert.match(
    correction({ ...m, height: m.height * 0.8 }, m).text,
    /balandroq/,
  );
  assert.match(correction(widen(m, 1, -0.12), m).text, /Og‘zini/);
});

test("sound requires interaction and mute silences the active output", async () => {
  const { Sound } = await import("./studio");
  let created = 0,
    tones = 0;
  const gains: number[] = [];
  class FakeAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    constructor() {
      created++;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime(v: number) {
            gains.push(v);
          },
          exponentialRampToValueAtTime() {},
        },
        connect() {
          return this;
        },
      };
    }
    createOscillator() {
      return {
        type: "",
        frequency: { setValueAtTime() {} },
        connect(g: unknown) {
          return g;
        },
        start() {
          tones++;
        },
        stop() {},
      };
    }
  }
  const old = globalThis.AudioContext;
  globalThis.AudioContext = FakeAudioContext as unknown as typeof AudioContext;
  try {
    const sound = new Sound();
    sound.finish(false);
    assert.equal(created, 0);
    assert.equal(tones, 0);
    sound.unlock();
    sound.finish(false);
    assert.equal(tones, 1);
    sound.muted = true;
    assert.equal(gains.at(-1), 0);
    sound.finish(false);
    assert.equal(tones, 1);
    sound.muted = false;
    sound.finish(false);
    assert.equal(tones, 2);
  } finally {
    globalThis.AudioContext = old;
  }
});
