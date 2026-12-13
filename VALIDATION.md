# Interactive cooking validation

This validation replaces the earlier autonomous-management report. Measurements describe the provided Cloud computer and Chromium with SwiftShader software rendering, not the presentation laptop.

The game now starts Career and Sandbox with direct player control. The autonomous management UI, finance dashboards and headless experiment controls are absent from playable menus. The original three hands-on challenges remain accessible.

## Automated checks

50 Vitest checks passed. This includes 12 original manual-game checks, 18 archived construction/business regression checks and 20 checks for the new interactive cooking layer. The new checks cover manual earnings and tips, no unattended income with every helper hired, shared inventory, oven/packaging handoff after player release, capacity, stock-credit accounting, recurring wages, independent movement, rotation, seeded tickets, multi-pizza orders, functional faster equipment, PizzaFlow batches, abandoned-product waste, purchases/undo and cooking-save round trips.

The hands-on browser suite completed a cheese pizza in Career, paused the live kitchen, verified money and shift results, advanced progression, hired and saved a helper, loaded the saved Career, placed/undid/redid Sandbox equipment, saved and duplicated layouts, and recorded a real played attempt for comparison. There was no unattended-results button. The original browser suite also completed practice and all three original challenges with exports and replay.

The standalone HTML was checked with the browser network disabled. A Career pizza was prepared, baked, boxed and served with zero network requests and zero browser errors.

## Real-time rendering and assistants

A separate real-time run at 1920×1080 used the player plus an oven assistant and a packaging assistant, Low graphics and 50% render scale. After the player assembled and explicitly released the pizza, helpers carried it through baking, finished-counter handoff, boxing and service. The kitchen earned $12 for that delivery.

Five one-second samples during active helper production measured 45.90, 43.48, 43.55, 45.42 and 42.24 FPS. No browser errors were reported. These measurements cover the tested scene and settings. Larger kitchens and different hardware can behave differently.

Screenshots of the running kitchen were inspected during baking, after delivery and during helper work. Labels, tickets, held items and character motion were checked. The production build embeds the original assets and license notices. Source and documentation are included in the download archive.

## Basil Street and demand update

The current suite contains 57 passing automated checks, including seven new checks for full station footprints and rotated machines, physical customer arrival before ordering, seeded demand/customization, per-customer deadlines, pause behavior, difficulty settings and correct no-cheese/extra-cheese ingredients.

The neighborhood browser check clicked the actual preparation surface and ingredient model without using their name buttons, collected and placed dough, verified the full footprint highlight, observed physical customers and individual patience labels, and inspected a rendered PizzaFlow preview and instructions. The original challenge browser suite also passed after full-tile selection was added there.

In an isolated real-time run at 1920×1080, Low graphics and 50% render scale with the player, two assistants and the neighborhood/customer scene, five samples measured 56.32, 54.35, 55.63, 53.03 and 53.22 FPS. The first delivered pizza earned $12 and no browser errors were reported. An earlier run made while other browser work was active measured 16–32 FPS, so these figures should be interpreted as environment-dependent samples rather than a hardware guarantee.

## Living City production build

The current suite passes 62 Vitest checks. Added checks cover daily demand peaks, a custom quiet period, decorative settings independence, overflow queue advancement, pickup, departure and idempotent ticket placement.

Chromium with SwiftShader at 1440 × 900 captured the live menu, exterior, construction, expanded restaurant, morning, lunch, midday, waiting line, golden hour, dinner, night and all three quality presets. High included rain. The browser suite drives the simulation clock forward to select times and records Three.js renderer counters for each capture. These screenshots are visual checks. They do not measure frame rate. The final Medium captures returned the following main-pass totals.

|Scene|Draw calls|Triangles|
|---|---:|---:|
|Menu|77|88,790|
|Exterior|100|91,464|
|Construction|53|87,896|
|Expanded, morning|67|91,408|
|Lunch|81|98,800|
|Queue|103|109,276|
|Dinner|106|111,352|
|Night|104|109,980|

High rain returned 77 calls and 101,478 triangles in the opening scene. Low returned 28 calls and 12,298 triangles for the dynamic pass. Low also pays for static color and depth work on camera and configuration changes. These counters exclude previous passes, browser compositing, DOM and shadow map costs.

At 1920 × 1080 in Chromium software rendering with Low and 50% scale, the previous neighborhood sampled 58–60 FPS. The first version of the city showed a low sample of 11.29 FPS while periodically regenerating static shadows. The revised build blends cached daytime and nighttime layers on Low. The real-time helper production test then sampled 41.57, 42.44, 41.35, 39.94 and 40.51 FPS in consecutive one-second windows. The player released a manually assembled pizza to two helpers and earned $12. No browser errors were recorded. Low sacrifices moving sun shadows and foliage animation. Initial caching, moving the camera and rebuilding a layout can still cause brief slowdowns on software rendering. Medium and High use continuous lighting and shadows. After sustained slow rendering, the game can reduce their internal resolution. No physical integrated-graphics laptop was available for a representative benchmark.

The block uses fixed pedestrian lanes and staggered vehicle paths. Short overlaps can occur around the doorway and crossings. The simulation resolves the order queue independently. Audio is generated with oscillators and filtered noise. There are no recorded voices. Test with speakers on the presentation device.

## BUSA315 study and crowded kitchen

The revised suite passes 64 tests. The classroom browser test hired four helpers, checked the team controls, emptied a bin, switched Focus on, restocked with F and collected dough. It also opened the original, tight and inward presets and served a pizza using the inward stations. The deterministic study checks six sequential deliveries in each of five setups. Values in the report are game measurements. The late stock helper regression checks that a helper arriving after a refill cannot pick up an ingredient by mistake.
