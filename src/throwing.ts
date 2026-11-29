import { clamp, N, type Model, type Shape } from "./core";
export const TAU = Math.PI * 2,
  BANDS = 16,
  SECTORS = 24;
export const tuning = {
  step: 1 / 120,
  speeds: [0, 1.6, 4.2],
  ramp: 2.4,
  contactWidth: 0.24,
  centerTolerance: 0.018,
  warningSeconds: 2.5,
  baseMin: 0.1,
  maxHeight: 2.6,
  minRadius: 0.22,
  maxRadius: 1.65,
};
export type Stage = "center" | "open" | "shape" | "collapsed";
export type Hand = {
  id: number;
  mode: "center" | "open" | "pull";
  y: number;
  offset: number;
  azimuth: number;
  radius?: number;
};
export type InputSample = { time: number; hand: Hand | null; speed?: number };
export type Cell = {
  r: number;
  h: number;
  mass: number;
  strain: number;
  held: number;
};
export type Weakness = {
  band: number;
  sector: number;
  thickness: number;
  stress: number;
  load: number;
  overhang: number;
};
const delta = (a: number, b: number) =>
  Math.atan2(Math.sin(a - b), Math.cos(a - b));
export class Throwing {
  revision = 0;
  stage: Stage = "center";
  angle = 0;
  speed = 4.2;
  speedMode = 2;
  time = 0;
  opening = new Float64Array(SECTORS);
  cells: Cell[][] = [];
  baseMass: number;
  initialVolume: number;
  fold = 0;
  failure: Weakness | null = null;
  warning: Weakness | null = null;
  weakest: Weakness = {
    band: 0,
    sector: 0,
    thickness: 1,
    stress: 0,
    load: 0,
    overhang: 0,
  };
  rushed = false;
  private rushedPeak = 0;
  hand: Hand | null = null;
  private events: InputSample[] = [];
  private lastHand: Hand | null = null;
  constructor(public target: Model) {
    const volumes = [1.05, 1.5, 1.05, 1.3, 1.1, 1.2],
      floorVolumes = [0.23, 0.23, 0.3, 0.23, 0.23, 0.23];
    this.initialVolume = volumes[target.family];
    this.baseMass = floorVolumes[target.family] / SECTORS;
    const height =
      target.family === 2 ? 0.28 : target.family >= 4 ? 0.66 : 0.48;
    const nominal = Math.sqrt(
      (this.initialVolume - floorVolumes[target.family]) / (Math.PI * height),
    );
    for (let j = 0; j < SECTORS; j++) {
      const col: Cell[] = [];
      for (let i = 0; i < BANDS; i++) {
        const mass =
          (this.initialVolume - floorVolumes[target.family]) /
          (BANDS * SECTORS);
        const r =
          nominal * (0.98 + 0.025 * Math.sin((i / BANDS) * Math.PI)) +
          0.075 * Math.cos((j / SECTORS) * TAU);
        col.push({
          r,
          h: (2 * mass) / ((TAU / SECTORS) * r * r),
          mass,
          strain: 0,
          held: 0,
        });
      }
      this.cells.push(col);
    }
    for (const col of this.cells) {
      col[0].r = Math.min(
        col[0].r,
        Math.sqrt((2 * this.baseMass) / ((TAU / SECTORS) * tuning.baseMin)),
      );
      col[0].h = (2 * col[0].mass) / ((TAU / SECTORS) * col[0].r ** 2);
    }
    this.inspect();
  }
  enqueue(sample: InputSample) {
    this.events.push({
      ...sample,
      hand: sample.hand ? { ...sample.hand } : null,
    });
  }
  resetClock(time: number) {
    this.time = time;
    this.events = [];
    this.hand = null;
    this.lastHand = null;
  }
  private sample(time: number): Hand | null {
    while (this.events.length > 1 && this.events[1].time <= time) {
      const old = this.events.shift()!;
      if (old.speed !== undefined) this.speedMode = old.speed;
    }
    const a = this.events[0];
    if (!a || a.time > time) return null;
    if (a.speed !== undefined) {
      this.speedMode = a.speed;
      a.speed = undefined;
    }
    const b = this.events[1];
    if (a.hand && b?.hand && a.hand.id === b.hand.id && b.time > a.time) {
      const f = clamp((time - a.time) / (b.time - a.time), 0, 1);
      return {
        ...a.hand,
        y: a.hand.y + (b.hand.y - a.hand.y) * f,
        offset: a.hand.offset + (b.hand.offset - a.hand.offset) * f,
        radius:
          a.hand.radius === undefined
            ? undefined
            : a.hand.radius +
              ((b.hand.radius ?? a.hand.radius) - a.hand.radius) * f,
      };
    }
    return a.hand;
  }
  advanceTo(time: number) {
    while (this.time + tuning.step <= time + 1e-9) {
      const hand = this.sample(this.time + tuning.step * 0.5);
      this.step(tuning.step, hand);
      this.time += tuning.step;
    }
  }
  volume() {
    return (
      this.baseMass * SECTORS +
      this.cells.flat().reduce((sum, c) => sum + c.mass, 0)
    );
  }
  base(j: number) {
    return (2 * this.baseMass) / ((TAU / SECTORS) * this.cells[j][0].r ** 2);
  }
  height(j: number) {
    return this.base(j) + this.cells[j].reduce((s, c) => s + c.h, 0);
  }
  inner(j: number, i: number) {
    const c = this.cells[j][i];
    return Math.sqrt(
      Math.max(0, c.r * c.r - (2 * c.mass) / ((TAU / SECTORS) * c.h)),
    );
  }
  thickness(j: number, i: number) {
    return this.cells[j][i].r - this.inner(j, i);
  }
  runout() {
    let max = 0;
    for (let i = 0; i < BANDS; i++) {
      const mean = this.cells.reduce((s, c) => s + c[i].r, 0) / SECTORS;
      for (const c of this.cells) max = Math.max(max, Math.abs(c[i].r - mean));
    }
    return max;
  }
  get canFinish() {
    return this.stage === "shape" && this.opening.every((v) => v > 0.9);
  }
  step(dt: number, hand: Hand | null) {
    if (hand || this.warning || (this.stage === "collapsed" && this.fold < 1))
      this.revision++;
    const wanted =
      tuning.speeds[this.stage === "collapsed" ? 0 : this.speedMode];
    const old = this.angle;
    this.speed += clamp(
      wanted - this.speed,
      -tuning.ramp * dt,
      tuning.ramp * dt,
    );
    this.angle += this.speed * dt;
    this.hand = hand;
    if (this.stage === "collapsed") {
      this.fold = Math.min(1, this.fold + dt * 0.65);
      this.lastHand = null;
      return;
    }
    const same = hand && this.lastHand && hand.id === this.lastHand.id;
    const velocity = same ? (hand.y - this.lastHand!.y) / dt : 0;
    const movement = same
      ? Math.abs(hand.offset - this.lastHand!.offset) / dt
      : 0;
    const angularTravel = this.angle - old;
    if (hand) {
      for (let j = 0; j < SECTORS; j++) {
        const sector = (j / SECTORS) * TAU;
        const distance = delta(sector, hand.azimuth - (old + this.angle) * 0.5);
        const angular = Math.exp(-0.5 * (distance / tuning.contactWidth) ** 2);
        if (angular < 0.002) continue;
        const exposure =
          (angular * (Math.abs(angularTravel) + dt * 0.12)) /
          (2 * tuning.contactWidth);
        if (hand.mode === "center" && this.stage === "center") {
          const steady = 1 / (1 + Math.abs(velocity) * 6 + movement * 6);
          for (let i = 0; i < BANDS; i++) {
            const mean = this.cells.reduce((s, c) => s + c[i].r, 0) / SECTORS,
              c = this.cells[j][i];
            c.r += (mean - c.r) * (1 - Math.exp(-0.7 * exposure * steady));
            c.h = (2 * c.mass) / ((TAU / SECTORS) * c.r * c.r);
          }
        } else if (hand.mode === "open" && this.stage === "open") {
          const amount =
            exposure * (0.18 + clamp(Math.abs(hand.offset), 0, 0.35) * 0.7);
          const before = this.opening[j];
          this.opening[j] = Math.min(1, before + amount);
          for (let i = 0; i < BANDS; i++) {
            const c = this.cells[j][i],
              solid = (2 * c.mass) / ((TAU / SECTORS) * c.h),
              inner = Math.sqrt(solid) * 0.72 * this.opening[j];
            c.r = Math.sqrt(solid + inner * inner);
            if (i === 0)
              c.r = Math.min(
                c.r,
                Math.sqrt(
                  (2 * this.baseMass) / ((TAU / SECTORS) * tuning.baseMin),
                ),
              );
          }
        } else if (hand.mode === "pull" && this.stage === "shape") {
          let y = this.base(j);
          const height = this.height(j);
          for (let i = 0; i < BANDS; i++) {
            const c = this.cells[j][i],
              center = y + c.h * 0.5;
            y += c.h;
            const bandWeight = Math.exp(
              -0.5 * ((hand.y - center) / Math.max(0.07, height * 0.1)) ** 2,
            );
            const work = exposure * bandWeight;
            if (work < 1e-5) continue;
            const force = clamp(hand.offset / 0.18, -1, 1),
              up =
                clamp(velocity, 0, 0.6) /
                (1 + Math.max(0, velocity - 0.35) * 4);
            const previousHeight = c.h,
              previousTotal = this.height(j);
            // Stretch only contacted sectors. Their upper nodes rise because this band elongates.
            c.h *= Math.exp((up * 1.9 + clamp(velocity, -0.4, 0) * 1.1) * work);
            c.h = Math.max(0.003, c.h);
            c.h = Math.min(
              c.h,
              previousHeight + Math.max(0, tuning.maxHeight - previousTotal),
            );
            // Finite material moves up; repeated strong work depletes a supporting band.
            if (i < BANDS - 1) {
              const transfer =
                c.mass *
                Math.min(
                  0.25,
                  work * (Math.abs(force) ** 2 * 0.1 + up * 0.018),
                );
              c.mass -= transfer;
              this.cells[j][i + 1].mass += transfer;
            }
            const minR = Math.max(
              tuning.minRadius,
              i === 0
                ? Math.sqrt(
                    (2 * this.baseMass) /
                      ((TAU / SECTORS) *
                        Math.max(
                          0.1,
                          tuning.maxHeight -
                            this.cells[j].reduce((v, c) => v + c.h, 0),
                        )),
                  )
                : 0,
              Math.sqrt((2 * c.mass) / ((TAU / SECTORS) * c.h) + 0.025 ** 2),
            );
            const maxR =
              i === 0
                ? Math.min(
                    tuning.maxRadius,
                    Math.sqrt(
                      (2 * this.baseMass) / ((TAU / SECTORS) * tuning.baseMin),
                    ),
                  )
                : tuning.maxRadius;
            c.r = clamp(c.r + force * work * 0.065, minR, maxR);
            // A slow, light pass redistributes height circumferentially without restoring lost clay.
            if (
              Math.abs(force) < 0.45 &&
              velocity >= 0 &&
              velocity < 0.3 &&
              this.thickness(j, i) > 0.045
            ) {
              const average =
                this.cells.reduce((sum, col) => sum + col[i].h, 0) / SECTORS;
              c.h += (average - c.h) * Math.min(0.2, work * 0.7);
            }
            if (velocity > 0.75) {
              this.rushed = true;
            }
          }
        }
      }
    }
    if (this.stage === "center" && this.runout() < tuning.centerTolerance)
      this.stage = "open";
    if (this.stage === "open" && this.opening.every((v) => v > 0.96))
      this.stage = "shape";
    if (this.stage === "shape") {
      if (velocity > 0.75)
        this.rushedPeak = Math.max(this.rushedPeak, this.rimVariation());
      for (const col of this.cells)
        for (let i = 0; i < col.length; i++) {
          const c = col[i];
          const maximum =
            i === 0
              ? Math.min(
                  tuning.maxRadius,
                  Math.sqrt(
                    (2 * this.baseMass) / ((TAU / SECTORS) * tuning.baseMin),
                  ),
                )
              : tuning.maxRadius;
          const minimum = Math.sqrt(
            (2 * c.mass) / ((TAU / SECTORS) * c.h) + 0.025 ** 2,
          );
          if (c.r < minimum) c.r = minimum;
          if (c.r > maximum) {
            c.r = maximum;
            c.h = Math.max(
              c.h,
              (2 * c.mass) / ((TAU / SECTORS) * (c.r * c.r - 0.025 ** 2)),
            );
          }
        }
      if (
        hand?.mode === "pull" &&
        Math.abs(hand.offset) < 0.08 &&
        velocity >= 0 &&
        velocity < 0.3 &&
        this.rimVariation() < Math.max(0.035, this.rushedPeak * 0.8)
      )
        this.rushed = false;
    }
    this.inspect();
    if (this.stage === "shape") {
      for (let j = 0; j < SECTORS; j++)
        for (let i = 0; i < BANDS - 1; i++) {
          const c = this.cells[j][i],
            risk = this.risk(j, i);
          const active = hand?.mode === "pull" && Math.abs(hand.offset) > 0.06;
          if (risk.stress > 1) {
            const loading = active || risk.stress > 2.8;
            if (loading) {
              c.strain += dt * Math.min(2, risk.stress - 1) * 0.5;
              c.held += dt;
            } else {
              c.strain = Math.max(0, c.strain - dt * 0.3);
              c.held = Math.max(0, c.held - dt);
            }
          } else {
            c.strain = Math.max(0, c.strain - dt * 0.5);
            c.held = 0;
          }
          if (c.strain > 1.1 && c.held >= tuning.warningSeconds) {
            this.failure = risk;
            this.stage = "collapsed";
            this.hand = null;
            this.fold = 0.02;
            return;
          }
        }
    }
    this.lastHand = hand ? { ...hand } : null;
  }
  risk(j: number, i: number): Weakness {
    const c = this.cells[j][i],
      above = this.cells[j].slice(i + 1),
      load = above.reduce((s, b) => s + b.mass, 0),
      overhang = Math.max(0, ...above.map((b) => b.r - c.r)),
      thickness = this.thickness(j, i);
    const critical =
      0.018 +
      0.035 * (load / (this.initialVolume / SECTORS)) * (1 + overhang * 2.2);
    return {
      band: i,
      sector: j,
      thickness,
      load,
      overhang,
      stress: (critical / Math.max(0.002, thickness)) ** 2,
    };
  }
  inspect() {
    let weakest = this.risk(0, 0);
    for (let j = 0; j < SECTORS; j++)
      for (let i = 0; i < BANDS - 1; i++) {
        const risk = this.risk(j, i);
        if (risk.stress > weakest.stress) weakest = risk;
      }
    this.weakest = weakest;
    this.warning =
      this.stage === "shape" && weakest.stress > 1 ? weakest : null;
  }
  // Both mesh and Kesim consume this same deformed section, including the fold hinge.
  surface(t: number, angle: number, inside = false) {
    const jf = ((((angle % TAU) + TAU) % TAU) / TAU) * SECTORS,
      j = Math.floor(jf) % SECTORS,
      k = (j + 1) % SECTORS,
      f = jf - Math.floor(jf);
    const one = (sector: number) => {
      const p = clamp(t, 0, 1) * (BANDS - 1),
        i = Math.floor(p),
        next = Math.min(BANDS - 1, i + 1),
        u = p - i;
      const c = this.cells[sector];
      let r =
        (inside ? this.inner(sector, i) : c[i].r) * (1 - u) +
        (inside ? this.inner(sector, next) : c[next].r) * u;
      const H = this.height(sector),
        base = this.base(sector);
      let y = base;
      for (let n = 0; n < i; n++) y += c[n].h;
      y += c[i].h * u;
      if (t === 1) y = H;
      if (t === 0 && !inside) y = 0;
      const weak = this.failure ?? this.warning;
      if (weak) {
        let hinge = this.base(sector);
        for (let n = 0; n <= weak.band; n++) hinge += c[n].h;
        if (y > hinge) {
          const w =
            0.2 +
            0.8 *
              Math.exp(
                -0.5 *
                  (delta(angle, (weak.sector / SECTORS) * TAU) / 0.65) ** 2,
              );
          const bend =
            w *
            (this.failure
              ? this.fold * 1.95
              : Math.min(0.25, c[weak.band].strain * 0.15));
          const dy = y - hinge,
            dr = r - c[weak.band].r;
          r = c[weak.band].r + dr * Math.cos(bend) + dy * Math.sin(bend);
          y = hinge + dy * Math.cos(bend) - dr * Math.sin(bend);
        }
      }
      return { r: Math.max(0, r), y: Math.max(0, y) };
    };
    const a = one(j),
      b = one(k);
    return { r: a.r + (b.r - a.r) * f, y: a.y + (b.y - a.y) * f };
  }
  rimVariation() {
    const heights = this.cells.map((_, j) => this.height(j));
    return Math.max(...heights) - Math.min(...heights);
  }
  shape(): Shape {
    const heights = this.cells.map((_, j) => this.height(j)),
      height = Math.max(...heights);
    const columns = this.cells.map((_, j) =>
      Array.from({ length: BANDS + 1 }, (_, i) =>
        this.surface(i / BANDS, (j / SECTORS) * TAU),
      ),
    );
    const radii = Array.from({ length: N }, (_, n) => {
      const y = (n / (N - 1)) * height;
      let sum = 0;
      for (let j = 0; j < SECTORS; j++) {
        if (y > heights[j] + 1e-7) continue;
        const points = columns[j];
        let r = points[0].r;
        for (let i = 1; i < points.length; i++)
          if (y >= points[i - 1].y && y <= points[i].y) {
            const f =
              (y - points[i - 1].y) /
              Math.max(1e-6, points[i].y - points[i - 1].y);
            r = points[i - 1].r + (points[i].r - points[i - 1].r) * f;
            break;
          }
        sum += r;
      }
      return sum / SECTORS;
    });
    return { height, radii };
  }
  section() {
    const w = this.failure ?? this.weakest;
    const angle = (w.sector / SECTORS) * TAU;
    return {
      weak: w,
      oppositeOuter: Array.from({ length: N }, (_, i) =>
        this.surface(i / (N - 1), angle + Math.PI),
      ),
      oppositeInner: Array.from({ length: N }, (_, i) =>
        this.surface(i / (N - 1), angle + Math.PI, true),
      ),
      outer: Array.from({ length: N }, (_, i) =>
        this.surface(i / (N - 1), angle),
      ),
      inner: Array.from({ length: N }, (_, i) =>
        this.surface(i / (N - 1), angle, true),
      ),
    };
  }
}
