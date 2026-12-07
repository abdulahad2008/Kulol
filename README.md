# Kulol · wheel throwing

A browser-only, portrait pottery rehearsal set in a Rishton workshop (ustaxona): 24 original forms, Uzbek Latin UI, an optional target, Rishtan-inspired finishes and personal bests on this device. Usta bobo, an old master potter, coaches you like an apprentice. This is a game approximation of sequence, rhythm and visual judgment, not a substitute for clay resistance, pressure or coordinated hands.

## Run

Node 22.12+ (tested with Node 26.7):

```sh
npm ci
npm test
npm run test:startup
npm run test:interaction
npm run build
npm start
```

Open http://localhost:5173 on this computer. On the same Wi-Fi, open http://10.1.20.207:5173 on the phone. This is a LAN preview, not a hosted URL; the computer must stay awake and the IP can change. The gzip production server preserves the existing 5173 origin and records. Rebuild after source changes. For development, stop `npm start` first and run `npm run dev`.

Upload the contents of `dist/` to any static host. No backend or accounts. The only network request is for the fonts from Fontshare; without it the game falls back to system fonts. The HTML includes loading/error recovery. A WebGL 2 browser is required. Mobile graphics use 1× DPR and no antialiasing.

## One round

1. Hold the big shaping pad below the wheel. The pad shows a live half cross-section of your wall, the target as Rishtan dots and your two fingers. The clay centers from actual runout reduction, then opens automatically over successive turns. Instructions and progress stay above the wheel, clear of the thumb.
2. Keep holding until the shaping cue appears, then slide slowly upward on the pad. A short stroke moves the paired grip from the lower wall toward the rim. Lift and press again for another pass.
3. Slide a little left to narrow, right to widen; return toward first contact to relax. An eight-pixel dead zone ignores sideways tremor and shaping force is bounded. Direct contact on the clay remains available: climb from the lower wall, moving away from the axis to widen and toward it to collar. Both controls use the same rotating contact and finite clay; there is no whole-pot stretch shortcut.
4. **Tayyor** banks a standing vessel. Another forceful pull may improve its shape or thin a supporting band. Release on a warning or finish. A collapse folds at its failed support and never saves a record.
5. **Kesim** on either result shows the actual weakest section; **Qayta urinish** immediately starts the same model with the same clay amount.

Wheel speed is automatic by default (**Charx o‘zi**, working speed), so beginners never need to touch it. Tapping it switches to manual and cycles slow → stop → working → back to automatic, with ramps/coasting. The ♪ button cycles background sound: **Jim** (silent) → **Qushlar** (birdsong) → **Dutor** (an original retro-style instrumental); the choice is remembered and starts after the first tap. **Namuna** toggles the target; **Namunalar** selects a form. The two light marks represent the paired grip. The wheel smear and clay speck travel with the clay; the tray stays still. Reduced motion freezes visual spinning and supplies a steady RPM/revolution readout while the physical simulation continues. Sound starts after interaction and mute immediately silences it.

## Architecture and invariants

- `src/main.ts`: pointer samples → queued contacts → simulation update → existing Three mesh, guide, finish and record UI. Input handlers never assign a silhouette or whole-pot height.
- `src/thumb.ts`: remote thumb-pad mapping with a sideways dead zone, short vertical travel and bounded shaping force.
- `src/throwing.ts`: deterministic 120 Hz simulation; 16 bands × 24 sectors, local radius/height/material, mass-derived wall thickness, floor material, angular swept contact, support stress and fold. A 60 ms input buffer interpolates ordinary pointer samples. Hidden-tab time is discarded; blur/cancel releases the grip.
- `src/core.ts`: original 24 stable IDs/profiles, shared-coordinate scorer, correction and versioned record store. Mean outer radii are sampled in common physical heights across sectors, zero above a sector's rim. Wheel angle never enters the score. Existing scores and IDs are unchanged.
- `src/studio.ts`: original procedural glaze/ridges and gesture-gated synthesis. Wheel sound uses the simulation angle and speed.
- `src/i18n.ts`: editable Uzbek text and model names.

Scoring remains 256 midpoint samples up to height 3: 100 × sum(min radius)/sum(max radius), one decimal. Perfect tolerance remains 1% target height and 1.5% target maximum radius at corresponding relative heights; otherwise scores cap at 99.9. Technique feedback is separate. Records in `kulol.records.v1` update only for a strictly higher displayed score; unavailable storage falls back to session memory.

## Verification

See [current wheel-throwing report](docs/WHEEL_QA.md). Core/simulation, startup and actual-handler DOM tests pass. The DOM harness uses real Three geometry/math with a stub renderer; it is **not a browser, GPU or real-phone test**. [Geometry diagnostics](docs/throwing-diagnostic.png) are CPU projections of the same simulation data, not game screenshots. Real-device visuals, sound quality, 30 FPS, thumb feel and human beginner/potter playtests remain unverified.

## Sources and licenses

Profiles, patterns, sound effects and UI assets are original.

Look and sound:

- Fonts: [Paquito](https://www.fontshare.com/fonts/paquito) (titles, numbers), [Boska](https://www.fontshare.com/fonts/boska) italic (Usta bobo's voice) and [Ranade](https://www.fontshare.com/fonts/ranade) (interface) by Indian Type Foundry, under the ITF Free Font License. They are loaded from Fontshare's own servers. The font files are deliberately **not** stored in this public repository, because that licence does not allow redistributing them or putting them in a public repository; it does allow use on your own website and games.
- Workshop backgrounds (`src/assets/ustaxona-kun.jpg`, `ustaxona-tun.jpg`): original images generated for Kulol with Google's Gemini 3 Pro Image model, then cropped. The carving was regenerated to be purely geometric (no lettering). A photograph or painting of a real Rishton workshop would be a stronger final asset.
- Background sound (`public/audio/`): birdsong assembled from three generated clips, and an original instrumental (dutor, rubob, doira, nay in a vintage-radio style), both generated with ElevenLabs. Neither is based on an existing recording. Check that your ElevenLabs plan covers commercial use before publishing. The mechanics are informed by the supplied [Ceramic Arts Network cross-section lesson](https://ceramicartsnetwork.org/daily/article/Wheel-Throwing-in-Cross-Section) and [Clay Hole wall-pulling guide](https://theclayhole.com/pages/how-to-pull-walls-on-the-pottery-wheel). The linked Gandon paper returned HTTP 403 during this run; it was not independently reviewed. Tuning constants are game parameters, not measured clay properties.

Three.js MIT license and Vite notices ship in `public/` and are copied into `dist/`.

LAN connection repair: Windows Firewall rule `Kulol-Private-WiFi-5173` allows inbound TCP 5173 only for `C:\Program Files\nodejs\node.exe`, on the private Wi-Fi interface, addressed to `10.1.20.207`, from the local subnet. The server was responding locally but had no matching inbound Node/5173 allowance when Safari reported a timeout. The user confirmed the phone connection works. If the computer's LAN address changes, both the URL and this address-scoped rule need updating.
