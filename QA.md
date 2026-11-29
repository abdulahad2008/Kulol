Current mechanics and results: [wheel-throwing QA](docs/WHEEL_QA.md). The report below describes the earlier silhouette-dragging edition.

# QA report — 28 November 2026

## Implemented

- 24 distinct selectable targets in six families, with original smooth profiles and shared thumbnails/outlines/scoring data.
- Hollow outer/inner surfaces, lip, floor and solid foot; geometry buffers retained during drags; 64 radial segments and capped 1.75 pixel ratio.
- Side-anchored width edits, locked rim-height intent, visible affected band, cancellation and interruption handling.
- Target-specific silhouette score and corrections, exact one-decimal records, first result/new best/worse result distinctions.
- Warm studio bench, terracotta shaping, ivory/cobalt/turquoise original plant ornament on the player's actual mesh, exposed foot, subtle ridges, sound and immediate mute, reduced-motion behavior.
- Responsive portrait/landscape rules, safe-area padding, scrollable collection and stationary sculpting canvas; static build and notices.

## Checks actually run

`npm test`: nine passing groups. Exact copies of all 24 score 100; smaller copies, wrong height, rim/neck/shoulder errors receive partial scores; single-error correction improves monotonically; both sides of positive and negative height/radius tolerance boundaries pass. All IDs/profiles are unique and within limits. All 24 can reach at least 99% through repeated Gaussian brush operations. Strict record updates, separate targets, reload, corrupt/unavailable storage, audio gating and immediate mute are covered.

`npm run test:interaction`: Happy DOM, real Three.js geometry/math, stub WebGL renderer. This dispatches pointer events through the actual application handlers and clicks actual DOM controls; it does not replace the current shape directly. Passes both directions on both sides, width/height intent lock, center crossing, leaving canvas, pointer cancel, ignored second touches, blur, resize interruption, reduced-motion wheel suppression, all 24 collection selections, finish/retry, worse retries, reload, storage-denied play, and unchanged geometry through firing. 360/390 CSS-pixel sizes exercised projection/resize handlers and score stability; no CSS layout or visual inspection is implied.

After final contour smoothing, automated pointer-driven attempts:

| Target | Score |
|---|---:|
| Introductory piyola | 99.6% |
| Deep kosa | 99.7% |
| Shallow lagan | 99.6% |
| Barrel jar | 100.0% |
| Bud vase | 99.6% |
| Narrow-neck shoulder vase | 100.0% |
| Short-neck bottle | 100.0% |

The solver uses many small drags; this establishes input-path reachability, not a one-minute human completion time. A contact sheet of all silhouettes was inspected; artificial contour scallops were found and removed using monotone cubic interpolation. The original piyola was retained to preserve record meaning.

CPU measurement on this Windows host: 2,000 pointer-handler samples, approximately 2.23 ms median / 2.53 ms p95 in one run. Includes geometry/normal updates but uses a stub renderer. **Not FPS, not a GPU benchmark, not a mobile performance measurement.** Exact latest timing is in ignored `.qa/interaction-results.json`.

`npm run build`: TypeScript and Vite production build pass. Static assets use relative paths. Development HTTP preview returned 200. No real iOS/Android device was available. Browser inventory reported `The browser access host is unavailable`; no browser end-to-end, WebGL screenshot, audible sound evaluation, touch emulation or production visual playthrough is claimed.

## Real-phone release checks still required

- On Safari/iPhone and Chrome/Android, widen the rim first try, see the highlighted band around your thumb, and change height without width fighting it.
- Play piyola, lagan and a narrow-neck vase. Check correction usefulness and whether perfect-score tolerance feels attainable.
- At 360 and 390 pixels, inspect wheel, all collection rows and fired result; check narrow openings, guide alignment, glaze orientation and clipped text. Rotate once and check notches/home indicators.
- Finish twice with the second result worse; refresh on the same URL; confirm model-specific bests persist. Check another model's record is untouched.
- Check collection scrolling versus clay dragging, edge gestures, a second finger, interrupted touches and returning from another app.
- Listen after first interaction, mute during a cue, retry immediately, then enable reduced motion.
- Profile continuous drags on a representative midrange phone: require >=30 FPS, aim for 60. GPU performance is the principal unverified release gate.

No known failing automated checks remain. Human fairness, rendered appearance, native touch behavior and real-phone performance remain unverified.


## Phone-loading fix — 29 November 2026

The user reported slow loading and a blank screen. The exact phone/browser error was not available, so the root cause is not claimed as reproduced. Both LAN listeners were running and the Wi-Fi IP was unchanged. The 5173 link was serving development modules. Replaced that listener with a gzip production server on the same origin; confirmed HTTP 200 and gzip decoding for the HTML and every JS/CSS file through 10.1.20.207:5173. Total compressed startup payload: 138,713 bytes. No firewall changes or record deletion.

Added immediate loading HTML, import/runtime startup failure reporting, retry, a slow-load timeout, and WebGL context-loss reporting. Reduced touch-device graphics load to DPR 1 with antialiasing disabled; added older-browser build targets and viewport fallbacks; removed the structuredClone dependency from shaping. The renderer still requires WebGL 2 ([Three.js documentation](https://threejs.org/docs/pages/WebGLRenderer)); a compatible GPU/browser remains necessary.

Build, nine core test groups, full simulated interaction suite and startup UI tests pass. `npm run test:startup` covers initial loading, failure/retry display and successful first-frame dismissal. No claim of verification on the user's phone. Awaiting their device/browser details and retry result.
