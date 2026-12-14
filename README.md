# Dough & Co.

A portrait-first neighborhood pizzeria game.

- Use Districts to invest cash and reputation in ten locations. XP raises your chef level. Shop stages unlock equipment every two completed shifts at each location.
- Visit Studio to name the restaurant, style the chef and select a floor plan. Tap equipment while closed to see upgrades.
- Club contains staff, recipes, supplies, daily and weekly objectives, survival mode and saves. Tap Biscuit the cat for a surprise.
- More ways to play contains Sandbox, practice and the original challenges. Credits & Education opens the BUSA315 demonstration.
- Careers use the local doughCo1 save key. Previous Pizza Rush browser data stays separate. There is no cloud account or synchronization.

## Cooking basics

Dough & Co. is an active 3D cooking game. You control the chef in Career, Sandbox and the original challenges. Assistants take on limited supporting jobs. There is no unattended restaurant mode or headless experiment button in the game.

Open **dist/index.html** in a current desktop browser with WebGL 2. Models, fonts, code and sound synthesis are embedded. Gameplay needs no internet, account or backend. If local HTML is blocked by device policy, run `python -m http.server 4000 --directory dist` and open http://localhost:4000.

## Your first pizza

Choose New Career, close the short guide, then press Play shift. Click Dough → Prep → Sauce → Prep → Cheese → Prep. Click Prep again to pick up the pizza, then click an oven. When it says Ready, click the oven, Packaging, then Serving. You can queue up to ten interactions, and each one walks the chef to the station. Click a ticket to serve that specific customer, or use Serving to choose a matching ticket automatically. Wrong pizzas lose points and do not earn money. Use the discard bin to dispose of items.

Click anywhere on a station’s full tile or visible model to use it. Labels remain an alternative. Hover highlights the complete footprint. Click empty floor tiles to walk without interacting. WASD and arrow keys move one tile at a time when you are free. Escape pauses. Pausing freezes orders, movement, cooking, burning and assistants. Switching tabs pauses the shift. Use the wheel to zoom, drag the floor to pan and select Center to reset the view. The main menu gear offers graphics settings and separate master, environment, music and gameplay volumes. Use Low graphics and 50% render scale on slower computers. The adjacent icon toggles fullscreen.

The highlighted Prep is the active preparation counter. The bottom HUD shows your held item and queued destination. Tickets show every required ingredient. Duplicate icons mean extra portions. No cheese means omit cheese. The oven label shows each slot's remaining time. Remove cooked pizzas within seven seconds of Ready or they burn. A finished counter holds up to three cooked or boxed pizzas for handoff.

## Career

Start with $500, three standard recipes, owned basic equipment, limited stock and no assistants. The first customer always asks for a normal cheese pizza. Later customers can request extra cheese, no cheese, extra pepperoni or other available topping changes. Earn pizza payments, fast-service tips, streak tips and a completion reward. The shift result screen deducts consumed ingredients, wages and small kitchen expenses, then shows available money and stars. No complex accounting interface is exposed.

Shop, build and restock between shifts. Shop cards show rendered previews of the actual equipment. Choose How to use for a larger preview and step-by-step instructions before entering placement mode. A purchase only charges after valid placement. Select a station to move, rotate or sell it. R rotates a placement preview, Escape cancels, green is valid and red is invalid. Undo and redo reverse construction transactions. Every station needs a reachable interaction side. Equipment cannot overlap or block the front-left entrance. Expansion adds a column for $400. An extra oven adds actual capacity; faster ovens bake sooner; dispensers shorten collection; an advanced counter shortens preparation; a dough machine provides dough needing less preparation. Refrigerators and racks increase inventory storage.

As shifts advance, more recipes, shorter arrival intervals, customization and multi-pizza tickets increase pressure. New equipment tiers unlock every two shifts. You can select enabled recipes between shifts. On a multi-pizza ticket, each delivery pays for one pizza and the ticket remains until its remaining count reaches zero. Later custom recipes still require appropriate ingredient stations.

Stations hold twelve portions. Clicking an empty ingredient station refills it from inventory. Clicking the refrigerator refills all ingredient stations. A stock assistant can handle empty stations. Buy supplies between shifts. Purchase payments become credit against later ingredient charges, preventing duplicate payment for the same stock.

## Assistants

Hire and assign helpers between shifts. They physically walk, collect items, use the same stations and carry pizzas. Wages are paid every shift for hired helpers, including idle helpers. You can enable or disable their help and change supported responsibilities. Faster-helper upgrades cost $100 and increase movement speed. Up to four assistants can help one player.

- Dough helpers put plain dough on an available preparation counter.
- Preparation helpers apply one assigned ingredient, either sauce or cheese. They do not customize orders.
- Oven helpers load only pizzas that you explicitly release. Assemble the pizza on your active counter, then click **Ready → oven helper** or press Space. Helpers retrieve cooked pizzas and leave them on the finished counter. Their responsibility can be Load, Retrieve or Both.
- Packaging helpers collect from the finished counter, box pizzas and serve them.
- Stock helpers refill empty ingredient stations.

Helpers cannot run the restaurant without player preparation and release of pizzas. Player and helpers share interaction reservations. A helper traveling empty-handed yields a task when the player takes it over. Items already carried or actively processed remain with their owner.

PizzaFlow prepares limited batches of plain, sauced or sauced-and-cheese bases. Select its base type in its planning panel. During play, right-click a station label to open its contextual options. Clicking an empty PizzaFlow station spends preparation time and actual ingredients to make a batch. Click again to collect a base, then apply the requested custom toppings. A cheese-free order needs a compatible plain or sauced base. Using a prepared base saves the corresponding collection and application steps.

## Playable Sandbox

Sandbox permits unrestricted construction and ingredients by default. Turn that off under Supplies for limited money and stock. Configure the seed, average customer interval, base patience, shift duration, customization chance, difficulty and optional late rush. Natural demand uses irregular gaps, peak periods and bursts. Commuters have less patience, families more, and larger or more complex orders receive extra time. Turn off Natural arrival gaps only when you want fixed arrival intervals. Enable recipes or create a custom one. Cheese and pepperoni support up to two portions; other toppings support one. Save and duplicate named kitchen layouts.

Load a layout, press Play shift and cook personally. The same seed and recipe list repeat the same customer sequence. The comparison screen contains actual played attempts with completed pizzas, time, player and helper walking, errors, burned pizzas, waste, oven use, earnings and expenses. Check layouts to select comparisons. Keep controls and demand settings consistent, and allow practice before comparing designs. JSON and CSV export both the configuration and recorded attempts. No results are fabricated or generated without play.

## Saves

Career autosaves between shifts to Career 1. Continue Career resumes the next shift after a completed saved round. Sandbox autosaves to Sandbox. Additional named slots, import and export are available in Save. A replay restores the starting state of the shift and records a new attempt. Export backups for presentations because browser storage can be cleared by device policy.

Cooking saves use version 3 under a separate browser key. Original challenge scores and preferences are retained. Older management-simulation saves are retained under their original keys and are not automatically converted into the $500 cooking career. Their source modules remain for construction reuse and regression checks, but the autonomous management UI and headless experiment flow are no longer reachable from the menu.

## Development

Use Node 22.12+ and npm. Run `npm ci`, `npm run dev`, `npm test` and `npm run build`. The production build is one HTML file. `npm run preview -- --host 0.0.0.0` serves it on port 4000. Then run `npm run test:browser` for the original challenges, `npm run test:cooking` for hands-on Career/Sandbox, and `npm run test:cooking-performance` for the real-time helper/rendering check. Set CHROMIUM if the browser executable differs from /usr/bin/chromium.

The original interaction rules remain in src/game.ts. src/cooking/session.ts adapts them to editable layouts and a shared player/helper world. campaign.ts handles simple currency, shifts, construction and persistence. ui.ts owns game screens; view.ts adapts state to the existing renderer. The original GLB chef, modular pizza layers, materials, kitchen environment and audio are reused. No backend or generative AI services are used.

See VALIDATION.md for measured checks and performance. The low setting caches the stationary 3D kitchen and draws moving characters, ingredients and pizzas with depth proxies. Higher settings render the full scene. Performance on the actual presentation laptop should be checked separately. The first release still uses simple aisle sharing rather than a physics collision system, and equipment variants reuse the coherent original model family.

## A day on Basil Street

The menu shows the same block used for Career and Sandbox. Choose **City** in planning to see the exterior, or during service to see the activity around the open kitchen. **Center** brings you back. Build gives a steeper camera and a placement grid. Expand kitchen previews the new column before purchase. The lot, lobby, opening, surrounding streets and buildings adapt to the footprint. The roof is cut away throughout service. Right-click a station for its instructions. Station labels appear on hover, focus and important changes.

A new Career day lasts 300 seconds from 8 AM to 10 PM. Change the duration on the welcome screen. Existing saves retain their shift lengths. Sandbox defaults to 90 seconds for quick tests. Set the start hour, duration, weather and light preview in the Sandbox panel. The preview changes planning light only. Clear, overcast and light rain have identical demand. Decorative pedestrian and vehicle counts are capped by the graphics preset.

Customers walk in from the right, order and move into the lobby. Ticket names and brief speech bubbles connect orders to people. Scroll the ticket rail during busy periods. The first customer approaches during the countdown and the first order opens at time zero. Later orders activate after the person reaches the register. Each customer has a separate deadline. A correct delivery pays at the serving station. After the final pizza the customer walks to pickup, collects a box and exits. When all waiting places are full the outside line grows, and excess arrivals turn away.

The normal arrival curve rises around lunch and dinner. Choose Quiet, Normal, Busy, Lunch rush, Dinner rush or Custom. The Custom panel accepts eight relative demand percentages at two-hour intervals. Keep Natural arrivals enabled to use the curve. Disable it to run with the exact interval. Compare repeated shifts using the same settings, seed, stock, equipment types and recipes. Layout exports include planned arrival seconds and actual visits.

Run `node tests/city.mjs` against the production preview for the browser capture suite. See ART_DIRECTION.md and ASSET_MANIFEST.md for the city asset family.

## BUSA315 class demonstration

Choose Sandbox and expand **BUSA315 layout demo** in the welcome panel before dismissing it. Choose a trial, then Play shift. Each trial starts with the same menu, seed, stock and chef. Use the left preparation counter. The experiment in scripts/line-study.ts supplies station commands at the first available tick for six consecutive cheese pizzas. Run `node_modules/.bin/vite-node scripts/line-study.ts` to reproduce the measurements. The main game always needs a player.

**Team** pauses service for helper settings. **Focus** or **H** hides the helpers and customer labels while their work continues. Hover a station to see its name, stock and availability at the top of the screen. Low bins show remaining portions at three or fewer. An exclamation mark means empty, and a cross means the store has run out. Press **F** or click the stock alert with empty hands and no queued jobs to walk to storage and refill from remaining supplies. An empty station can also be refilled directly. Buy depleted ingredients between shifts.

## Install on iPhone

Open the hosted game in Safari. Use Share → Add to Home Screen, enable Open as Web App if offered, and tap Add. Launch from the icon once while online. In Settings, wait for “Saved for offline play on this device.” Saves belong to the current browser or installed app. Export a backup in Save before switching devices or clearing site data.

Pinch to zoom and drag to pan. Tap stations directly to queue up to ten actions. Tap the curved arrow to remove the last waiting action. Camera controls include a quarter turn and recentering. Swipe order tickets to see the rest. To place equipment, select a tile, rotate as needed, and confirm. The game pauses when you switch apps during a cooking shift.

Run `npm ci`, `npm test`, and `npm run build`. Publish **all** files in dist together over HTTPS. The build creates a scoped service worker with a version derived from the app and icons. A local HTML file alone cannot install the PWA. To test touch controls with Chromium, run `npm run preview` and in another terminal run `TEST_URL=http://localhost:4000/ node tests/mobile.mjs`.
