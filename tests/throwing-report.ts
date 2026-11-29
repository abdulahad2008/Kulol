import { Throwing, TAU, type Hand } from "../src/throwing";
import { models, score } from "../src/core";
import { writeFileSync } from "node:fs";
function pass(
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
function opened() {
  const s = new Throwing(models[0]);
  pass(s, 10, "center", 0.3);
  pass(s, 10, "open", 0.5, 0.2);
  return s;
}
const snapshots: any[] = [];
function capture(name: string, s: Throwing) {
  const surfaces = [false, true].map((inside) =>
    Array.from({ length: 49 }, (_, i) =>
      Array.from({ length: 49 }, (_, j) => {
        const a = (j / 48) * TAU,
          p = s.surface(i / 48, a, inside);
        return [p.r * Math.cos(a), p.y, p.r * Math.sin(a)];
      }),
    ),
  );
  snapshots.push({
    name,
    stage: s.stage,
    score: score(s.shape(), models[0]),
    volume: s.volume(),
    runout: s.runout(),
    wobble: s.rimVariation(),
    section: s.section(),
    surfaces,
  });
}
const sound = opened();
for (let i = 0; i < 3; i++) pass(sound, 6, "pull", 0.15, 0.06, 0.13);
capture("Steady bowl", sound);
const wobble = opened();
pass(wobble, 0.25, "pull", 0.15, 0.035, 2);
capture("Rushed pull", wobble);
for (let i = 0; i < 5; i++) pass(wobble, 5, "pull", 0.15, 0.01, 0.08);
capture("Controlled recovery", wobble);
const failed = opened();
for (let i = 0; i < 1000 && failed.stage !== "collapsed"; i++)
  pass(failed, 0.1, "pull", 0.2, 0.3);
failed.advanceTo(failed.time + 2);
capture("Overworked support", failed);
writeFileSync(".qa/throwing-states.json", JSON.stringify(snapshots));
console.log(
  snapshots.map(({ name, stage, score, volume, wobble, section }) => ({
    name,
    stage,
    score,
    volume,
    wobble,
    weak: section.weak,
  })),
);
