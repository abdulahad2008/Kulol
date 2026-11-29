# Kulol

A browser-only pottery workshop with 24 original rotational profiles, Uzbek Latin text, hollow clay geometry, target outlines, silhouette scoring, and per-model records on this device. Built with Vite, TypeScript, and Three.js. Working branch: `kulol`.

## Run and build

Node 22.12+ (tested on Node 26.7.0):

```sh
npm ci
npm run build
npm start
# In a separate terminal:
npm test
npm run test:interaction
npm run build
npm run preview -- --host 0.0.0.0
```

Phone server: http://localhost:5173 (`npm start`, compressed production files). Alternate Vite preview: http://localhost:4173. For development, stop the phone server first, then use `npm run dev -- --host 0.0.0.0`.
On the same Wi-Fi, this computer currently uses `10.1.20.207`: open `http://10.1.20.207:5173` (compressed production) or `http://10.1.20.207:4173` (production) on a phone. Keep the server running. These are LAN addresses, not hosted URLs; the address can change. Network isolation/firewall rules can prevent access. No firewall settings were changed.

Upload the contents of `dist/` to any static host. Relative asset URLs support a subdirectory. No backend, accounts, analytics, remote fonts, or external art requests. Records belong to each browser origin: localhost, LAN and a hosted domain have separate records.

## Play

Press the clay center to open it. Grab either edge and drag out/in to widen/narrow that band. Start a mostly vertical drag at the rim to change height. Intent locks after 6 CSS pixels. The side is anchored at the start. Finish with **Tayyor**, read the correction and retry, or choose any model from **Namunalar**. The sound button mutes immediately; audio starts only after interaction.

## Model and scoring contract

`src/core.ts`: 49 editable radii; height .28–2.6 and radius .22–1.65 workshop units. Profiles use monotone cubic interpolation and a Gaussian brush with sigma .12 of relative height. The original first piyola profile and ID were preserved. Target guide, thumbnails and scorer share the same target data. Height and width are never normalized away in overlap scoring.

256 midpoint samples on the fixed 0–3 workshop-height grid. Radius is zero above actual height. Similarity is 100 × sum(min radius) / sum(max radius). A perfect score requires height error <=1% of target height and every one of 256 corresponding relative-height radius errors <=1.5% of target maximum radius. Otherwise one-decimal scores cap at 99.9. Finish and live feedback use the same function; records persist exactly that precision. A worse retry leaves its score visible while preserving the record.

`kulol.records.v1` stores `{version:1,best:{stableId:number}}`. Invalid entries are ignored. Failed storage falls back to session memory. No migration or deletion of the introductory record is needed. `src/i18n.ts` contains player-facing text and names. `src/studio.ts` authors the original plant ornament, subtle ridges and synthesized sound.

## Verification and limitations

See [QA.md](QA.md) for precise results and the real-phone checklist. Automated tests pass; browser automation was unavailable, so this release candidate is **not visually or performance certified on a real phone**. Happy DOM interaction tests exercise production event-handler source with real Three geometry/math and a stub renderer; they are not browser emulation or GPU tests. The interactive test may take about a minute.

Original silhouettes: [contact sheet](docs/profiles.png). This is a profile QA image, not a screenshot of the game.

## Attribution

Profiles, procedural ornament, UI and sounds are original to this project, inspired by the supplied Rishtan direction, and do not claim historical reproduction. Three.js (MIT): https://threejs.org/license/ — its complete license ships in `public/THREE-LICENSE.txt`. Vite's license and bundled notices ship in `public/VITE-LICENSE.txt`. Both are copied into the static build. System fonts only.


Phone startup recovery: the initial HTML displays a loading screen before JavaScript downloads. Module/startup failures and WebGL context loss display a retry message. Touch devices use a 1x pixel ratio with antialiasing disabled. `npm start` serves gzip-compressed build files with revalidation, keeping the original 5173 origin and its records. Re-run `npm run build` after changing source; the server reads the current build on each request. The computer must remain awake and connected to Wi-Fi.
