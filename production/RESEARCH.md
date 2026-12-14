# Production research and prototype audit

## What informed the design

This review used the developer descriptions of mobile games, platform guidance and the running prototype. No outside player sessions or competitor playtests are claimed.

- [Good Pizza, Great Pizza](https://apps.apple.com/us/app/good-pizza-great-pizza/id911121200) ties personalized customers and distinct orders to equipment purchases. Use a guest's name on a stable ticket. Keep the explicit cheese recipe readable while walking. More complex guest dialogue can wait until the basic route is learned.
- [Cooking Mama](https://apps.apple.com/us/app/cooking-mama-lets-cook/id987360477) separates cooking into tactile operations. Here each station gets a short sound and visual transformation within the same view. Check that taps on the next station work during those transformations.
- [My Perfect Hotel](https://apps.apple.com/gb/app/my-perfect-hotel/id1635760774) makes labor, time and staff upgrades visible through movement. Record walking seconds and oven waits. Show a specific speed change before purchase, then compare the next shift. A helper may refill stock but cannot independently fulfill orders.
- [Apple’s game design guidance](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) favors teaching through play, meaningful defaults, fast entry and accessible buttons. Use a 44-point minimum, a skippable opening, immediate acknowledgement and a first-day grace period. Check with both hands and larger text on real hardware.
- [WebKit on safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/), [dynamic units](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/) and [Home Screen behavior](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) inform the web shell. Measure the visual viewport, apply each safe inset once and reserve artwork through the drawable bottom. An installed app remains subject to iOS system controls.
- The [Expo SDK](https://docs.expo.dev/versions/v58.0.0/), [GLView](https://docs.expo.dev/versions/v58.0.0/sdk/gl-view/), [native build guidance](https://docs.expo.dev/develop/development-builds/introduction/) and [Expo Router](https://docs.expo.dev/router/installation/) informed the native route and graphics boundary. Pick GLView to allow Expo Go testing. Native WebGPU would require an additional integration and separate verification. The existing Three.js version is independent of this app's pinned version.

## Real asset candidates

Each of the following pages marks the named collection CC0. The [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/) permits copying, modification and redistribution without requiring attribution, subject to rights outside the dedication. No packs were brought into the build. Verify the downloaded file and retain evidence before any later import.

|Collection|Candidate use|Decision|
|---|---|---|
|[Kenney Food Kit](https://kenney.nl/assets/food-kit), 200 files|Pantry and counter props|Keep as an option. Author the playable pizza layers so each cooking state is distinct.|
|[Quaternius Ultimate Food Pack](https://quaternius.com/packs/ultimatefood.html), 103 models|Background produce|Do a scale and silhouette review before mixing models.|
|[Kenney UI Audio](https://kenney.nl/assets/ui-audio), 50 files|Short selection cues|Used original synthesis to match the kitchen score instead.|

## Baseline

The live index fetched from [GitHub Pages](https://saad3imad.github.io/pizzarush/) matched the published HTML blob 3dea1b645114e6576ed3346dc91b19033b40ae3a from gh-pages commit 9762078, published from main 41f615c. Ran the published copy locally in a new browser context. The original Vite production build succeeded and all 70 original tests passed. The original register lists a generated chef GLB, procedural props, Web Audio, OFL fonts and MIT Three.js. The existing career uses doughCo1. The attached text ended with queue recovery in section 07. The described viewport was used because a separate iPhone capture was absent.

Launch path runs through the standalone manifest and relative start URL, the original worker's network-first HTML request, src/pwa.ts viewport measurement, WebGL 2 availability check, chef load, menu preview, Career selection, campaign and service HUD. The original worker allows a 2.5-second network wait on cached navigation. The new worker precaches the app, then serves the matching shell from cache.

Original touch handling in src/cooking/touch-camera.ts and ui.ts resolves the station, CookingSession.select hands off to Chef, and each action walks to an approach point before session interaction. Prep retains the pizza between separate ingredient trips. On the published copy, eight immediate station taps, a wait until Ready, then Oven, Box and Serve yielded one served ticket, 114 points and $12 on both fixtures using the controlled animation clock.

With a 393 × 852 screen, 393 × 793 viewport, standalone flag, iPhone user agent, 59/34 test insets and DPR 3, src/pwa.ts promoted the shorter height to screen.height. The CSS root and projection used 852. Button centers landed at y=783, bounds extended to 811 and labels ended at 804. Every center opened the intended panel and every bottom test point fell outside the viewport. At 852 the same bounds fit. The old tests/standalone.mjs resized before tapping. Reproduced clipping in desktop Chromium. The exact solid green strip seen by the owner remains unverified on device.

## Review workflow

Impeccable guided hierarchy, touch sizing, stable feedback and sheet copy. Expo App Design informed the native surface, safe areas, audio, navigation and controls. Playwright drove the existing and new builds. Built-in ImageGen supplied the three visual studies. The actual world uses editable Three.js geometry, articulated transforms and generated sounds. No Blender installation, native iOS simulator or physical iPhone was used.
