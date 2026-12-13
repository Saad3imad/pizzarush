# Cooking gameplay measurements

All measurements describe fictional gameplay.

The player and helpers use the same fixed 60 Hz simulation. Rendering and the countdown do not affect production durations. Pause freezes simulation time. Each item exists once in a hand, a preparation slot, an oven slot, a prepared-base batch or the finished counter. Interaction locks serialize station use. Oven capacity limits actual simultaneous pizzas.

Completion count refers to correctly delivered pizzas. Multi-pizza tickets require repeated deliveries. Failed orders count expired tickets plus incorrect deliveries. Accuracy divides correct deliveries by all delivery attempts and is undefined when no attempt occurred. Average order time is delivery time minus customer ticket arrival, averaged over correct deliveries.

Travel distance sums actual movement in grid tiles, separately for the player and assistants. Oven utilization is occupied pizza-slot seconds divided by elapsed seconds and available oven capacity, including cooked/burned pizzas left inside. The waiting-pizza measure integrates raw products on counters with more than dough and sauce, divided by elapsed time. Consumed and wasted portions are recorded from actual interactions and burns. Wasted ingredients from an incorrect delivery are counted once. Burning and then discarding the same pizza does not charge waste twice.

Correct deliveries produce a menu payment, a tip based on remaining patience, and a streak tip for consecutive success. A successful completed shift earns a small reward. Ingredient costs are portion costs from the shared ingredient registry. Inventory purchases are credited against later ingredient charges to prevent double payment. All hired assistants incur their role's wage, even if their help is disabled. Basic operating costs are small fixed kitchen and equipment costs. The result screen shows the arithmetic from starting money through final available money.

Layout exports include the configuration, seed, helpers and each real played attempt. Practice effects remain relevant when comparing different kitchens. No automatic efficiency percentage, fabricated output or unattended result generation is used in the playable Sandbox.

## Neighborhood demand

The mean arrival interval is modulated by a seeded, bounded exponential gap, shift phase and selected difficulty. It produces repeatable quiet gaps and bursts. A customer’s ticket is created after their walk to the counter and short ordering interaction. Each ticket stores its own patience and deadline. Patience varies with customer type, difficulty, pizza complexity and multi-pizza count. Expiration checks all tickets independently, rather than expiring only the front ticket. The first visitor reaches the register at shift time zero. These are fictional demand parameters rather than observed restaurant data.

## City time and repeatability

The simulation advances at 60 steps per simulated second. It maps elapsed time linearly from the selected opening hour to 22:00. The normal curve uses 53%, 86%, 184%, 112%, 72%, 170%, 144% and 32% of base demand from 08:00 to 22:00. The scheduler samples seeded bounded exponential gaps, integrates piecewise linear intensity every 0.25 seconds and maintains at least two seconds between natural spawns. The optional event increases late demand. Each subsequent successful Career day shortens the mean interval by 1.1 seconds down to six seconds.

The schedule array in a finished shift gives planned spawn seconds. The visits array reports visitor id, actual spawn time, placement time when present, and request. Visitors who turn away may have no ticket. Recipe randomization is keyed to the seed and visitor id. Decorative movement consumes no simulation random numbers. Keep the menu and available ingredients identical when comparing layouts. Weather has no demand modifier.
