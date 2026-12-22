## Working in uiora

Read `CLAUDE.md` first; it is the source of truth for this repo. This section only
restates what an agent needs at the point of action.

- `registry/registry.ts` is the single source of truth for the component list,
  categories, dependencies, file targets, and `whenToUse`. Sidebar, overview,
  detail pages, and the `/r` distribution entry all derive from it. Never create
  a parallel list.
- Registry source uses relative imports (`../lib/cx`), never `@/`. Style only with
  semantic tokens from `foundation.css`: no hex, no arbitrary font sizes, no
  gradients, no `0.3s ease`; mix colors with `color-mix(in oklab, ...)`, not
  `in oklch`.
- Any new file (hook, subcomponent, extra css) must be added to that item's
  `files`.
- New components land at `registry/uiora/<name>/<name>.tsx` + `<name>.module.css`;
  `name`, directory, and URL must match (lowercase, kebab-case).
- Before finishing: `npm run check` (typecheck + lint + check:registry +
  check:install).
