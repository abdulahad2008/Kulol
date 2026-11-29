# Wheel-throwing upgrade · verification

## What changed

Direct profile dragging and global rim stretching were removed from the game input path. Pointer events enqueue a world-space grip; elapsed-time wheel contact deforms passing sectors. Speed ramps, clay rotation, wheelhead/smear, clay speck, contact exposure and sound share one angle. The tray and bench stay still. Centering must reduce runout, opening proceeds sector by sector, and a continuous pull draws material upward and thins locally. Outward/inward offsets shape the wall; downward motion can compress it locally.

The clay has 16 horizontal bands and 24 angular sectors. Each cell retains mass; opening and shaping solve its inner radius from annular-wedge volume. Family amounts (workshop volume units) are piyola 1.05, kosa 1.50, lagan 1.05, jars 1.30, vases 1.10, bottles 1.20. Retries are deterministic. Floor thickness is at least .10. Healthy target material is checked against an .08 wall allowance, target envelope volume and workshop bounds for all 24 profiles. This is a material-budget check, not proof that a human can precisely match all 24 with these gestures.

Rushed pulls produce local height variation. A light, controlled pass relaxes variation when there is sufficient thickness. Support stress uses actual local thickness, material above and radial overhang. Sustained overstress accumulates a warning interval before collapse; marginal sag can settle after release without returning missing material. A representative forceful test warned for approximately 6.2 seconds before collapse (8.2 seconds including the final two-second settling observation). The minimum sustained interval is 2.5 seconds. Swipe counts, attempt counts, wheel speed alone and shape score are not failure inputs.

The same `surface()` function produces mesh vertices and Kesim, including the folded hinge. Kesim displays the weakest sector and its actual opposite sector, marks the failed support and includes the solid base. Folded vertices settle onto the wheel plane. Mass bookkeeping remains conserved; the terminal fold is a geometric approximation, not a volumetric soft-body/contact solver.

## Checks run

Before editing, the old normal-entry handler suite completed representative rounds. Browser inventory again reported **“The browser access host is unavailable”**. No interactive browser or real-device run was possible.

`npm test`: 19 passing test groups:

- Existing silhouette scorer, perfect-tolerance boundaries, stable target IDs, record precision/isolation, bad/unavailable storage and audio gating/mute.
- Actual runout-driven centering; stopped-wheel contact remains local while a full turn works the circumference.
- Quick flick versus steady climb produce different geometry and traces. In the diagnostic run a small rim variation decreased from .07163 to .05521 units under controlled passes.
- Exact cell material and annular-wedge volume accounting, positive heights and floor minimum across representative families.
- Sound but poorly matching clay can finish; unattended sound clay survives spinning.
- Forceful repeated work warns then folds at the support; equal-duration gentle work survives. Fold location, cross-section and cause data agree.
- Timestamped traces at **30, 60 and 7 FPS** produce identical geometry and score in the deterministic harness. Frame-rate tolerance: exact equality for those traces.
- **30 and 120 Hz** linearly sampled input traces agree within **1e-9** workshop units, with the same one-decimal score.
- Angle-independent scoring, all-target material bounds and release without material restoration.

`npm run test:interaction`: actual production entry/event handlers in Happy DOM, real Three math/geometry, stub WebGL renderer. Tested center/open/pull/finish, the same geometry after firing, Kesim, one-tap retry, cancellation, ignored secondary touch, background return, speed/coasting, guide toggle, 360/390 CSS-pixel resize handlers, collapse without a record write and records after application reload.

Representative handler-driven completed attempts (not direct shape assignment):

| Target | Accuracy |
|---|---:|
| Piyola | 68.3% |
| Deep kosa | 47.0% |
| Shallow lagan | 64.6% |
| Narrow-neck vase | 73.9% |

These establish completed, structurally sound rounds through the new controls, not perfect-match reachability. Separate deterministic diagnostic sequences produced a 78.9% sturdy bowl and an 81.2% recovered piece.

One Windows-host CPU run measured 3,000 simulated frames including geometry and DOM updates: approximately **4.42 ms median / 5.17 ms p95**, with the GPU stubbed. This is **not rendered FPS or a phone benchmark**. Mesh buffers are retained; unchanged geometry is not rebuilt during idle spin. Mobile DPR remains 1, radial tessellation is 48, and the simulation has 384 cells.

`npm run test:startup` passes loading, module/runtime failure, retry and first-frame dismissal checks. TypeScript/Vite production build passes. The same LAN production server serves the new `dist/` without changing the record origin.

CPU geometry diagnostics were visually inspected and corrected for folds extending below the wheel and mirrored cross-sections. The image is explicitly labeled as a CPU projection, not a browser screenshot.

## Remaining verification limits

- No Safari/Android phone or browser screenshot/layout inspection. The 360/390 tests validate resize/projection handlers, not CSS painting, safe-area appearance or native touch behavior.
- No real GPU frame-time measurement. The required midrange-phone 30 FPS floor remains unverified.
- No human beginner or experienced-potter playtest. Gesture feel, coaching clarity, exact-target fairness, sound quality and the educational usefulness need those checks.
- The simulation is deliberately approximate: band/sector interpolation, fixed family material, automatic lubrication and a geometric fold. It cannot reproduce resistance, pressure, coordination or actual clay rheology.

## Phone / human playtest checklist

1. Open the same `http://10.1.20.207:5173` origin with the computer awake. Hold the pad below the wheel until the clay centers and opens, then slide slowly upward without lifting. Check that instructions remain readable and a short stroke gives controllable movement. Lift and repeat for another pass.
2. Hide Namuna and mute sound. Confirm wheel speed, the travelling clay mark, and a returning uneven lip are readable. Compare stopped contact with a full turn. Try reduced motion and its steady readout.
3. Finish a sturdy piyola. Retry, make a small wobble, then try a controlled pass. Retry again and deliberately overload the lower support; release on the warning once, then persist on another run to see the fold.
4. Before Kesim, ask a potter to point to the weak area. Compare their prediction to the actual marked section. Do not report this as completed until a person does it.
5. Play a broad platter and a narrow-neck form; check all collection controls, touch cancellation, app background/return, refresh records and 360/390-pixel layouts.
6. Measure continuous-drag FPS on a representative midrange phone. Require >=30 FPS before declaring the upgrade device-verified.

## Thumb-control usability repair

The user confirmed the phone connection works, then reported that holding the middle of the screen obscured text and made control difficult. The default interaction now uses a separate, large pad below the wheel. Instructions occupy a fixed-height panel above it; accuracy and guide controls are outside the canvas. One continuous hold centers and opens, then transitions to shaping without requiring a precisely placed second touch. Short upward strokes move the paired grip up the wall. Left/right shaping has an eight-pixel dead zone and bounded force. Direct clay contact remains available. Physics, scoring, target IDs and records are unchanged.

The actual-entry Happy DOM test completed continuous pad hold, opening, an upward pull, cancellation, finish and one-tap retry. It verifies text is outside the touch surface. Existing representative rounds, collapse, section, record reload, secondary touch and resize-handler checks also pass. Three mapper tests cover tremor, bounded horizontal force, short upward travel and stationary preparation. These are automated handler/math checks, not browser layout or phone touch verification. The revised controls still need the user's phone check; no successful human test of this revision is claimed.
