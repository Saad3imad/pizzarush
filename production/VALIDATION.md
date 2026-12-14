# Basil Street • Development build verification

## What ran

|Check|Evidence|Scope|
|---|---|---|
|Original game|70/70 unit tests and production build passed. One cheese pizza served at each height in the published copy.|Desktop Chromium, scripted clock, iPhone user agent, isolated storage.|
|New unit suite|11/11 passed. Tests include both ways to queue pickup, 16 ordered actions, two tickets, extra cheese and undo, moving equipment, wage and stock accounting, paused and ended shifts, recovery after burning, and canceled gestures.|Node 24.|
|Code checks|Strict TypeScript and Expo lint passed. Expo dependency compatibility check passed.|Windows.|
|Browser export|Vite production build succeeded. The HTML contains the code, 3D generators and sound data. Manifest, worker and icons are separate in the PWA archive.|About 2.12 MB of HTML, 1.13 MB gzip. Network timing and performance on the iPhone remain unmeasured.|
|Chromium|Ran the named restaurant flow, opened each dock panel, started service, zoomed and rotated the camera, queued a cheese pizza, simulated background visibility, resumed, took the pie from the oven, boxed and served it, collected results, reopened all panels and reloaded Day 2 offline.|Headless desktop, iPhone user agent with touch and injected standalone flag, software rendering. Includes emulated portrait and landscape resizing.|
|WebKit|Opened and closed all five panels at both portrait heights. Captured dock screenshots.|Playwright desktop WebKit on Windows, simulated insets. No claim of a Safari or installed-device run.|
|Native iOS|Expo Go development server started. Metro exported the iOS Hermes bundle. Source targets Expo SDK 58.|No signed IPA, Apple provisioning, device installation, TestFlight submission, physical benchmark or native playthrough.|

## Clipping regression

Original published page at 793 high used an 852-high canvas. All button bottoms reached y=811 and labels reached y=804. The new controls use the visible rectangle. For the fixtures only, the screen was 393 × 852 and the injected safe insets were 59 at the top and 34 at the bottom.

|Visible height|Measured canvas bottom|Safe bottom|Control bottom|Label bottom|Touch result|
|---|---:|---:|---:|---:|---|
|793|793|759|744|737.5|5/5 opened|
|852|852|818|803|796.5|5/5 opened|

The first pass stayed at the specified height during navigation. The tests hit-test the center and four inset corners of each button, tap the center and check the corresponding heading. Each target is approximately 72 × 58 CSS px. The curtain, street and tile backdrop cover the bottom in the captured frames. The production dock tests used DPR 1 on desktop for headless software rendering. The physical keyboard, Safari toolbar, dynamic safe insets, actual Home Screen launch and device-scale GPU cost remain separate tests. A cold software WebGL context loss occurred in an early run. Manual Retry worked and a context-restored handler was added. A forced-loss recovery test is still open.

The full two-height checks preceded the extra-cheese recipe and guest wardrobe variation. After those changes a fresh export passed the full Chromium flow again at 793, including the reference order, pane checks and offline Day 2. Additional simulation tests cover extra portions and charges. Test sources are in tests/. The word “served” records a correct handoff, not a simulated score.

## Before release

- Exercise the native GL surface, audio and haptics in a real iOS build. Test physical iPhone 16 Home Screen and Safari separately. Profile frame pacing, cold and warm launch, memory, GPU load and thermal behavior through several shifts.
- Match more of the approved concept's hand-finished materials, shadows, soft lighting and character contact. The current models use generated geometry and articulated groups. The full rigged GLB library, bespoke wordmark family, district companions, advanced clothing, pose sheets, richer customer behavior and final soundtrack remain outstanding.
- Extend two worktop swaps to footprint placement, movement, rotation, route validation, resale and full construction undo. Broaden recipes, staff and finance. City currently shows the first restaurant's progress. No expansion was started.
- Validate focus, larger text, VoiceOver, reduced motion, left-handed use, one-handed reach and real first-time play. The in-game inspector currently shows projected target bounds, canvas resolution, safe area and draw counts. Fine-grained hit-region outlines remain open.
- Recheck the six moderate transitive npm audit findings reported for the Expo fingerprint and SVG dependency trees. The offered automatic fix would downgrade major packages. It was not applied.
- Confirm the provisional native identifier before signing. Production deployment and replacement of the current career remain unapproved.
