import { build } from "esbuild";
import { Window } from "happy-dom";
import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
const window = new Window({
  url: "http://localhost:5173",
  width: 390,
  height: 844,
});
for (const k of [
  "window",
  "document",
  "HTMLElement",
  "HTMLCanvasElement",
  "localStorage",
  "PointerEvent",
  "Event",
  "MouseEvent",
])
  globalThis[k] = k === "window" ? window : window[k];
globalThis.devicePixelRatio = 1;
globalThis.matchMedia = () => ({ matches: true });
let size = { w: 390, h: 400 };
const observers = [];
globalThis.ResizeObserver = class {
  constructor(cb) {
    this.cb = cb;
    observers.push(this);
  }
  observe() {}
  disconnect() {}
};
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", {
  get() {
    return this.id === "touchpad" ? size.w - 32 : size.w;
  },
});
Object.defineProperty(window.HTMLElement.prototype, "clientHeight", {
  get() {
    return this.id === "touchpad" ? 112 : size.h;
  },
});
window.HTMLCanvasElement.prototype.getBoundingClientRect = function () {
  return {
    left: 0,
    top: 0,
    width: size.w,
    height: size.h,
    right: size.w,
    bottom: size.h,
  };
};
window.HTMLCanvasElement.prototype.getContext = () =>
  new Proxy({}, { get: () => () => {} });
window.HTMLCanvasElement.prototype.setPointerCapture = function (id) {
  this.capture = id;
};
window.HTMLCanvasElement.prototype.hasPointerCapture = function (id) {
  return this.capture === id;
};
window.HTMLCanvasElement.prototype.releasePointerCapture = function () {
  this.capture = null;
};
for (const name of [
  "setPointerCapture",
  "hasPointerCapture",
  "releasePointerCapture",
])
  window.HTMLElement.prototype[name] = window.HTMLCanvasElement.prototype[name];
window.HTMLElement.prototype.getBoundingClientRect = function () {
  return {
    left: 16,
    top: 500,
    width: size.w - 32,
    height: 112,
    right: size.w - 16,
    bottom: 612,
  };
};
window.document.body.innerHTML = '<div id="app"></div>';
await mkdir(".qa", { recursive: true });
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: ".qa/game.mjs",
  loader: { ".css": "empty" },
  plugins: [
    {
      name: "renderer-test-double",
      setup(b) {
        b.onResolve({ filter: /^three$/ }, () => ({
          path: "three-double",
          namespace: "test",
        }));
        b.onLoad({ filter: /.*/, namespace: "test" }, () => ({
          contents: `export * from '${process.cwd().replaceAll("\\", "/")}/node_modules/three/build/three.module.js'; export class WebGLRenderer {constructor(){globalThis.renderer=this}setPixelRatio(){}setClearColor(){}setSize(){}setAnimationLoop(cb){this.loop=cb;cb(0)}render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld();globalThis.scene=scene;globalThis.camera=camera}}`,
          loader: "js",
          resolveDir: process.cwd(),
        }));
      },
    },
  ],
});

let clock = 0;
const realPerformance = globalThis.performance;
Object.defineProperty(globalThis, "performance", {
  configurable: true,
  value: { now: () => clock },
});
await import("../.qa/game.mjs");
const { Vector3 } = await import("three");
const { models } = await import("../src/core.ts");
const $ = (s) => document.querySelector(s);
const canvas = $("canvas");
const pot = () =>
  scene.children.find(
    (c) => c.isMesh && c.geometry.attributes.position.count === 100 * 49,
  );
function section() {
  const a = pot().geometry.attributes.position;
  return {
    height:
      Math.max(...Array.from({ length: 49 }, (_, j) => a.getY(48 * 49 + j))) -
      0.08,
    radii: Array.from({ length: 49 }, (_, i) => a.getX(i * 49)),
  };
}
function point(x, y) {
  const p = new Vector3(x, y + 0.08, 0).project(camera);
  return { x: ((p.x + 1) * size.w) / 2, y: ((1 - p.y) * size.h) / 2 };
}
function event(type, p, id = 1, primary = true) {
  canvas.dispatchEvent(
    new PointerEvent(type, {
      pointerId: id,
      isPrimary: primary,
      clientX: p.x,
      clientY: p.y,
      bubbles: true,
    }),
  );
}
const frameTimes = [];
function run(seconds, move) {
  const frames = Math.ceil(seconds * 30);
  for (let i = 0; i < frames; i++) {
    clock += (seconds * 1000) / frames;
    if (move) move((i + 1) / frames);
    const start = realPerformance.now();
    renderer.loop(clock);
    if (frameTimes.length < 3000)
      frameTimes.push(realPerformance.now() - start);
  }
}
function pressHold(p, seconds, end = p) {
  event("pointerdown", p);
  run(seconds, (f) =>
    event("pointermove", {
      x: p.x + (end.x - p.x) * f,
      y: p.y + (end.y - p.y) * f,
    }),
  );
  event("pointerup", end);
  run(0.15);
}
function centerOpen() {
  let s = section();
  pressHold(point(s.radii[24], s.height * 0.5), 10);
  assert.match($("#cue").textContent, /ochil/);
  s = section();
  const top = point(0, s.height);
  pressHold(top, 10, { x: top.x + 18, y: top.y });
  assert.equal($("#finish").disabled, false);
}
assert.match($("#cue").textContent, /markazga/);
assert.equal($("#finish").disabled, true);
assert.equal(document.querySelectorAll("[data-id]").length, 24);
const pad = $("#touchpad");
assert.ok(!$("#studio").contains($("#cue")));
assert.ok(!$("#studio").contains($("#live")));
assert.ok(!pad.contains($("#cue")));
function padEvent(type, x = 195, y = 580, id = 71) {
  pad.dispatchEvent(
    new PointerEvent(type, {
      pointerId: id,
      isPrimary: true,
      clientX: x,
      clientY: y,
      bubbles: true,
    }),
  );
}
padEvent("pointerdown");
run(22);
assert.equal($("#finish").disabled, false);
assert.match($("#cue").textContent, /Maydonda/);
const padBefore = section().height;
run(6, (f) => padEvent("pointermove", 195, 580 - f * 55));
padEvent("pointerup", 195, 525);
run(0.2);
assert.ok(section().height > padBefore);
padEvent("pointerdown");
padEvent("pointercancel");
run(0.2);
const padCancelled = Array.from(pot().geometry.attributes.position.array);
run(0.5);
assert.deepEqual(
  Array.from(pot().geometry.attributes.position.array),
  padCancelled,
);
$("#finish").click();
await new Promise((r) => setTimeout(r, 5));
assert.equal(pad.hidden, true);
$("#finish").click();
assert.equal(pad.hidden, false);
console.log(
  "PASS thumb-pad continuous hold centers/opens, short stroke raises clay, cancel, result and retry; text outside touch surface",
);
const played = [];
for (const index of [0, 4, 8, 18]) {
  $("#collection").click();
  $(`[data-id="${models[index].id}"]`).click();
  centerOpen();
  for (let pass = 0; pass < (index === 8 ? 1 : 3); pass++) {
    const s = section();
    const y = Math.max(0.15, s.height * 0.2),
      p = point(s.radii[10], y),
      unit = point(0, 0).y - point(0, 1).y;
    pressHold(p, 6, {
      x: p.x + (index === 18 ? -4 : 5),
      y: p.y - Math.min(0.8, s.height * 0.7) * unit,
    });
  }
  assert.equal(
    $("#finish").disabled,
    false,
    models[index].id + " remains sound",
  );
  const before = Array.from(pot().geometry.attributes.position.array);
  $("#finish").click();
  await new Promise((r) => setTimeout(r, 5));
  renderer.loop(clock);
  assert.equal($("#results").hidden, false);
  assert.deepEqual(
    Array.from(pot().geometry.attributes.position.array),
    before,
  );
  const current = $("#results .score").firstChild.textContent;
  played.push({ id: models[index].id, result: current });
  assert.ok(parseFloat(current) > 0);
  $("#slice").click();
  assert.ok($("#section-art svg"));
  assert.match($("#section-note").textContent, /zaif/);
  $("#close-slice").click();
  $("#finish").click();
  assert.match($("#cue").textContent, /markazga/);
  assert.equal($("#finish").disabled, true);
}
console.log(
  "PASS normal-entry center/open/pull/finish/retry and Kesim",
  played,
);
// Interrupted touches must not remain active. No direct geometry or simulation mutation.
centerOpen();
let s = section(),
  p = point(s.radii[20], s.height * 0.4);
event("pointerdown", p);
run(0.2);
event("pointercancel", p);
run(0.2);
const beforeCancel = Array.from(pot().geometry.attributes.position.array);
run(1);
assert.deepEqual(
  Array.from(pot().geometry.attributes.position.array),
  beforeCancel,
);
event("pointerdown", p, 2, false);
run(1);
assert.deepEqual(
  Array.from(pot().geometry.attributes.position.array),
  beforeCancel,
);
// Backgrounding cancels the grip and discards elapsed wall-clock time.
event("pointerdown", p);
window.dispatchEvent(new Event("blur"));
clock += 60000;
document.dispatchEvent(new Event("visibilitychange"));
run(0.2);
const beforeBackground = Array.from(pot().geometry.attributes.position.array);
run(0.5);
assert.deepEqual(
  Array.from(pot().geometry.attributes.position.array),
  beforeBackground,
);
$("#guide").click();
assert.equal($("#guide").getAttribute("aria-pressed"), "false");
$("#speed").click();
run(2);
assert.match($("#speed").textContent, /Sekin/);
$("#speed").click();
run(2);
assert.match($("#turn").textContent, /0 ayl/);
$("#speed").click();
run(2);
assert.match($("#speed").textContent, /Ish/);
// One more tap returns to "Charx o‘zi" (automatic working speed).
$("#speed").click();
assert.match($("#speed").textContent, /o‘zi/);
assert.equal($("#speed").classList.contains("manual"), false);
// The live pad draws the simulated wall and, while shaping, the target.
run(0.2);
assert.ok($("#pad-art path.wall"));
// Background sound cycles Jim → Qushlar → Dutor → Jim and is remembered.
assert.match($("#music").textContent, /Jim/);
$("#music").click();
assert.match($("#music").textContent, /Qushlar/);
assert.equal(localStorage.getItem("kulol.music.v1"), "1");
$("#music").click();
assert.match($("#music").textContent, /Dutor/);
$("#music").click();
assert.match($("#music").textContent, /Jim/);
// Mute keeps its icon and reports its state.
$("#sound").click();
assert.equal($("#sound").getAttribute("aria-pressed"), "true");
assert.ok($("#sound svg"));
$("#sound").click();
for (const width of [360, 390]) {
  size = { w: width, h: 340 };
  observers.forEach((o) => o.cb());
  run(0.1);
  assert.ok(Number.isFinite(camera.left));
}
console.log(
  "PASS cancel, secondary touch, guide toggle, speed/coast and 360/390 resize handlers",
);
// Deliberately overload the lower support through the same input listeners.
$("#collection").click();
$('[data-id="piyola-01"]').click();
centerOpen();
const recordsBeforeCollapse = localStorage.getItem("kulol.records.v1");
s = section();
p = point(s.radii[10], 0.2);
event("pointerdown", p);
event("pointermove", { x: p.x + 32, y: p.y });
for (let i = 0; i < 100 && !$("#cue").textContent.includes("ko‘tara"); i++)
  run(1);
assert.match($("#cue").textContent, /ko‘tara/);
event("pointerup", p);
run(2);
assert.equal(localStorage.getItem("kulol.records.v1"), recordsBeforeCollapse);
$("#slice").click();
assert.match($("#section-note").textContent, /zaif/);
assert.ok($("#section-art circle"));
$("#close-slice").click();
$("#finish").click();
assert.match($("#cue").textContent, /markazga/);
console.log(
  "PASS actual-input collapse, same-data section and unchanged personal records",
);
frameTimes.sort((a, b) => a - b);
const cpu = {
  samples: frameTimes.length,
  p50: frameTimes[Math.floor(frameTimes.length * 0.5)],
  p95: frameTimes[Math.floor(frameTimes.length * 0.95)],
};
console.log("CPU simulation + geometry + DOM frame milliseconds (no GPU)", cpu);
const saved = localStorage.getItem("kulol.records.v1");
document.body.innerHTML = '<div id="app"></div>';
await import("../.qa/game.mjs?reload");
assert.ok(
  $("#best").textContent.includes(
    JSON.parse(saved).best["piyola-01"].toFixed(1) + "%",
  ),
);
console.log("PASS records after application reload");
await writeFile(
  ".qa/throwing-interaction.json",
  JSON.stringify(
    {
      environment:
        "Happy DOM, real Three geometry and math, stub renderer. Not browser or GPU QA.",
      played,
      cpu,
    },
    null,
    2,
  ),
);
Object.defineProperty(globalThis, "performance", { value: realPerformance });
await window.happyDOM.close();
