<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner.png">
    <img alt="uiora: build interfaces that feel finished" src="./.github/assets/banner.png" width="100%">
  </picture>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://registry.orabit.net"><img alt="shadcn registry: @uiora" src="https://img.shields.io/badge/shadcn%20registry-%40uiora-111111?style=flat-square"></a>
  <img alt="131 components" src="https://img.shields.io/badge/components-131-7747ff?style=flat-square">
  <img alt="22 categories" src="https://img.shields.io/badge/categories-22-7747ff?style=flat-square">
  <img alt="React 19.2+" src="https://img.shields.io/badge/React-19.2%2B-111111?style=flat-square">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="#components"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="#theming-and-tokens"><b>Theming</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/OraBitNet/uiora-web"><b>Docs source</b></a>
</p>

<p align="center"><b>English</b> · <a href="./README.md">中文</a></p>

uiora is a React component library distributed as a shadcn registry. Every component is source you own: plain CSS Modules built on a small set of semantic tokens, motion that respects reduced motion, and documented keyboard and screen-reader behavior. Install with the shadcn CLI, or copy the files straight into your project. Works with Next.js and Vite, no Tailwind.

- **Semantic tokens**: color, type, spacing, radii, shadows and motion live in `foundation.css`
- **Two themes, eight accents**: switch with `data-theme` and `data-accent`, no component changes
- **Accessibility first**: keyboard focus, accessible names, loading focus and reduced motion are part of the contract
- **No Tailwind**: native CSS + CSS Modules, zero style runtime
- **The code is yours**: installed into `components/uiora/`, edit it freely, no upstream lock-in

## Showcase

<table>
  <tbody>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/cover-flow-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/cover-flow-light.webp">
          <img alt="Cover flow" src="./.github/assets/showcase/cover-flow-light.webp" width="100%">
        </picture>
        <br><sub><b>Cover flow</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/donut-chart-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/donut-chart-light.webp">
          <img alt="Donut chart" src="./.github/assets/showcase/donut-chart-light.webp" width="100%">
        </picture>
        <br><sub><b>Donut chart</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/billing-toggle-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/billing-toggle-light.webp">
          <img alt="Billing toggle" src="./.github/assets/showcase/billing-toggle-light.webp" width="100%">
        </picture>
        <br><sub><b>Billing toggle</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/orbit-logos-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/orbit-logos-light.webp">
          <img alt="Orbit logos" src="./.github/assets/showcase/orbit-logos-light.webp" width="100%">
        </picture>
        <br><sub><b>Orbit logos</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/wallet-stack-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/wallet-stack-light.webp">
          <img alt="Wallet stack" src="./.github/assets/showcase/wallet-stack-light.webp" width="100%">
        </picture>
        <br><sub><b>Wallet stack</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/line-chart-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/line-chart-light.webp">
          <img alt="Line chart" src="./.github/assets/showcase/line-chart-light.webp" width="100%">
        </picture>
        <br><sub><b>Line chart</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/number-field-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/number-field-light.webp">
          <img alt="Number field" src="./.github/assets/showcase/number-field-light.webp" width="100%">
        </picture>
        <br><sub><b>Number field</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/activity-rings-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/activity-rings-light.webp">
          <img alt="Activity rings" src="./.github/assets/showcase/activity-rings-light.webp" width="100%">
        </picture>
        <br><sub><b>Activity rings</b></sub>
      </td>
    </tr>
  </tbody>
</table>

## Contents

- [Install](#install)
- [Usage](#usage)
- [Theming and tokens](#theming-and-tokens)
- [Components](#components)
- [Repository layout](#repository-layout)
- [Local development](#local-development)
- [Distribution artifacts](#distribution-artifacts)
- [Related repository](#related-repository)
- [Contributing](#contributing)
- [License](#license)

## Install

Requires React 19.2 or later (`useEffectEvent`); the shadcn CLI needs Node.js 18 or later.

Register the registry in `components.json`:

```json
{
  "registries": {
    "@uiora": "https://registry.orabit.net/r/{name}.json"
  }
}
```

Install the token layer and the components you need:

```bash
npx shadcn@latest add @uiora/foundation
npx shadcn@latest add @uiora/button
```

`foundation` is required: it provides every semantic token, the themes and the focus ring. Other components depend on `@uiora/cx`, which the CLI brings in automatically.

Import the tokens once, in your root layout or global stylesheet, after your own theme file so these roles win:

```tsx
import "@/components/uiora/foundation.css";
```

Components install as ordinary source, import them through your alias:

```tsx
import { Button } from "@/components/uiora/button/button";

export function Actions() {
  return <Button>Save changes</Button>;
}
```

Without the CLI, fetch any item from `https://registry.orabit.net/r/<name>.json` and copy it into `components/uiora/<name>/`. Next.js and Vite differ only in the alias and import location; Vite needs `@` mapped to the project root in `vite.config`.

## Usage

Components are named exports that work controlled or uncontrolled, so use them like local components:

```tsx
import { Switch } from "@/components/uiora/switch/switch";

export function Preview() {
  const [on, setOn] = React.useState(true);

  return (
    <Switch
      checked={on}
      onCheckedChange={setOn}
      aria-label="Enable notifications"
    />
  );
}
```

Props tables, accessibility notes and runnable examples live in the docs source [uiora-web](https://github.com/OraBitNet/uiora-web).

## Theming and tokens

Components only consume semantic roles and never hard-code colors. Theming is one attribute on `html`:

```html
<html data-theme="dark" data-accent="violet">
```

| Token | Role |
| --- | --- |
| `--background` | Page background |
| `--surface` | Cards, panels, input fills |
| `--border` | Dividers and strokes |
| `--foreground` | Primary text |
| `--text-secondary` | Secondary text |
| `--accent` / `--accent-strong` / `--accent-subtle` | Accent and its shades |
| `--accent-foreground` | Text on accent fills |
| `--danger` | Destructive semantics |

Theme: `data-theme="dark"`. Accents: `data-accent` accepts `neutral`, `violet` (default), `blue`, `green`, `amber`, `orange`, `coral` and `rose`.

Spacing, radii, control heights, type scale and motion are tokens too: `--space-*`, `--radius-*`, `--control-height-*`, `--text-*`, `--duration-*`, `--ease-*`. Every transition and animation uses them and collapses to a fade under `prefers-reduced-motion: reduce`.

## Components

159 registry items in total: 131 UI components across 22 categories, plus four foundation items (foundation, cx, motion-tokens, chart-primitives) and 24 blocks (authentication 10, settings 9, media 1, app shell 4). The table below lists the 131 components and four foundation items; blocks follow the table. Titles, descriptions, dependencies and install targets are declared in `registry/registry.ts`; the docs site derives from it. Every name below installs with `npx shadcn@latest add @uiora/<name>`.

| Category | Components |
| --- | --- |
| Foundation | [foundation](https://ui.orabit.net/components/foundation), [cx](https://ui.orabit.net/components/cx), [motion-tokens](https://ui.orabit.net/components/motion-tokens) |
| Buttons | [button](https://ui.orabit.net/components/button), [action-button](https://ui.orabit.net/components/action-button), [split-button](https://ui.orabit.net/components/split-button), [button-group](https://ui.orabit.net/components/button-group), [floating-button-group](https://ui.orabit.net/components/floating-button-group), [expanding-button-group](https://ui.orabit.net/components/expanding-button-group), [copy-button](https://ui.orabit.net/components/copy-button), [confirm-morph](https://ui.orabit.net/components/confirm-morph), [action-swap](https://ui.orabit.net/components/action-swap), [icon-morph](https://ui.orabit.net/components/icon-morph) |
| Gestures | [hold-to-confirm](https://ui.orabit.net/components/hold-to-confirm), [swipe-actions](https://ui.orabit.net/components/swipe-actions), [reactions](https://ui.orabit.net/components/reactions) |
| Menus | [dropdown-menu](https://ui.orabit.net/components/dropdown-menu), [context-menu](https://ui.orabit.net/components/context-menu), [user-menu](https://ui.orabit.net/components/user-menu) |
| Text input | [input](https://ui.orabit.net/components/input), [form-field](https://ui.orabit.net/components/form-field), [textarea](https://ui.orabit.net/components/textarea), [password-field](https://ui.orabit.net/components/password-field), [password-strength](https://ui.orabit.net/components/password-strength), [search-field](https://ui.orabit.net/components/search-field), [expanding-search](https://ui.orabit.net/components/expanding-search), [inline-edit](https://ui.orabit.net/components/inline-edit), [number-field](https://ui.orabit.net/components/number-field), [money-input](https://ui.orabit.net/components/money-input), [phone-input](https://ui.orabit.net/components/phone-input), [scrub-input](https://ui.orabit.net/components/scrub-input), [tag-input](https://ui.orabit.net/components/tag-input), [mention-input](https://ui.orabit.net/components/mention-input), [shortcut-recorder](https://ui.orabit.net/components/shortcut-recorder) |
| Selection | [select](https://ui.orabit.net/components/select), [combobox](https://ui.orabit.net/components/combobox), [multi-select](https://ui.orabit.net/components/multi-select), [morph-select](https://ui.orabit.net/components/morph-select), [chip-group](https://ui.orabit.net/components/chip-group) |
| Switches | [switch](https://ui.orabit.net/components/switch), [checkbox](https://ui.orabit.net/components/checkbox), [radio-group](https://ui.orabit.net/components/radio-group), [radio-cards](https://ui.orabit.net/components/radio-cards), [segmented-control](https://ui.orabit.net/components/segmented-control), [toggle-group](https://ui.orabit.net/components/toggle-group), [rating](https://ui.orabit.net/components/rating), [billing-toggle](https://ui.orabit.net/components/billing-toggle) |
| Sliders | [slider](https://ui.orabit.net/components/slider), [elastic-slider](https://ui.orabit.net/components/elastic-slider), [range-histogram-slider](https://ui.orabit.net/components/range-histogram-slider), [ruler-slider](https://ui.orabit.net/components/ruler-slider), [window-range](https://ui.orabit.net/components/window-range), [lens-range](https://ui.orabit.net/components/lens-range) |
| Pickers | [calendar](https://ui.orabit.net/components/calendar), [date-picker](https://ui.orabit.net/components/date-picker), [date-range-picker](https://ui.orabit.net/components/date-range-picker), [time-picker](https://ui.orabit.net/components/time-picker), [color-picker](https://ui.orabit.net/components/color-picker), [emoji-picker](https://ui.orabit.net/components/emoji-picker) |
| Editing | [rich-text-editor](https://ui.orabit.net/components/rich-text-editor), [signature-pad](https://ui.orabit.net/components/signature-pad), [file-dropzone](https://ui.orabit.net/components/file-dropzone), [avatar-upload](https://ui.orabit.net/components/avatar-upload) |
| Navigation | [tabs](https://ui.orabit.net/components/tabs), [breadcrumb](https://ui.orabit.net/components/breadcrumb), [pagination](https://ui.orabit.net/components/pagination), [mega-menu-morph](https://ui.orabit.net/components/mega-menu-morph), [toc-progress](https://ui.orabit.net/components/toc-progress) |
| Disclosure | [accordion](https://ui.orabit.net/components/accordion), [expandable-card](https://ui.orabit.net/components/expandable-card), [expandable-text](https://ui.orabit.net/components/expandable-text), [resizable-panels](https://ui.orabit.net/components/resizable-panels), [scroll-area](https://ui.orabit.net/components/scroll-area) |
| Overlays | [dialog](https://ui.orabit.net/components/dialog), [drawer](https://ui.orabit.net/components/drawer), [bottom-sheet](https://ui.orabit.net/components/bottom-sheet), [popover](https://ui.orabit.net/components/popover), [hover-card](https://ui.orabit.net/components/hover-card), [tooltip](https://ui.orabit.net/components/tooltip), [share-access](https://ui.orabit.net/components/share-access), [confirm-popover](https://ui.orabit.net/components/confirm-popover) |
| Messaging | [alert](https://ui.orabit.net/components/alert), [toast](https://ui.orabit.net/components/toast), [toast-stack](https://ui.orabit.net/components/toast-stack), [announcement-bar](https://ui.orabit.net/components/announcement-bar), [cookie-consent](https://ui.orabit.net/components/cookie-consent), [undo-toast](https://ui.orabit.net/components/undo-toast) |
| Progress | [progress](https://ui.orabit.net/components/progress), [skeleton](https://ui.orabit.net/components/skeleton), [stepper](https://ui.orabit.net/components/stepper), [countdown](https://ui.orabit.net/components/countdown), [usage-meter](https://ui.orabit.net/components/usage-meter), [onboarding-checklist](https://ui.orabit.net/components/onboarding-checklist) |
| Avatars | [avatar](https://ui.orabit.net/components/avatar), [avatar-group](https://ui.orabit.net/components/avatar-group), [badge](https://ui.orabit.net/components/badge), [kbd](https://ui.orabit.net/components/kbd), [presence-stack](https://ui.orabit.net/components/presence-stack) |
| Cards | [card](https://ui.orabit.net/components/card), [metric-card](https://ui.orabit.net/components/metric-card), [empty-state](https://ui.orabit.net/components/empty-state), [metric-ticker](https://ui.orabit.net/components/metric-ticker) |
| Charts | [chart-primitives](https://ui.orabit.net/components/chart-primitives), [line-chart](https://ui.orabit.net/components/line-chart), [bar-chart](https://ui.orabit.net/components/bar-chart), [sparkline](https://ui.orabit.net/components/sparkline), [donut-chart](https://ui.orabit.net/components/donut-chart), [streamgraph](https://ui.orabit.net/components/streamgraph), [brush-chart](https://ui.orabit.net/components/brush-chart), [waffle-chart](https://ui.orabit.net/components/waffle-chart), [slope-chart](https://ui.orabit.net/components/slope-chart), [gauge](https://ui.orabit.net/components/gauge), [activity-heatmap](https://ui.orabit.net/components/activity-heatmap), [animated-counter](https://ui.orabit.net/components/animated-counter), [ridgeline](https://ui.orabit.net/components/ridgeline), [treemap](https://ui.orabit.net/components/treemap), [split-bar](https://ui.orabit.net/components/split-bar) |
| Tables | [sortable-data-table](https://ui.orabit.net/components/sortable-data-table), [tree-table](https://ui.orabit.net/components/tree-table), [tree-view](https://ui.orabit.net/components/tree-view), [reorderable-list](https://ui.orabit.net/components/reorderable-list), [filter-toolbar](https://ui.orabit.net/components/filter-toolbar), [code-block](https://ui.orabit.net/components/code-block), [json-viewer](https://ui.orabit.net/components/json-viewer) |
| Activity | [timeline](https://ui.orabit.net/components/timeline), [comment-thread](https://ui.orabit.net/components/comment-thread), [chat-thread](https://ui.orabit.net/components/chat-thread) |
| Media | [image-compare](https://ui.orabit.net/components/image-compare), [carousel](https://ui.orabit.net/components/carousel), [card-stack](https://ui.orabit.net/components/card-stack) |
| Text effects | [in-view-title](https://ui.orabit.net/components/in-view-title), [text-reveal](https://ui.orabit.net/components/text-reveal), [text-morph](https://ui.orabit.net/components/text-morph), [text-shimmer](https://ui.orabit.net/components/text-shimmer), [wave-text](https://ui.orabit.net/components/wave-text) |

24 blocks (authentication 10, settings 9, media 1, app shell 4) are not listed above; they install with the same `@uiora/<name>` form. See [Blocks](https://ui.orabit.net/blocks). A block's `.data.ts` file is demo data and is copied with the block; the component imports it relatively. After replacing the data, merge or delete the file and remove the matching import. The `settings-page` save shortcut supports both `Ctrl+S` (Windows / Linux) and `Cmd+S` (macOS) and intercepts the browser save dialog.

## Repository layout

```text
registry/
  registry.ts             registry, the single source of truth for distribution
  uiora/
    foundation.css        all design tokens, themes, focus ring
    lib/cx.ts             class name helper
    lib/motion-tokens.ts  shared motion presets
    lib/use-copy-feedback.ts  copy feedback helper
    <name>/<name>.tsx     component source
    <name>/<name>.module.css  component styles
scripts/
  build-registry.mjs      generates public/r/*.json
  check-registry.mjs      validates registry against source
  test-install.mjs        install smoke test: copy by target and verify imports
types/css.d.ts            minimal CSS Modules typings
public/r/                 build output, gitignored
.github/assets/           README banner and showcase images
```

## Local development

Requires Node.js 22.18 or later (the check scripts rely on native TypeScript type stripping).

```bash
npm install
npm run check            # typecheck + lint + test + registry + install smoke test
npm run registry:build   # generates public/r/*.json
npm run registry:clean   # removes public/r
```

Individual commands:

```bash
npm run typecheck
npm run lint
npm run check:registry
npm run check:install
```

This repository has no dev server: preview components through [uiora-web](https://github.com/OraBitNet/uiora-web), which pulls the published artifacts into `registry/` and renders them.

## Distribution artifacts

`npm run registry:build` expands every item declared in `registry.ts` into `public/r/<name>.json` with file contents inlined, plus the `public/r/registry.json` index, `public/r/registry-meta.json` and `public/r/llms.txt`. The output is deployed as a static site at `registry.orabit.net`, ready for per-item shadcn installs and for AI clients to read directly.

Pushing to `main` builds and publishes to Cloudflare Pages through GitHub Actions; `public/_headers` sets CORS and caching.

## Related repository

| Repository | Responsibility |
| --- | --- |
| uiora (this one) | Component source, tokens, registry declarations and distribution checks |
| [uiora-web](https://github.com/OraBitNet/uiora-web) | Docs site, examples, props tables and the `/r` distribution entry |

## Contributing

- Open an issue to align on scope before implementing
- One PR does one thing; new components update the registry, file list and dependencies together
- Public API changes need matching props, accessibility notes and examples in uiora-web, with cross-referenced PRs
- Run `npm run check` before submitting
- Participation is governed by the [Code of Conduct](./CODE_OF_CONDUCT.md)

Development conventions are in [CLAUDE.md](./CLAUDE.md); the full workflow is in [docs/development-workflow.md](./docs/development-workflow.md).

## License

[MIT](./LICENSE) © 2026 uiora contributors
