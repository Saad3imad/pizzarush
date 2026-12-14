# Basil Street • Production plan

Build the approved green cabinetry, brick oven and floured board as a real 3D kitchen. Keep the existing game on main and gh-pages intact. Work only in production/ on production/dough-and-co. No publishing, save replacement or paid assets.

1. Reproduce clipping in a clean profile and establish the 11-tap baseline. Confirm real visible bounds and safe inputs before committing UI elements.
2. Build a deterministic shift model shared by iOS and web. Decouple station commands, paths, time, earned cash and recovery from the renderer. Cover repetitions, invalid taps, restocking, undo and interrupted play.
3. Model the room and characters in editable Three geometry. Use a shared projected layout and hit resolver. Expo GLView lets us try the native scene with Expo Go. Web uses WebGL2. Keep graphics quality independent of input space.
4. Compose an accessible React Native HUD and management flow. Launch → title → name and outfit → kitchen → order → results → investment → next shift. Use Expo Router for native navigation, versioned local saves, original audio and a scoped offline build.
5. Review actual frames in both viewport fixtures and test interactions end to end. Check native bundle and device requirements separately. No further restaurants until Basil Street clears the visual, player experience, stability and physical iPhone tests.

## Why this approach

The legacy single-file package is small (391 kB gzip in a local build) and 70 unit tests pass, but the DOM, camera height and input mapping are intertwined. Reskinning leaves the same coupling. Wrapping the browser in a native shell leaves two viewport authorities. A new shared simulation and scene cost more up front and need independent performance testing, but allow native views and the web to share one command contract. Keep the original tests and replay their critical behaviors against the new loop. First target 60 fps with measured frame pacing on an iPhone 16. Cut distant props and render resolution before food detail or input. No phone performance data yet.
