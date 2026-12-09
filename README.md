# Good Healthy Fix

A Pinterest-first catalogue of recipes and cooking videos. Edit recipe-data.json for archive titles, category assignments, kitchen notes and source Pin IDs. Add or update complete written versions in recipe-upgrades.json. The three original recipe pages supply their existing written recipe cards.

Build with `node build.cjs .`. The generated site lives in `publish/`.

## Affiliate placement

The catalogue and individual recipe pages have optional inline sections. Add real merchant links to affiliate-links.json only when your program has approved those links. Empty sections are omitted. The generator places a plain-language commission disclosure immediately before any product links and marks them sponsored.

Use the `catalogue` array for general recommendations and the `recipes` object for a recipe by slug. Each entry needs a `name` and an HTTPS `url`. You may add a short `note` explaining how the tool is useful in that recipe. For example, a rimmed baking sheet and an oven-safe rack are relevant to the cornflake tenders. Keep links out of the ingredient and method copy.

Pin visitors should land on the exact recipe they saw. The published recipe URLs stay stable across builds. Illustrative food photos credit Wikimedia Commons contributors, and archive pages link back to the source pin. Written versions developed for this site are labeled separately from the clip that inspired them.
