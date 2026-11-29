# Kulol · wheel throwing

A browser-only, portrait pottery rehearsal with 24 original forms, Uzbek Latin UI, an optional target, Rishtan-inspired finishes and personal bests on this device. This is a game approximation of sequence, rhythm and visual judgment, not a substitute for clay resistance, pressure or coordinated hands.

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

Upload the contents of `dist/` to any static host. No backend, accounts or network dependencies. The HTML includes loading/error recovery. A WebGL 2 browser is required. Mobile graphics use 1× DPR and no antialiasing.

## One round

1. Hold the side steady while the turning high spot runs true. The cue advances from actual runout reduction.
2. Hold the top center, then ease outward. The depression and floor open over successive turns. Release when the pull cue appears.
3. Touch the lower wall and climb steadily over several turns. A small outward/inward offset widens/collars the clay; returning toward first contact relaxes the grip. A gentle downward pass compresses locally for low forms. There is no rim-height shortcut.
4. **Tayyor** banks a standing vessel. Another forceful pull may improve its shape or thin a supporting band. Release on a warning or finish. A collapse folds at its failed support and never saves a record.
5. **Kesim** on either result shows the actual weakest section; **Qayta urinish** immediately starts the same model with the same clay amount.

The speed button cycles working → slow → stop, with ramps/coasting. **Namuna** toggles the target; **Namunalar** selects a form. The two light marks represent the paired grip. The wheel smear and clay speck travel with the clay; the tray stays still. Reduced motion freezes visual spinning and supplies a steady RPM/revolution readout while the physical simulation continues. Sound starts after interaction and mute immediately silences it.

## Architecture and invariants

- `src/main.ts`: pointer samples → queued contacts → simulation update → existing Three mesh, guide, finish and record UI. Input handlers never assign a silhouette or whole-pot height.
- `src/throwing.ts`: deterministic 120 Hz simulation; 16 bands × 24 sectors, local radius/height/material, mass-derived wall thickness, floor material, angular swept contact, support stress and fold. A 60 ms input buffer interpolates ordinary pointer samples. Hidden-tab time is discarded; blur/cancel releases the grip.
- `src/core.ts`: original 24 stable IDs/profiles, shared-coordinate scorer, correction and versioned record store. Mean outer radii are sampled in common physical heights across sectors, zero above a sector's rim. Wheel angle never enters the score. Existing scores and IDs are unchanged.
- `src/studio.ts`: original procedural glaze/ridges and gesture-gated synthesis. Wheel sound uses the simulation angle and speed.
- `src/i18n.ts`: editable Uzbek text and model names.

Scoring remains 256 midpoint samples up to height 3: 100 × sum(min radius)/sum(max radius), one decimal. Perfect tolerance remains 1% target height and 1.5% target maximum radius at corresponding relative heights; otherwise scores cap at 99.9. Technique feedback is separate. Records in `kulol.records.v1` update only for a strictly higher displayed score; unavailable storage falls back to session memory.

## Verification

See [current wheel-throwing report](docs/WHEEL_QA.md). Core/simulation, startup and actual-handler DOM tests pass. The DOM harness uses real Three geometry/math with a stub renderer; it is **not a browser, GPU or real-phone test**. [Geometry diagnostics](docs/throwing-diagnostic.png) are CPU projections of the same simulation data, not game screenshots. Real-device visuals, sound quality, 30 FPS, thumb feel and human beginner/potter playtests remain unverified.

## Sources and licenses

Profiles, patterns, sound and UI assets are original. The mechanics are informed by the supplied [Ceramic Arts Network cross-section lesson](https://ceramicartsnetwork.org/daily/article/Wheel-Throwing-in-Cross-Section) and [Clay Hole wall-pulling guide](https://theclayhole.com/pages/how-to-pull-walls-on-the-pottery-wheel). The linked Gandon paper returned HTTP 403 during this run; it was not independently reviewed. Tuning constants are game parameters, not measured clay properties.

Three.js MIT license and Vite notices ship in `public/` and are copied into `dist/`. No external fonts or art requests.

LAN connection repair: Windows Firewall rule `Kulol-Private-WiFi-5173` allows inbound TCP 5173 only for `C:\Program Files\nodejs\node.exe`, on the private Wi-Fi interface, addressed to `10.1.20.207`, from the local subnet. The server was responding locally but had no matching inbound Node/5173 allowance when Safari reported a timeout. The rule is enabled; confirmation from the phone is still pending. If the computer's LAN address changes, both the URL and this address-scoped rule need updating.
