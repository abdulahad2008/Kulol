import test from "node:test";
import assert from "node:assert/strict";
import { thumbMotion } from "./thumb";
const start = {
  mode: "pull" as const,
  startY: 0.15,
  startHeight: 0.7,
  width: 328,
  height: 112,
  dx: 0,
  dy: 0,
};
test("thumb tremor is ignored and strong sideways movement is bounded", () => {
  assert.equal(thumbMotion({ ...start, dx: 7 }).offset, 0);
  assert.equal(thumbMotion({ ...start, dx: -7 }).offset, 0);
  assert.equal(thumbMotion({ ...start, dx: 300 }).offset, 0.14);
  assert.equal(thumbMotion({ ...start, dx: -300 }).offset, -0.14);
});
test("short comfortable thumb strokes reach the wall without touching the pot", () => {
  assert.ok(thumbMotion({ ...start, dy: -55 }).y > 0.6);
  assert.ok(thumbMotion({ ...start, dx: 40 }).offset > 0);
  assert.ok(thumbMotion({ ...start, dx: -40 }).offset < 0);
});
test("centering grip stays steady despite small movements; opening works with a hold", () => {
  assert.deepEqual(thumbMotion({ ...start, mode: "center", dx: 12, dy: 12 }), {
    y: 0.15,
    offset: 0,
  });
  assert.deepEqual(thumbMotion({ ...start, mode: "open" }), {
    y: 0.7,
    offset: 0.16,
  });
});
