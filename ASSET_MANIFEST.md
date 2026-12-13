# Production inventory

All original geometry uses Y up, one kitchen tile per unit. The procedural family builds from local TypeScript into shared vertex colors, without external texture dependencies. Source and attribution are in ASSET_CREDITS.md.

|Status|Local source|Contents and animation|Scale and maps|
|---|---|---|---|
|Reused|src/chef.glb, src/rig.ts|Chef and employee variants, scripted walk, process, idle and carry|0.8 rig scale, vertex colors|
|Reused|src/art.ts, src/cooking/equipment-info.ts|Kitchen brickwork, shelving, ingredients, all catalog fixtures, pizzas, cartons|One tile per station cell|
|Custom-created|src/cooking/block.ts|Commercial and residential modules, corner pillars, shopfronts, windows, doors, roof caps, canvas awnings, balconies, lettering, ventilation, restaurant facade and lobby|2–3 units per floor, canvas lettering|
|Custom-created|src/cooking/block.ts|Roads, junctions, stripes, paving corners, sidewalk slabs, curb, crosswalk, parking, lamps, benches, bins, pots, signs, bollards, cycle racks and café sets|Tile scale, vertex color|
|Custom-created|src/cooking/block.ts|Three tree silhouettes, shrubs, planters and landscape beds|1–4 units, swaying crowns|
|Custom-created|src/cooking/traffic.ts|Three car profiles and van, parked and circulating, turning wheels and lamps|2–3 units long|
|Reused and extended|src/cooking/neighborhood.ts|Civilians, outfits and accessories, walk, turn, wait, order, carry and reaction poses|1.4 units, scripted joints|
|Custom-created|src/cooking/city.ts|Door, steam, rain, contact and light pools, window lighting, operating lights|Procedural meshes and material masks|
|Reused and extended|src/sound.ts|Music, prep, packing, alerts, payment, confirmation, street, birds, footfalls, door, passing cars and rain|Synthesized Web Audio|
