# Dough & Co. • Basil Street

The first restaurant is a playable development build. This folder contains the Expo iOS app and an offline-capable web build. The previous prototype remains at the repository root. The production app never reads or replaces the original career.

## Play

Start cooking, choose names or keep the defaults, open the shutters and start a shift. Tap Dough → Prep → Sauce → Prep → Cheese → Prep → Prep → Oven. When the pie is ready, tap Oven → Box → the service bell. You can queue ahead, including pickup. The chef waits at the oven if needed. Tap the bottom prompt for a named station list. The curved arrow undoes one pending action and the cross clears pending work. Tap the ticket to change orders when a second guest is waiting.

Drag a clear part of the kitchen to pan. Pinch to zoom. Use the camera button for rotation, centering and follow. The clock starts after taking dough on your first day. Your first pizza on Day 1 cannot burn. Later pizzas burn 12 seconds after the bell. The order remains open so you can try again. Every third guest wants extra cheese. Repeat Cheese → Prep before lifting it. Empty stores refill automatically. Ingredients cost $3 per regular pie and $4 for extra cheese. A helper can refill early for wages. Results show income and costs. Collect the result to save the next day. Replay discards the unsettled attempt.

## Develop

Use Node 24 and npm. Run these commands inside this directory.

```sh
npm ci
npm test
npm run check
npm run lint
npm run start -- --go
```

Open the Expo project in a compatible Expo Go on iOS. This is a native React Native interface with an Expo GL surface. It has no dependency on a hosted game page. App ID com.saad3imad.doughco is provisional. Check availability and provisioning before release. Run `npx expo export --platform ios --output-dir ios-export` to check the Metro/Hermes bundle. A signed app still requires an Apple build environment, signing identity and physical testing. No submission or remote build is configured.

```sh
npm run web
npm run build
npx playwright install chromium webkit
node tests/browser-check.mjs
```

The browser test serves dist on an ephemeral loopback port. Set BROWSER=webkit to run the dock checks under desktop WebKit. Set ARTIFACTS to choose the screenshot folder. The tests inject iPhone insets and simulated visibility events. They do not represent a physical device or a real Home Screen launch.

The web output lives in dist. Open index.html for a single-file preview. To use installation and offline caching, serve the full folder on a dedicated HTTPS origin and open it once online. Add it to the Home Screen from Safari with Open as Web App enabled. Keep it on its own origin during testing. The cache is scoped to the app path and the local save key is dough.production.basil.v1. Saves do not synchronize between iOS and web. Clearing site data or removing local storage can remove careers.

## Source map

- src/kitchen.ts owns the simulation, projected queue, ticket IDs, shift costs and results.
- src/world.ts, src/models.ts and src/actors.ts build the real-time 3D room, food and articulated cast. The concept images do not ship in the game.
- src/gesture.ts classifies a gesture before selection. Screen coordinates are separate from the GL buffer resolution.
- src/restaurant.tsx renders the common controls and sheets. src/service.ts drives timing and transitions. src/device.tsx and src/device.web.tsx adapt the platform.
- scripts/sound.mjs regenerates the original audio and scripts/icons.mjs exports the Biscuit app emblem. scripts/worker.js is the scoped offline worker.
- PLAN.md and DESIGN.md record development goals and the approved direction. See VALIDATION.md for limitations and verification.

Do not promote this build to the existing site until approved.
