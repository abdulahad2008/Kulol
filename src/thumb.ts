import { clamp } from "./core";
import type { Hand } from "./throwing";
export type ThumbMotion = {
  mode: Hand["mode"];
  startY: number;
  startHeight: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
};
// A remote grip: large target, tremor dead zone and bounded shaping force.
// This only maps the thumb; all clay changes still go through rotating contact.
export function thumbMotion(p: ThumbMotion) {
  if (p.mode === "center") return { y: p.startY, offset: 0 };
  if (p.mode === "open")
    return {
      y: p.startHeight,
      offset: clamp(
        0.16 + (Math.abs(p.dx) / Math.max(1, p.width)) * 0.2,
        0.16,
        0.24,
      ),
    };
  const horizontal =
    Math.abs(p.dx) <= 8 ? 0 : Math.sign(p.dx) * (Math.abs(p.dx) - 8);
  return {
    y: clamp(
      p.startY -
        (p.dy / Math.max(70, p.height - 24)) *
          Math.max(0.65, p.startHeight) *
          1.15,
      0.05,
      2.7,
    ),
    offset: clamp((horizontal / Math.max(1, p.width)) * 0.65, -0.14, 0.14),
  };
}
