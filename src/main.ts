import * as THREE from "three";
import {
  models,
  score,
  correction,
  clamp,
  N,
  Records,
  type Shape,
} from "./core";
import "./style.css";
import { thumbMotion } from "./thumb";
import { Throwing, SECTORS, BANDS, TAU, type Hand } from "./throwing";
import { uz } from "./i18n";
import { createGlaze, createRidges, Sound, Ambience } from "./studio";
let target = models[0];
const sound = new Sound();
const ambience = new Ambience();
const app = document.querySelector<HTMLDivElement>("#app")!;
const svg = {
  note: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>`,
  speaker: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="waves" d="M17 9a4 4 0 0 1 0 6"/></svg>`,
  usta: `<svg class="avatar" width="40" height="40" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" class="avatar-bg"/><circle cx="17" cy="18" r="7.5" fill="#d9a77e"/><path d="M10 19 q2 11 7 11 q5 0 7 -11 q-3 4 -7 4 q-4 0 -7 -4z" fill="#f4f1ea"/><path d="M13.5 20.5 q3.5 -1.5 7 0" fill="none" stroke="#f4f1ea" stroke-width="1.6" stroke-linecap="round"/><path d="M8.5 14 L10 7.5 Q17 5 24 7.5 L25.5 14 Q17 15.5 8.5 14 Z" fill="#1d1a18"/><g fill="#f4f1ea"><path d="M11.5 12.5 q1 -3.5 2.6 -3.6 q-0.8 2.2 -2.6 3.6z"/><path d="M22.5 12.5 q-1 -3.5 -2.6 -3.6 q0.8 2.2 2.6 3.6z"/><path d="M17 13.4 q-1.3 -2.3 0 -4.6 q1.3 2.3 0 4.6z"/></g></svg>`,
  seal: `<svg viewBox="0 0 140 140" aria-hidden="true"><path class="seal-body" d="M132 70A9 9 0 0 1 129 89.2A9 9 0 0 1 120.2 106.4A9 9 0 0 1 106.4 120.2A9 9 0 0 1 89.2 129A9 9 0 0 1 70 132A9 9 0 0 1 50.8 129A9 9 0 0 1 33.6 120.2A9 9 0 0 1 19.8 106.4A9 9 0 0 1 11 89.2A9 9 0 0 1 8 70A9 9 0 0 1 11 50.8A9 9 0 0 1 19.8 33.6A9 9 0 0 1 33.6 19.8A9 9 0 0 1 50.8 11A9 9 0 0 1 70 8A9 9 0 0 1 89.2 11A9 9 0 0 1 106.4 19.8A9 9 0 0 1 120.2 33.6A9 9 0 0 1 129 50.8A9 9 0 0 1 132 70Z"/><circle cx="70" cy="70" r="47" fill="none" class="seal-dots"/></svg>`,
  piyola: `<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><path d="M1.5 2.5H18.5L15.6 12.5H4.4Z"/></svg>`,
  dial: `<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" class="dial-track"/><path class="dial-arc" d="M13 2A11 11 0 0 1 23.5 16"/><circle cx="13" cy="13" r="2.5" class="dial-hub"/></svg>`,
  arch: `<svg viewBox="0 0 200 62" preserveAspectRatio="none" aria-hidden="true"><path class="arch-body" d="M0 62L0 30C0 16 70 12 100 0C130 12 200 16 200 30L200 62Z"/><path class="arch-line" d="M6 56L6 31C6 21 72 17 100 7C128 17 194 21 194 31L194 56Z" vector-effect="non-scaling-stroke"/></svg>`,
};
app.innerHTML = `<main><section id="stage"><div id="backdrop" aria-hidden="true"></div><div id="studio"><canvas aria-label="${uz.canvas}"></canvas></div><header><div class="brand"><span class="wordmark">${uz.title}</span><span class="model"><span id="model-name">${target.name}</span><span id="best">${uz.bestShort} <b>—</b></span></span></div><div class="actions"><button id="music" class="chip" aria-label="${uz.music}: ${uz.musicTracks[0]}">${svg.note}<span>${uz.musicTracks[0]}</span></button><button id="sound" class="round" aria-label="${uz.mute}" aria-pressed="false">${svg.speaker}</button><button id="collection" class="dotted">24 ${uz.shapes}</button></div></header><div class="usta">${svg.usta}<div class="bubble"><p id="cue">${uz.padCenter}</p><div class="usta-row"><span class="usta-name">${uz.ustaName}</span><progress id="hold-progress" max="1" value="0" aria-label="${uz.holdProgress}"></progress></div></div></div><div id="live" class="seal" role="status" aria-label="${uz.accuracy}">${svg.seal}<strong>—</strong><span>${uz.fit}</span></div><div class="stage-tools"><button id="guide" class="chip small" aria-pressed="true">${uz.guide}</button><button id="slice" class="chip small" hidden>${uz.slice}</button><span id="turn" aria-hidden="true"></span></div></section><section id="panel"><div class="progress-row"><div id="steps" aria-hidden="true">${svg.piyola.repeat(5)}</div><div id="step"></div></div><button id="touchpad" aria-label="${uz.padCenter}" aria-describedby="cue"><svg id="pad-art" aria-hidden="true"></svg><span class="pad-left" aria-hidden="true">${uz.padNarrow}</span><span class="pad-right" aria-hidden="true">${uz.padWide}</span><span id="pad-hint" aria-hidden="true">${uz.padHold}</span></button><section id="results" hidden aria-live="polite"></section><footer><button id="speed" class="speed">${svg.dial}<span><b id="speed-name"></b><small id="speed-detail"></small></span></button><button id="finish" class="arch" disabled>${svg.arch}<span id="finish-label">${uz.finish}</span></button></footer><div id="hint" hidden>${uz.rehearsal}</div></section><dialog><button id="close" class="chip">${uz.back}</button><div class="eyebrow">${uz.all}</div><h2>${uz.choose}</h2><div id="tiles"></div></dialog><dialog id="section-dialog"><button id="close-slice" class="chip">${uz.back}</button><h2>${uz.slice}</h2><div id="section-art"></div><p id="section-note"></p></dialog></main>`;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const setFinish = (text: string) => {
  $("#finish-label").textContent = text;
};
const canvas = $<HTMLCanvasElement>("canvas"),
  studio = $("#studio"),
  touchpad = $<HTMLButtonElement>("#touchpad"),
  cue = $("#cue"),
  finish = $<HTMLButtonElement>("#finish"),
  results = $("#results"),
  dialog = $<HTMLDialogElement>("dialog");
let storage: Storage | undefined;
try {
  storage = localStorage;
} catch {}
const records = new Records(storage);
let sim = new Throwing(target);
let geometryRevision = -1;
let epoch = performance.now();
let shape = sim.shape(),
  opened = false,
  phase: "clay" | "firing" | "result" | "collapsed" = "clay",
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
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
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
scene.add(new THREE.HemisphereLight(0xfff0dc, 0x5a4030, 2.2));
// Warm afternoon light from the lattice window on the left of the backdrop.
const light = new THREE.DirectionalLight(0xffd9a8, 3.8);
light.position.set(-5, 6, 4);
scene.add(light);
const glaze = createGlaze();
const clay = new THREE.MeshStandardMaterial({
  color: 0xb97652,
  roughness: 0.83,
  metalness: 0,
  bumpMap: createRidges(),
  bumpScale: 0.008,
});
const footY = 0.08,
  segments = 48,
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
  for (let row = 0; row < rows; row++)
    for (let k = 0; k <= segments; k++) {
      const angle = (k / segments) * TAU;
      let r = 0,
        y = 0;
      if (row < N) {
        ({ r, y } = sim.surface(row / (N - 1), angle));
      } else if (row < 2 * N) {
        ({ r, y } = sim.surface((2 * N - 1 - row) / (N - 1), angle, true));
      } else if (row === 2 * N) {
        y = sim.base(Math.floor((k / segments) * SECTORS) % SECTORS);
      }
      const index = (row * (segments + 1) + k) * 3;
      vertices[index] = r * Math.cos(angle);
      vertices[index + 1] = y + footY;
      vertices[index + 2] = r * Math.sin(angle);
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
const wheelhead = new THREE.Group();
wheel.add(wheelhead);
// No bench mesh: the workshop backdrop provides the floor. A soft contact
// shadow grounds the wheel on the photographed floor.
const floorShadow = new THREE.Mesh(
  new THREE.CircleGeometry(2.4, 64),
  new THREE.MeshBasicMaterial({
    color: 0x1a0f08,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  }),
);
floorShadow.rotation.x = -Math.PI / 2;
floorShadow.position.y = -0.43;
scene.add(floorShadow);
// Wooden wheel head, like a Rishton kick wheel.
const wheelMat = new THREE.MeshStandardMaterial({
  color: 0x6b4a30,
  roughness: 0.86,
});
for (const [r, h, y] of [
  [1.9, 0.16, 0],
  [1.62, 0.13, -0.14],
  [0.65, 0.25, -0.3],
]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96), wheelMat);
  m.position.y = y;
  (y === 0 ? wheelhead : wheel).add(m);
}
for (const r of [1.48, 1.68, 1.82]) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(r, 0.007, 4, 96),
    new THREE.MeshBasicMaterial({ color: 0x8c6a47 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.085;
  wheelhead.add(ring);
}
const mark = new THREE.Mesh(
  new THREE.BoxGeometry(0.08, 0.004, 0.17),
  new THREE.MeshBasicMaterial({ color: 0xe0c39a }),
);
mark.position.set(1.65, 0.09, 0);
wheelhead.add(mark);
const speck = new THREE.Mesh(
  new THREE.SphereGeometry(0.025, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0x613b27 }),
);
pot.add(speck);
const weakSpot = new THREE.Mesh(
  new THREE.SphereGeometry(0.045, 10, 6),
  new THREE.MeshBasicMaterial({ color: 0xffac79, depthTest: false }),
);
weakSpot.renderOrder = 16;
pot.add(weakSpot);
const fixedGuide = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(1.15, 0.15, 0),
    new THREE.Vector3(1.15, 1.1, 0),
  ]),
  new THREE.LineBasicMaterial({ color: 0xd5c395 }),
);
scene.add(fixedGuide);
const grips = [-1, 1].map(() => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 6),
    new THREE.MeshBasicMaterial({ color: 0xffdf91, depthTest: false }),
  );
  m.renderOrder = 15;
  m.visible = false;
  scene.add(m);
  return m;
});
let guideShown = true,
  requestedSpeed = 2;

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
  shape = sim.shape();
  opened = sim.stage === "shape";
  updateGeometry();
  bottom.scale.setScalar(shape.radii[0]);
  $("#live strong").textContent = opened ? fmt(score(shape, target)) : "—";
}
const padHintEl = $("#pad-hint"),
  padArt = $<SVGSVGElement & HTMLElement>("#pad-art");
// Five real steps: centre, open, raise the wall, cut off (finish), fire.
function showStep(index: number) {
  const step = $("#step");
  const label = `${index + 1} / 5 · <em>${uz.steps[index]}</em>`;
  if (step.innerHTML !== label) step.innerHTML = label;
  document.querySelectorAll("#steps svg").forEach((icon, i) => {
    icon.setAttribute(
      "class",
      i < index ? "done" : i === index ? "current" : "",
    );
  });
}
let padDrawn = 0;
// Live half cross-section on the shaping pad: the real wall from the
// simulation, the target as Rishtan dots, and the two fingers.
function drawPad(time: number) {
  if (time - padDrawn < 80 || touchpad.hidden) return;
  padDrawn = time;
  const w = Math.max(120, touchpad.clientWidth),
    h = Math.max(80, touchpad.clientHeight);
  const x0 = 34,
    y0 = h - 16;
  const outer = Array.from({ length: N }, (_, i) =>
    sim.surface(i / (N - 1), 0),
  );
  const inner = Array.from({ length: N }, (_, i) =>
    sim.surface(i / (N - 1), 0, true),
  );
  const maxR = Math.max(0.6, ...target.radii, ...outer.map((p) => p.r));
  const maxH = Math.max(0.5, target.height, ...outer.map((p) => p.y));
  const k = Math.min((w - x0 - 28) / maxR, (h - 34) / maxH);
  const X = (r: number) => (x0 + r * k).toFixed(1),
    Y = (y: number) => (y0 - y * k).toFixed(1);
  const wall =
    `M${x0} ${y0} ` +
    outer.map((p) => `L${X(p.r)} ${Y(p.y)}`).join(" ") +
    " " +
    [...inner]
      .reverse()
      .map((p) => `L${X(p.r)} ${Y(p.y)}`)
      .join(" ") +
    ` L${x0} ${Y(inner[0].y)} Z`;
  const goal = target.radii
    .map(
      (r, i) => `${i ? "L" : "M"}${X(r)} ${Y((target.height * i) / (N - 1))}`,
    )
    .join(" ");
  let fingers = "";
  const hand = sim.hand;
  if (sim.stage === "shape") {
    const y = hand ? hand.y : Math.max(0.14, shape.height * 0.22);
    const t = clamp(y / Math.max(0.01, shape.height), 0, 1);
    const r = hand?.radius ?? shape.radii[Math.round(t * (N - 1))];
    const cls = hand ? "finger" : "finger resting";
    fingers = `<line class="finger-line" x1="${x0}" x2="${w - 10}" y1="${Y(y)}" y2="${Y(y)}"/><circle class="${cls}" cx="${(+X(r) - 13).toFixed(1)}" cy="${Y(y)}" r="10"/><circle class="${cls}" cx="${(+X(r) + 13).toFixed(1)}" cy="${Y(y)}" r="10"/>`;
  }
  padArt.setAttribute("viewBox", `0 0 ${w} ${h}`);
  padArt.innerHTML = `<line class="axis" x1="${x0}" x2="${x0}" y1="10" y2="${y0}"/><line class="floor" x1="${x0}" x2="${w - 10}" y1="${y0}" y2="${y0}"/><path class="wall" d="${wall}"/>${guideShown ? `<path class="goal" d="${goal}"/>` : ""}${fingers}`;
}
function coach() {
  if (phase !== "clay") return;
  const stageIndex = sim.stage === "center" ? 0 : sim.stage === "open" ? 1 : 2;
  const text =
    sim.stage === "center"
      ? uz.padCenter
      : sim.stage === "open"
        ? uz.padOpen
        : sim.warning
          ? sim.hand
            ? uz.thin
            : uz.bank
          : sim.rushed
            ? uz.rushed
            : gesture?.pad && gesture.mode === "pull" && gesture.dir
              ? {
                  up: uz.ustaUp,
                  wide: uz.ustaWide,
                  narrow: uz.ustaNarrow,
                }[gesture.dir]
              : uz.padPull;
  if (cue.textContent !== text) cue.textContent = text;
  showStep(stageIndex);
  const padHint =
    sim.stage !== "shape"
      ? uz.padHold
      : gesture?.pad && gesture.dir
        ? { up: uz.padRising, wide: uz.padWiden, narrow: uz.padNarrowing }[
            gesture.dir
          ]
        : uz.padSlide;
  if (padHintEl.textContent !== padHint) padHintEl.textContent = padHint;
  const progress = $<HTMLProgressElement>("#hold-progress");
  progress.value =
    sim.stage === "center"
      ? clamp(1 - sim.runout() / 0.075, 0, 1)
      : sim.stage === "open"
        ? sim.opening.reduce((a, b) => a + b, 0) / SECTORS
        : 1;
  progress.style.opacity = stageIndex === 2 ? "0" : "1";
  if (touchpad.getAttribute("aria-label") !== text)
    touchpad.setAttribute("aria-label", text);
  finish.disabled = !sim.canFinish;
  fixedGuide.visible = sim.stage === "center";
}
function resize() {
  cancelHand();
  band.visible = false;
  const w = Math.max(1, studio.clientWidth),
    h = Math.max(1, studio.clientHeight);
  renderer.setSize(w, h, false);
  viewSpan = Math.max(4.4, (3.5 * w) / h);
  if (phase === "collapsed")
    viewSpan = Math.max(
      viewSpan,
      2 *
        (Math.max(...sim.cells.flat().map((c) => c.r)) +
          Math.max(...sim.cells.map((_, j) => sim.height(j)))) +
        0.3,
    );
  camera.position.set(0, 5.55, 10);
  // Aim above the pot so the wheel sits low, on the floor of the backdrop.
  camera.lookAt(0, 1.95, 0);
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
  startY: number;
  side: number;
  mode: Hand["mode"];
  pad?: boolean;
  lastX?: number;
  lastY?: number;
  dir?: "up" | "wide" | "narrow";
  startHeight: number;
} = null;
function at() {
  return (performance.now() - epoch) / 1000;
}
function cancelHand() {
  const old = gesture;
  gesture = null;
  const surface = old?.pad ? touchpad : canvas;
  if (old && surface.hasPointerCapture(old.id))
    surface.releasePointerCapture(old.id);
  touchpad.classList.remove("pressed");
  sim.enqueue({ time: at(), hand: null });
  for (const grip of grips) grip.visible = false;
}
function sendHand(e: PointerEvent) {
  const g = gesture;
  if (!g) return;
  if (g.pad) {
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    // What the finger is doing, for Usta bobo and the pad hint.
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    g.dir =
      Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "wide"
          : "narrow"
        : dy < -6
          ? "up"
          : undefined;
    const input = thumbMotion({
      mode: g.mode,
      startY: g.startY,
      startHeight: g.startHeight,
      width: touchpad.clientWidth,
      height: touchpad.clientHeight,
      dx: e.clientX - g.x,
      dy: e.clientY - g.y,
    });
    sim.enqueue({
      time: at(),
      hand: {
        id:
          g.id +
          (g.mode === "center" ? 0 : g.mode === "open" ? 100000 : 200000),
        mode: g.mode,
        ...input,
        azimuth: 0,
      },
    });
    return;
  }
  const unit = project(0, 0).y - project(0, 1).y;
  const y = clamp(g.startY - (e.clientY - g.y) / unit, 0.05, 2.7);
  sim.enqueue({
    time: at(),
    hand: {
      id: g.id,
      mode: g.mode,
      y,
      offset: clamp(
        ((e.clientX - g.x) * g.side * viewSpan) / canvas.clientWidth,
        -0.35,
        0.35,
      ),
      azimuth: g.side > 0 ? 0 : Math.PI,
      radius:
        (Math.abs(e.clientX - project(0, 0).x) * viewSpan) / canvas.clientWidth,
    },
  });
}
canvas.addEventListener("pointerdown", (e) => {
  sound.unlock();
  if (phase !== "clay" || gesture || !e.isPrimary) return;
  const c = project(0, shape.height * 0.5);
  const side = e.clientX < c.x ? -1 : 1;
  let nearest = Infinity,
    t = 0.5;
  for (let i = 0; i < N; i++) {
    const p = project(side * shape.radii[i], (shape.height * i) / (N - 1));
    const distance = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (distance < nearest) {
      nearest = distance;
      t = i / (N - 1);
    }
  }
  const top = project(0, shape.height);
  if (sim.stage === "open") {
    if (Math.abs(e.clientX - top.x) > 65 || Math.abs(e.clientY - top.y) > 65)
      return;
    t = 1;
  } else if (nearest > 65) return;
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    startY: t * shape.height,
    startHeight: shape.height,
    side,
    mode:
      sim.stage === "center"
        ? "center"
        : sim.stage === "open"
          ? "open"
          : "pull",
  };
  canvas.setPointerCapture(e.pointerId);
  sendHand(e);
  e.preventDefault();
});
canvas.addEventListener("pointermove", (e) => {
  if (!gesture || gesture.id !== e.pointerId) return;
  const r = canvas.getBoundingClientRect();
  if (
    e.clientX < r.left - 24 ||
    e.clientX > r.right + 24 ||
    e.clientY < r.top - 24 ||
    e.clientY > r.bottom + 24
  ) {
    cancelHand();
    return;
  }
  sendHand(e);
});
for (const surface of [canvas, touchpad])
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    surface.addEventListener(event, (e) => {
      if ((e as PointerEvent).pointerId === gesture?.id) cancelHand();
    });
touchpad.addEventListener("pointerdown", (e) => {
  sound.unlock();
  if (phase !== "clay" || gesture || !e.isPrimary) return;
  gesture = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    startY: Math.max(0.14, shape.height * 0.22),
    startHeight: shape.height,
    side: 1,
    mode:
      sim.stage === "center"
        ? "center"
        : sim.stage === "open"
          ? "open"
          : "pull",
    pad: true,
  };
  touchpad.classList.add("pressed");
  touchpad.setPointerCapture(e.pointerId);
  sendHand(e);
  e.preventDefault();
});
touchpad.addEventListener("pointermove", (e) => {
  if (!gesture?.pad || gesture.id !== e.pointerId) return;
  const rect = touchpad.getBoundingClientRect();
  if (
    e.clientX < rect.left - 40 ||
    e.clientX > rect.right + 40 ||
    e.clientY < rect.top - 60 ||
    e.clientY > rect.bottom + 40
  ) {
    cancelHand();
    return;
  }
  sendHand(e);
  e.preventDefault();
});
window.addEventListener("blur", () => {
  cancelHand();
  sim.resetClock(at());
});
document.addEventListener("visibilitychange", () => {
  cancelHand();
  sim.resetClock(at());
});
// "Charx o‘zi": beginners never touch speed; the wheel stays at working
// speed. One tap switches to manual: slow → stop → working → back to auto.
let speedAuto = true;
function speedUI() {
  const button = $("#speed");
  $("#speed-name").textContent =
    `${uz.speedLabel} ${speedAuto ? uz.speedAuto : uz.speedManual}`;
  $("#speed-detail").textContent = speedAuto
    ? uz.speedAutoHint
    : [uz.speedStop, uz.speedSlow, uz.speedWorking][requestedSpeed];
  button.classList.toggle("manual", !speedAuto);
  button.dataset.speed = String(requestedSpeed);
}
$("#speed").onclick = () => {
  sound.unlock();
  let next: number;
  if (speedAuto) {
    speedAuto = false;
    next = 1;
  } else if (requestedSpeed === 1) next = 0;
  else if (requestedSpeed === 0) next = 2;
  else {
    speedAuto = true;
    next = 2;
  }
  requestedSpeed = next;
  sim.enqueue({ time: at(), hand: null, speed: next });
  speedUI();
};
speedUI();
$("#guide").onclick = () => {
  guideShown = !guideShown;
  guideGroup.visible = guideShown;
  $("#guide").setAttribute("aria-pressed", String(guideShown));
};
function sectionView() {
  const section = sim.section(),
    scale = Math.min(
      80,
      130 /
        Math.max(
          ...[...section.outer, ...section.oppositeOuter].map((p) =>
            Math.abs(p.r),
          ),
        ),
    ),
    base = 245;
  const path = (pts: { r: number; y: number }[], side: number) =>
    pts
      .map(
        (p, i) =>
          `${i ? "L" : "M"}${150 + side * p.r * scale},${base - p.y * scale}`,
      )
      .join(" ");
  const left =
      path(section.oppositeOuter, -1) +
      " " +
      path([...section.oppositeInner].reverse(), -1).replace("M", "L") +
      " Z",
    right =
      path(section.outer, 1) +
      " " +
      path([...section.inner].reverse(), 1).replace("M", "L") +
      " Z";
  const weak =
    section.outer[Math.round((section.weak.band / (BANDS - 1)) * (N - 1))];
  const floor = `M${150 - section.oppositeOuter[0].r * scale},${base} L${150 + section.outer[0].r * scale},${base} L${150 + section.inner[0].r * scale},${base - section.inner[0].y * scale} L${150 - section.oppositeInner[0].r * scale},${base - section.oppositeInner[0].y * scale} Z`;
  $("#section-art").innerHTML =
    `<svg viewBox="0 0 300 270" role="img" aria-label="${uz.weakBand}"><path d="${floor} ${left} ${right}" fill="#b97652" stroke="#ebcda2"/><line x1="${150 - weak.r * scale - 12}" x2="${150 + weak.r * scale + 12}" y1="${base - weak.y * scale}" y2="${base - weak.y * scale}" stroke="#f5a784" stroke-dasharray="4 3"/><circle cx="${150 + weak.r * scale}" cy="${base - weak.y * scale}" r="5" fill="#f5a784"/></svg>`;
  $("#section-note").textContent =
    uz.weakBand +
    " · " +
    (section.weak.thickness * 100).toFixed(1) +
    " " +
    uz.workshopUnits;
  const d = $<HTMLDialogElement>("#section-dialog");
  if (d.showModal) d.showModal();
  else d.setAttribute("open", "");
}
$("#slice").onclick = sectionView;
$("#close-slice").onclick = () => {
  const d = $<HTMLDialogElement>("#section-dialog");
  if (d.close) d.close();
  else d.removeAttribute("open");
};
function collapsed() {
  phase = "collapsed";
  touchpad.hidden = true;
  cancelHand();
  guideMaterial.opacity = 0;
  finish.disabled = false;
  setFinish(uz.retry);
  $("#slice").hidden = false;
  cue.textContent = sim.failure!.band < 5 ? uz.collapseBase : uz.collapseWall;
  results.innerHTML = `<p>${cue.textContent}</p>`;
  results.hidden = false;
  $("#hint").hidden = true;
  resize();
}
function retry() {
  clearTimeout(timer);
  phase = "clay";
  touchpad.hidden = false;
  opened = false;
  sim = new Throwing(target);
  geometryRevision = -1;
  requestedSpeed = 2;
  epoch = performance.now();
  shape = sim.shape();
  $("#slice").hidden = true;
  speedAuto = true;
  speedUI();
  gesture = null;
  band.visible = false;
  clay.color.set(0xb97652);
  clay.map = null;
  clay.needsUpdate = true;
  clay.roughness = 0.83;
  guideMaterial.opacity = 0.8;
  results.hidden = true;
  $("#hint").hidden = false;
  setFinish(uz.finish);
  finish.disabled = true;
  cue.textContent = uz.padCenter;
  showStep(0);
  refresh();
  resize();
}
finish.onclick = () => {
  if (phase === "result" || phase === "collapsed") {
    retry();
    return;
  }
  if (!sim.canFinish || phase !== "clay") return;
  cancelHand();
  shape = sim.shape();
  phase = "firing";
  showStep(3);
  touchpad.hidden = true;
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
      $("#slice").hidden = false;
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
      setFinish(uz.retry);
      showStep(4);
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
  cancelHand();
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
  $("#model-name").textContent = target.name;
  updateGuide();
  bestUI();
  closeCollection();
  retry();
};
// Background sound: birdsong or an original dutor tune, chosen by the player.
// Browsers only allow audio after a tap, so nothing plays on load.
function musicUI() {
  const name = uz.musicTracks[ambience.track];
  $("#music span").textContent = name;
  $("#music").setAttribute("aria-label", `${uz.music}: ${name}`);
}
$("#music").onclick = () => {
  sound.unlock();
  ambience.cycle();
  musicUI();
};
musicUI();
// A remembered track can only start after the first touch or click.
document.addEventListener("pointerdown", () => ambience.resume(), {
  once: true,
});
$("#sound").onclick = () => {
  sound.unlock();
  sound.muted = !sound.muted;
  ambience.muted = sound.muted;
  $("#sound").setAttribute("aria-label", sound.muted ? uz.unmute : uz.mute);
  $("#sound").setAttribute("aria-pressed", String(sound.muted));
};
refresh();
resize();
let last = 0,
  firstFrame = true,
  lastScore = 0;
renderer.setAnimationLoop((time) => {
  if (document.hidden) {
    sim.resetClock(at());
    return;
  }
  if (phase === "clay" || phase === "collapsed") {
    if (!dialog.open && !$<HTMLDialogElement>("#section-dialog").open)
      sim.advanceTo(Math.max(0, (time - epoch) / 1000 - 0.06));
    else sim.resetClock(at());
    if (sim.revision !== geometryRevision) {
      updateGeometry();
      geometryRevision = sim.revision;
    }
    if (time - lastScore > 180) {
      shape = sim.shape();
      $("#live strong").textContent =
        sim.stage === "shape" ? fmt(score(shape, target)) : "—";
      lastScore = time;
    }
    if (sim.stage === "collapsed" && phase === "clay") collapsed();
    if (gesture?.pad && gesture.mode === "center" && sim.stage === "open") {
      gesture.mode = "open";
      gesture.startHeight = shape.height;
      sim.enqueue({
        time: at(),
        hand: {
          id: gesture.id + 100000,
          mode: "open",
          y: shape.height,
          offset: 0.16,
          azimuth: 0,
        },
      });
    } else if (
      gesture?.pad &&
      gesture.mode === "open" &&
      sim.stage === "shape"
    ) {
      gesture.mode = "pull";
      gesture.x = gesture.lastX ?? gesture.x;
      gesture.y = gesture.lastY ?? gesture.y;
      gesture.startY = Math.max(0.14, shape.height * 0.22);
      gesture.startHeight = shape.height;
      sim.enqueue({
        time: at(),
        hand: {
          id: gesture.id + 200000,
          mode: "pull",
          y: gesture.startY,
          offset: 0,
          azimuth: 0,
        },
      });
    }
    coach();
  }
  drawPad(time);
  wheelhead.rotation.y = reducedMotion.matches ? 0 : -sim.angle;
  pot.rotation.y = reducedMotion.matches ? 0 : -sim.angle;
  const dot = sim.surface(0.63, 0.4);
  speck.position.set(
    (dot.r + 0.01) * Math.cos(0.4),
    footY + dot.y,
    (dot.r + 0.01) * Math.sin(0.4),
  );
  const weakness = sim.failure ?? sim.warning;
  weakSpot.visible = !!weakness;
  if (weakness) {
    const a = (weakness.sector / SECTORS) * TAU,
      p = sim.surface(weakness.band / (BANDS - 1), a);
    weakSpot.position.set(
      (p.r + 0.012) * Math.cos(a),
      footY + p.y,
      (p.r + 0.012) * Math.sin(a),
    );
  }
  const hand = sim.hand;
  for (let i = 0; i < grips.length; i++) {
    grips[i].visible = !!hand && phase === "clay";
    if (hand) {
      const side = Math.cos(hand.azimuth) > 0 ? 1 : -1;
      const r =
        shape.radii[Math.round(clamp(hand.y / shape.height, 0, 1) * (N - 1))];
      grips[i].position.set(
        side * ((hand.radius ?? r) + (i === 0 ? -0.07 : 0.07)),
        footY + hand.y,
        0.03,
      );
    }
  }
  $("#turn").textContent =
    Math.round((sim.speed / TAU) * 60) +
    " " +
    uz.rpm +
    " · " +
    Math.floor(sim.angle / TAU) +
    " " +
    uz.turns;
  if (phase === "clay") sound.wheel(sim.angle, sim.speed, !!hand);
  last = time;
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    window.dispatchEvent(new window.CustomEvent("kulol:ready"));
  }
});
