# Interactive cooking correction

The interactive gameplay specification supersedes the autonomous management expansion.

Career and Sandbox now run the original Game interactions through a new CookingSession. The player controls collection, ingredient application, cooking, packaging and delivery. The editor reuses validated grid placement, rotation, footprints, navigation and construction undo from the earlier implementation. A renderer adapter reuses the original chef model and modular food assets.

The former broad worker scheduler is no longer used for playable shifts. Helpers have specific responsibilities and cannot finalize new orders without player input. They share station locks and item state with the player. Oven assistance requires explicit release by the player. A finished-product counter provides a physical packaging handoff.

The menu no longer exposes management dashboards, finance tables, accelerated business simulation or headless experiments. Comparisons contain actual manually played attempts. Currency is a $500 cooking progression balance with order payments, tips, rewards, ingredient costs and wages.

Existing manual challenge behavior and storage remain intact. Cooking saves have their own version-3 key. Older business saves remain stored separately rather than being silently converted. The previous business modules and tests remain in the source archive because construction and navigation reuse them. They are not the playable game loop.
