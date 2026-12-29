## Working in uiora

Read `CLAUDE.md` first; it is the source of truth for this repo. This section only
restates what an agent needs at the point of action.

- Use Node.js 24 or later. `registry/registry.ts` is the single entry point. Export `item` from one
  `registry/items/<kind>/<name>.ts` file per installable item. The loader
  derives the name and kind. Keep the four directories flat. Order by
  `component`, `block`, `screen`, `ai`, then by install name.
- Use `libraryItems` for browsing and `componentItems` for ordinary components.
  Use the full `registry` for exact lookups and installs, including utilities.
  Use bilingual descriptions and usage guidance for search. The loader rejects
  manually supplied `name`, `kind`, `target` and legacy `category` fields.
- Registry source uses relative imports (`../lib/cx`), never `@/`. Style only with
  semantic tokens from `foundation.css`: no hex, no arbitrary font sizes, no
  gradients, no `0.3s ease`; mix colors with `color-mix(in oklab, ...)`, not
  `in oklch`.
- The loader supplies standard files, targets and block sample data. Declare
  local additions in `extraFiles`, shared hooks in `sharedFiles`, and custom
  demo data in `sampleData`. Declare all npm and registry dependencies.
- Under `registry/uiora/`, place source in `<name>/` for components,
  `blocks/<name>/` for blocks, `screen/<name>/` for screens and `ai/<name>/`
  for AI items. Use a globally unique kebab-case name. Put preview demos
  in `preview/demos/<name>.tsx`. See the [registry guide](CLAUDE.md#注册表与分发).
- Run `npm run check` before finishing. It includes independent installation
  checks, registry and preview builds, and artifact verification.
- For public API changes, sync the consumer in the same batch. In `uiora-web/`,
  run `npm run generate:registry` and `npm run generate:docs`, update the docs,
  and run the site checks.
