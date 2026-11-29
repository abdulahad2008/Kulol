import * as THREE from "three";
import {
  models,
  fresh,
  score,
  correction,
  widen,
  clamp,
  limits,
  N,
  Records,
  type Shape,
} from "./core";
import "./style.css";
import { uz } from "./i18n";
import { createGlaze, createRidges, Sound } from "./studio";
let target = models[0];
const sound = new Sound();
const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `<main><header><div class="brand">${uz.title}<span>${uz.subtitle}</span></div><button id="sound" class="quiet" aria-label="${uz.mute}">♪</button><button id="collection" class="quiet">${uz.collection} <span>24</span></button></header><section class="heading"><div class="eyebrow">${uz.families[target.family]}</div><h1>${target.name}</h1><p id="cue">${uz.open}</p></section><div id="studio"><canvas aria-label="${uz.canvas}"></canvas><div class="guide-label">⋮ ${uz.guide}</div><div id="live"><span>${uz.accuracy}</span><strong>—</strong></div></div><section id="results" hidden aria-live="polite"></section><footer><div id="hint">${uz.height}</div><button id="finish" class="primary" disabled>${uz.finish}<span>✓</span></button><div id="best">${uz.best} <b>—</b></div></footer><dialog><button id="close" class="quiet">${uz.back}</button><div class="eyebrow">${uz.all}</div><h2>${uz.choose}</h2><div id="tiles"></div></dialog></main>`;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>("canvas"),
  studio = $("#studio"),
  cue = $("#cue"),
  finish = $<HTMLButtonElement>("#finish"),
  results = $("#results"),
  dialog = $<HTMLDialogElement>("dialog");
let storage: Storage | undefined;
try {
  storage = localStorage;
} catch {}
const records = new Records(storage);
let shape = fresh(),
  opened = false,
  phase: "clay" | "firing" | "result" = "clay",
  timer = 0;
let best = records.get(target.id),
  viewSpan = 4.4;
const fmt = (v: number | null) => (v === null ? "—" : v.toFixed(1) + "%");
function thumbnail(m: Shape) {
  const scale = 25,
    base = 85,
    cx = 55;
  const side = m.radii
    .map(
      (r, i) =>
        `${cx + r * scale},${base - ((m.height * i) / (N - 1)) * scale}`,
    )
    .join(" L");
  const other = [...m.radii]
    .reverse()
    .map(
      (r, i) =>
        `${cx - r * scale},${base - ((m.height * (N - 1 - i)) / (N - 1)) * scale}`,
    )
    .join(" L");
  return `<svg viewBox="0 0 110 100" aria-hidden="true"><path d="M${side} L${other}Z"/><ellipse cx="55" cy="${base - m.height * scale}" rx="${m.radii[N - 1] * scale}" ry="3"/></svg>`;
}
function bestUI() {
  $("#best b").textContent = fmt(best);
  $("#tiles").innerHTML = models
    .map(
      (m) =>
        `<button class="tile ${m.id === target.id ? "selected" : ""}" data-id="${m.id}" aria-label="${m.name}, ${uz.best}: ${fmt(records.get(m.id))}">${thumbnail(m)}<small>${uz.families[m.family]}</small><strong>${m.name}</strong><span>${fmt(records.get(m.id))}</span></button>`,
    )
    .join("");
}
bestUI();
const lightGraphics =
  matchMedia("(pointer: coarse)").matches ||
  new URLSearchParams(window.location.search).get("quality") === "low";
let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lightGraphics,
    alpha: true,
    powerPreference: "low-power",
  });
} catch (error) {
  cue.textContent = uz.noWebGL;
  throw new Error(uz.noWebGL);
}
renderer.setPixelRatio(Math.min(devicePixelRatio, lightGraphics ? 1 : 1.5));
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  window.dispatchEvent(
    new window.CustomEvent("kulol:error", { detail: uz.noWebGL }),
  );
});
canvas.addEventListener("webglcontextrestored", () => {
  firstFrame = true;
});
renderer.setClearColor(0, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(),
  camera = new THREE.OrthographicCamera(-2.3, 2.3, 3, -1, 0.1, 50);
camera.position.set(0, 5.3, 10);
camera.lookAt(0, 1, 0);
scene.add(new THREE.HemisphereLight(0xf1f7ec, 0x584336, 2.5));
const light = new THREE.DirectionalLight(0xffe4c5, 3.5);
light.position.set(-3, 6, 5);
scene.add(light);
const glaze = createGlaze();
const clay = new THREE.MeshStandardMaterial({
  color: 0xb97652,
  roughness: 0.83,
  metalness: 0,
  bumpMap: createRidges(),
  bumpScale: 0.008,
});
const footY = 0.12,
  segments = 64,
  rows = N * 2 + 2;
const geometry = new THREE.BufferGeometry();
const vertices = new Float32Array(rows * (segments + 1) * 3),
  uvs = new Float32Array(rows * (segments + 1) * 2),
  indices: number[] = [];
for (let j = 0; j < rows; j++)
  for (let k = 0; k <= segments; k++) {
    const v = j * (segments + 1) + k;
    uvs[v * 2] = k / segments;
    uvs[v * 2 + 1] =
      j < N ? j / (N - 1) : j < 2 * N ? (2 * N - 1 - j) / (N - 1) : 0;
    if (j < rows - 1 && k < segments) {
      const b = v + segments + 1;
      indices.push(v, b, v + 1, b, b + 1, v + 1);
    }
  }
geometry.setAttribute(
  "position",
  new THREE.BufferAttribute(vertices, 3).setUsage(THREE.DynamicDrawUsage),
);
geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
geometry.setIndex(indices);
const pot = new THREE.Mesh(geometry, clay);
scene.add(pot);
function updateGeometry() {
  for (let row = 0; row < rows; row++) {
    let r: number, y: number;
    if (row < N) {
      r = shape.radii[row];
      y = (shape.height * row) / (N - 1);
    } else if (row < 2 * N) {
      const i = 2 * N - 1 - row,
        t = i / (N - 1);
      r = opened
        ? Math.max(0.12, shape.radii[i] - 0.085)
        : shape.radii[i] * (0.02 + 0.98 * t);
      y = opened
        ? 0.12 + (shape.height - 0.12) * t
        : shape.height * (0.92 + 0.08 * t);
    } else if (row === 2 * N) {
      r = 0;
      y = opened ? 0.12 : shape.height * 0.92;
    } else {
      r = 0;
      y = 0;
    }
    for (let k = 0; k <= segments; k++) {
      const a = (k / segments) * Math.PI * 2,
        index = (row * (segments + 1) + k) * 3;
      vertices[index] = r * Math.cos(a);
      vertices[index + 1] = y + footY;
      vertices[index + 2] = r * Math.sin(a);
    }
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}
// Bottom disk closes the solid foot; inner floor is above it.
const bottom = new THREE.Mesh(new THREE.CircleGeometry(1, 96), clay);
bottom.rotation.x = Math.PI / 2;
bottom.position.y = footY;
scene.add(bottom);
const wheel = new THREE.Group();
scene.add(wheel);
const bench = new THREE.Mesh(
  new THREE.BoxGeometry(8, 0.18, 5),
  new THREE.MeshStandardMaterial({ color: 0x634631, roughness: 1 }),
);
bench.position.set(0, -0.54, -0.8);
scene.add(bench);
const wheelMat = new THREE.MeshStandardMaterial({
  color: 0x77796f,
  roughness: 0.75,
});
for (const [r, h, y] of [
  [1.9, 0.16, 0],
  [1.62, 0.13, -0.14],
  [0.65, 0.25, -0.3],
]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96), wheelMat);
  m.position.y = y;
  wheel.add(m);
}
for (const r of [1.48, 1.68, 1.82]) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(r, 0.007, 4, 96),
    new THREE.MeshBasicMaterial({ color: 0xaaa99a }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.085;
  wheel.add(ring);
}
const mark = new THREE.Mesh(
  new THREE.BoxGeometry(0.08, 0.004, 0.17),
  new THREE.MeshBasicMaterial({ color: 0xd0c7ab }),
);
mark.position.set(1.65, 0.09, 0);
wheel.add(mark);
const guideMaterial = new THREE.LineDashedMaterial({
  color: 0xf9e7bd,
  dashSize: 0.045,
  gapSize: 0.035,
  transparent: true,
  opacity: 0.8,
  depthTest: false,
});
const guideGroup = new THREE.Group();
scene.add(guideGroup);
function updateGuide() {
  for (const child of [...guideGroup.children]) {
    guideGroup.remove(child);
    (child as THREE.Line).geometry.dispose();
  }
  for (const side of [-1, 1]) {
    const points = target.radii.map(
      (r, i) =>
        new THREE.Vector3(side * r, footY + (target.height * i) / (N - 1), 0),
    );
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      guideMaterial,
    );
    line.computeLineDistances();
    line.renderOrder = 10;
    guideGroup.add(line);
  }
  const points = Array.from(
    { length: 97 },
    (_, i) =>
      new THREE.Vector3(
        target.radii[N - 1] * Math.cos((i / 96) * Math.PI * 2),
        footY + target.height,
        target.radii[N - 1] * Math.sin((i / 96) * Math.PI * 2),
      ),
  );
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    guideMaterial,
  );
  line.computeLineDistances();
  line.renderOrder = 10;
  guideGroup.add(line);
}
updateGuide();
const bandGeo = new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: 97 }, () => new THREE.Vector3()),
);
const band = new THREE.Line(
  bandGeo,
  new THREE.LineBasicMaterial({
    color: 0xffe6ac,
    depthTest: false,
    transparent: true,
    opacity: 0.95,
  }),
);
band.renderOrder = 11;
band.visible = false;
scene.add(band);
function showBand(t: number) {
  const idx = Math.round(t * (N - 1)),
    r = shape.radii[idx] + 0.012,
    a = bandGeo.attributes.position;
  for (let i = 0; i <= 96; i++)
    a.setXYZ(
      i,
      r * Math.cos((i / 96) * Math.PI * 2),
      footY + shape.height * t,
      r * Math.sin((i / 96) * Math.PI * 2),
    );
  a.needsUpdate = true;
  bandGeo.computeBoundingSphere();
  band.visible = true;
}
function refresh() {
  updateGeometry();
  bottom.scale.setScalar(shape.radii[0]);
  $("#live strong").textContent = opened ? fmt(score(shape, target)) : "—";
}
function resize() {
  gesture = null;
  band.visible = false;
  const w = Math.max(1, studio.clientWidth),
    h = Math.max(1, studio.clientHeight);
  renderer.setSize(w, h, false);
  viewSpan = Math.max(4.4, (3.5 * w) / h);
  camera.position.set(0, 5.55, 10);
  camera.lookAt(0, 1.25, 0);
  camera.left = -viewSpan / 2;
  camera.right = viewSpan / 2;
  camera.top = (viewSpan * h) / w / 2;
  camera.bottom = (-viewSpan * h) / w / 2;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (phase === "result" && score(shape, target) < 100)
    showBand(correction(shape, target).band);
}
if (typeof ResizeObserver !== "undefined")
  new ResizeObserver(resize).observe(studio);
window.addEventListener("resize", resize);
function project(x: number, y: number, z = 0) {
  const p = new THREE.Vector3(x, y + footY, z).project(camera),
    rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + ((p.x + 1) * rect.width) / 2,
    y: rect.top + ((1 - p.y) * rect.height) / 2,
  };
}
let gesture: null | {
  id: number;
  x: number;
  y: number;
  t: number;
  side: number;
  rim: boolean;
  intent: string;
  start: Shape;
} = null;
canvas.addEventListener("pointerdown", (e) => {
  sound.unlock();
  if (phase !== "clay" || gesture || !e.isPrimary) return;
  const c = project(0, shape.height * 0.5),
    rim = project(0, shape.height);
  if (!opened) {
    if (
      Math.abs(e.clientX - c.x) < canvas.clientWidth * 0.24 &&
      Math.abs(e.clientY - c.y) < 100
    ) {
      opened = true;
      finish.disabled = false;
      cue.textContent = uz.drag;
      refresh();
    }
    return;
  }
  let nearest = Infinity,
    t = 0;
  for (let i = 0; i < N; i++) {
    const p = project(
      (e.clientX < c.x ? -1 : 1) * shape.radii[i],
      (shape.height * i) / (N - 1),
    );
    const d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
    if (d < nearest) {
      nearest = d;
      t = i / (N - 1);
    }
  }
  const nearRim =
    (t > 0.9 && nearest < 48) ||
    (Math.abs(e.clientY - rim.y) < 24 &&
      Math.abs(e.clientX - c.x) <
        ((shape.radii[N - 1] * canvas.clientWidth) / viewSpan) * 0.55);
  if (nearest > 58 && !nearRim) return;
  if (nearRim) t = 1;
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    t,
    side: e.clientX < c.x ? -1 : 1,
    rim: nearRim,
    intent: "",
    start: { height: shape.height, radii: [...shape.radii] },
  };
  canvas.setPointerCapture(e.pointerId);
  showBand(t);
  e.preventDefault();
});
canvas.addEventListener("pointermove", (e) => {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  const rect = canvas.getBoundingClientRect();
  if (
    e.clientX < rect.left - 24 ||
    e.clientX > rect.right + 24 ||
    e.clientY < rect.top - 24 ||
    e.clientY > rect.bottom + 24
  ) {
    release(e);
    return;
  }
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y;
  if (!g.intent) {
    if (Math.hypot(dx, dy) < 6) return;
    g.intent = g.rim && Math.abs(dy) > Math.abs(dx) * 1.2 ? "height" : "width";
  }
  if (g.intent === "height") {
    const p0 = project(0, 0),
      p1 = project(0, 1);
    shape = {
      ...g.start,
      height: clamp(
        g.start.height - dy / (p0.y - p1.y),
        limits.minHeight,
        limits.maxHeight,
      ),
    };
  } else
    shape = widen(g.start, g.t, (dx * g.side * viewSpan) / canvas.clientWidth);
  cue.textContent = uz.height;
  refresh();
  showBand(g.t);
  sound.clay();
});
function release(e: PointerEvent) {
  if (gesture?.id === e.pointerId) {
    gesture = null;
    band.visible = false;
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
  }
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(event, release as EventListener);
window.addEventListener("blur", () => {
  gesture = null;
  band.visible = false;
});
document.addEventListener("visibilitychange", () => {
  gesture = null;
  band.visible = false;
});
function retry() {
  clearTimeout(timer);
  phase = "clay";
  opened = false;
  shape = fresh();
  gesture = null;
  band.visible = false;
  clay.color.set(0xb97652);
  clay.map = null;
  clay.needsUpdate = true;
  clay.roughness = 0.83;
  guideMaterial.opacity = 0.8;
  results.hidden = true;
  $("#hint").hidden = false;
  finish.textContent = uz.finish;
  finish.disabled = true;
  cue.textContent = uz.open;
  refresh();
}
finish.onclick = () => {
  if (phase === "result") {
    retry();
    return;
  }
  if (!opened || phase !== "clay") return;
  gesture = null;
  phase = "firing";
  finish.disabled = true;
  cue.textContent = uz.firing;
  band.visible = false;
  guideMaterial.opacity = 0;
  const attempt = records.record(target.id, score(shape, target));
  const { current, previous, improved: isNew, available: stored } = attempt;
  best = attempt.best;
  bestUI();
  timer = window.setTimeout(
    () => {
      phase = "result";
      clay.color.set(0xffffff);
      clay.map = glaze;
      clay.needsUpdate = true;
      clay.roughness = 0.28;
      const advice = correction(shape, target);
      if (current < 100) showBand(advice.band);
      sound.finish(isNew);
      results.innerHTML = `<div class="eyebrow">${previous === null ? uz.first : isNew ? uz.record : uz.result}${isNew && previous !== null ? " · +" + (current - previous).toFixed(1) + " " + uz.points : ""}</div><div class="score">${fmt(current)}<span>${uz.accuracy}</span></div><div class="record-row"><span>${uz.previous}<b>${fmt(previous)}</b></span><span>${uz.best}<b>${fmt(best)}</b></span></div><p>${advice.text}</p>${!stored ? "<small>" + uz.storage + "</small>" : ""}`;
      results.hidden = false;
      $("#hint").hidden = true;
      cue.textContent = uz.result;
      finish.textContent = uz.retry;
      finish.disabled = false;
      resize();
      if (current < 100) showBand(advice.band);
    },
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650,
  );
};
function closeCollection() {
  if (dialog.close) dialog.close();
  else dialog.removeAttribute("open");
}
$("#collection").onclick = () => {
  gesture = null;
  band.visible = false;
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open", "");
};
$("#close").onclick = () => closeCollection();
$("#tiles").onclick = (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>("[data-id]");
  if (!button) return;
  target = models.find((m) => m.id === button.dataset.id)!;
  best = records.get(target.id);
  $("h1").textContent = target.name;
  $(".heading .eyebrow").textContent = uz.families[target.family];
  updateGuide();
  bestUI();
  closeCollection();
  retry();
};
$("#sound").onclick = () => {
  sound.unlock();
  sound.muted = !sound.muted;
  $("#sound").textContent = sound.muted ? "♪̸" : "♪";
  $("#sound").setAttribute("aria-label", sound.muted ? uz.unmute : uz.mute);
  $("#sound").setAttribute("aria-pressed", String(sound.muted));
};
refresh();
resize();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let last = 0;
let firstFrame = true;
renderer.setAnimationLoop((time) => {
  if (!reduced.matches && phase === "clay")
    wheel.rotation.y += Math.min((time - last) / 1000, 0.04) * 0.16;
  last = time;
  if (document.hidden) return;
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    window.dispatchEvent(new window.CustomEvent("kulol:ready"));
  }
});
