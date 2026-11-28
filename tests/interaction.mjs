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
    return size.w;
  },
});
Object.defineProperty(window.HTMLElement.prototype, "clientHeight", {
  get() {
    return size.h;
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
await import("../.qa/game.mjs");
const { Vector3 } = await import("three");
const { models, score } = await import("../src/core.ts");
const canvas = document.querySelector("canvas"),
  finish = document.querySelector("#finish");
const pot = () =>
  scene.children.find(
    (c) => c.isMesh && c.geometry.attributes.position.count === 100 * 65,
  );
const shape = () => {
  const a = pot().geometry.attributes.position;
  return {
    height: a.getY(48 * 65) - 0.12,
    radii: Array.from({ length: 49 }, (_, i) => a.getX(i * 65)),
  };
};
function point(x, y) {
  renderer.loop(1);
  const p = new Vector3(x, y + 0.12, 0).project(camera);
  return { x: ((p.x + 1) * size.w) / 2, y: ((1 - p.y) * size.h) / 2 };
}
const handlerTimes = [];
function event(type, p, id = 1, primary = true) {
  const started = performance.now();
  canvas.dispatchEvent(
    new PointerEvent(type, {
      clientX: p.x,
      clientY: p.y,
      pointerId: id,
      isPrimary: primary,
      bubbles: true,
    }),
  );
  if (type === "pointermove" && handlerTimes.length < 2000)
    handlerTimes.push(performance.now() - started);
}
function drag(p, dx, dy = 0) {
  event("pointerdown", p);
  event("pointermove", {
    x: p.x + Math.sign(dx) * 7,
    y: p.y + Math.sign(dy) * 7,
  });
  event("pointermove", { x: p.x + dx, y: p.y + dy });
  event("pointerup", { x: p.x + dx, y: p.y + dy });
}
function open() {
  const s = shape();
  event("pointerdown", point(0, s.height * 0.5));
  assert.equal(finish.disabled, false);
}
function select(i) {
  document.querySelector("#collection").click();
  document.querySelector(`[data-id="${models[i].id}"]`).click();
  open();
}
const tick = () => new Promise((r) => setTimeout(r, 10));
assert.equal(document.querySelectorAll("[data-id]").length, 24);
assert.equal(finish.disabled, true);
open();
for (const side of [-1, 1])
  for (const direction of [-1, 1]) {
    const s = shape(),
      p = point(side * s.radii[24], s.height * 0.5);
    drag(p, direction * 15);
    const after = shape();
    assert.equal(Math.sign(after.radii[24] - s.radii[24]), side * direction);
  }
console.log("PASS left/right drags on both sides");
let before = shape();
let p = point(before.radii[48], before.height);
event("pointerdown", p);
event("pointermove", { x: p.x + 15, y: p.y });
const during = shape();
event("pointercancel", p);
event("pointermove", { x: p.x + 50, y: p.y });
assert.deepEqual(shape(), during);
event("pointerdown", p, 2, false);
event("pointermove", { x: p.x + 50, y: p.y }, 2, false);
assert.deepEqual(shape(), during);
console.log("PASS cancellation and secondary touch ignored");
select(0);
let lockedStart = shape(),
  rp = point(lockedStart.radii[48], lockedStart.height);
event("pointerdown", rp);
event("pointermove", { x: rp.x, y: rp.y - 20 });
event("pointermove", { x: rp.x + 35, y: rp.y - 20 });
event("pointerup", rp);
assert.deepEqual(shape().radii, lockedStart.radii);
assert.ok(shape().height > lockedStart.height);
select(0);
lockedStart = shape();
rp = point(lockedStart.radii[48], lockedStart.height);
event("pointerdown", rp);
event("pointermove", { x: rp.x + 20, y: rp.y });
event("pointermove", { x: rp.x + 20, y: rp.y - 25 });
event("pointerup", rp);
assert.equal(shape().height, lockedStart.height);
select(0);
lockedStart = shape();
rp = point(lockedStart.radii[24], lockedStart.height * 0.5);
event("pointerdown", rp);
event("pointermove", { x: size.w / 2 - 20, y: rp.y });
const cross1 = shape().radii[24];
event("pointermove", { x: size.w / 2 - 30, y: rp.y });
assert.ok(shape().radii[24] <= cross1);
event("pointerup", rp);
select(0);
lockedStart = shape();
rp = point(lockedStart.radii[24], lockedStart.height * 0.5);
event("pointerdown", rp);
event("pointermove", { x: size.w + 50, y: rp.y });
event("pointermove", { x: rp.x + 20, y: rp.y });
assert.deepEqual(shape(), lockedStart);
event("pointerdown", rp);
window.dispatchEvent(new Event("blur"));
event("pointermove", { x: rp.x + 20, y: rp.y });
assert.deepEqual(shape(), lockedStart);
event("pointerdown", rp);
observers.forEach((o) => o.cb());
event("pointermove", { x: rp.x + 20, y: rp.y });
assert.deepEqual(shape(), lockedStart);
const wheelGroup = scene.children.find(
  (c) => c.isGroup && c.children.some((x) => x.isMesh),
);
const rotation = wheelGroup.rotation.y;
renderer.loop(5000);
assert.equal(wheelGroup.rotation.y, rotation);
console.log(
  "PASS locked height/width intent, center crossing, leaving canvas, blur, resize interruption, reduced motion",
);
const attempts = [];
for (const index of [0, 4, 8, 12, 16, 18, 20]) {
  select(index);
  const target = models[index];
  let s = shape(),
    p = point(s.radii[48], s.height);
  const unit = point(0, 0).y - point(0, 1).y;
  drag(p, 0, -(target.height - s.height) * unit);
  for (let pass = 0; pass < 100; pass++) {
    for (let i = 0; i < 49; i += 3) {
      s = shape();
      const error = target.radii[i] - s.radii[i];
      if (Math.abs(error) < 0.002) continue;
      const span = camera.right - camera.left;
      drag(
        point(s.radii[i], (s.height * i) / 48),
        (error * 0.55 * size.w) / span,
      );
    }
  }
  const current = score(shape(), target);
  attempts.push({ id: target.id, score: current });
  assert.ok(current > 95, `${target.id} score ${current}`);
  const beforeFiring = shape();
  finish.click();
  await tick();
  assert.deepEqual(shape(), beforeFiring);
  assert.equal(document.querySelector("#results").hidden, false);
  assert.ok(
    document
      .querySelector("#results")
      .textContent.includes(current.toFixed(1) + "%"),
  );
  finish.click();
  open();
  finish.click();
  await tick();
  assert.ok(
    document
      .querySelector("#best")
      .textContent.includes(current.toFixed(1) + "%"),
  );
}
console.log(
  "PASS representative attempts via actual pointer handlers",
  attempts,
);
for (let i = 0; i < models.length; i++) {
  select(i);
  assert.equal(document.querySelector("h1").textContent, models[i].name);
  assert.equal(document.querySelector(".selected").dataset.id, models[i].id);
}
console.log("PASS all 24 models selectable via collection buttons");
const original = localStorage.getItem("kulol.records.v1");
assert.equal(Object.keys(JSON.parse(original).best).length, 7);
for (const width of [360, 390]) {
  size = { w: width, h: 360 };
  const beforeResizeScore = document.querySelector("#live strong").textContent;
  observers.forEach((o) => o.cb());
  renderer.loop(2);
  assert.equal(
    document.querySelector("#live strong").textContent,
    beforeResizeScore,
  );
  assert.equal(document.querySelectorAll("[data-id]").length, 24);
}
console.log(
  "PASS resize handlers at 360 and 390 CSS px (DOM simulation, no layout renderer)",
);
handlerTimes.sort((a, b) => a - b);
const cpu = {
  samples: handlerTimes.length,
  p50: handlerTimes[Math.floor(handlerTimes.length * 0.5)],
  p95: handlerTimes[Math.floor(handlerTimes.length * 0.95)],
};
console.log(
  "CPU pointer-handler timings, milliseconds (stub GPU; not frame rate)",
  cpu,
);
await writeFile(
  ".qa/interaction-results.json",
  JSON.stringify(
    {
      environment:
        "Happy DOM with real Three geometry/math and stub renderer. No GPU, visual or device claim.",
      attempts,
      cpu,
    },
    null,
    2,
  ),
);
// Exercise normal application initialization again against the saved device data.
document.body.innerHTML = '<div id="app"></div>';
await import("../.qa/game.mjs?reload");
assert.ok(
  document
    .querySelector("#best")
    .textContent.includes(
      JSON.parse(original).best["piyola-01"].toFixed(1) + "%",
    ),
);
assert.equal(document.querySelectorAll("[data-id]").length, 24);
console.log("PASS application reload keeps records; fired geometry unchanged");
// Reload with denied storage access, then open and finish through normal controls.
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  get() {
    throw new Error("Storage denied");
  },
});
document.body.innerHTML = '<div id="app"></div>';
await import("../.qa/game.mjs?denied");
const c2 = document.querySelector("canvas");
const s2 = shape(),
  p2 = point(0, s2.height * 0.5);
c2.dispatchEvent(
  new PointerEvent("pointerdown", {
    clientX: p2.x,
    clientY: p2.y,
    pointerId: 1,
    isPrimary: true,
  }),
);
document.querySelector("#finish").click();
await tick();
assert.equal(document.querySelector("#results").hidden, false);
assert.match(document.querySelector("#results").textContent, /seansda/);
console.log("PASS unavailable storage end-to-end in simulated DOM");
await window.happyDOM.close();
