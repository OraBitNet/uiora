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
  <img alt="101 components" src="https://img.shields.io/badge/components-101-7747ff?style=flat-square">
  <img alt="17 categories" src="https://img.shields.io/badge/categories-17-7747ff?style=flat-square">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111?style=flat-square">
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

Requires React 19; the shadcn CLI needs Node.js 18 or later.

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

101 items across 17 categories. Titles, descriptions, dependencies and install targets are declared in `registry/registry.ts`; the docs site derives from it. Every name below installs with `npx shadcn@latest add @uiora/<name>`.

| Category | Components |
| --- | --- |
| Foundation | `foundation` (token layer), `cx`, `motion-tokens` |
| Buttons | `button`, `action-button`, `split-button`, `button-group`, `floating-button-group`, `expanding-button-group`, `copy-button`, `confirm-morph`, `action-swap`, `icon-morph` |
| Gestures | `hold-to-confirm`, `swipe-actions`, `reactions` |
| Menus | `dropdown-menu`, `context-menu`, `user-menu` |
| Text input | `input`, `textarea`, `password-field`, `password-strength`, `search-field`, `expanding-search`, `inline-edit`, `number-field`, `money-input`, `phone-input`, `scrub-input`, `tag-input`, `mention-input`, `shortcut-recorder` |
| Selection | `select`, `combobox`, `multi-select`, `morph-select`, `chip-group` |
| Switches | `switch`, `checkbox`, `radio-group`, `radio-cards`, `segmented-control`, `toggle-group`, `rating`, `billing-toggle` |
| Sliders | `slider`, `elastic-slider`, `range-histogram-slider`, `ruler-slider`, `window-range`, `lens-range` |
| Pickers | `calendar`, `date-picker`, `date-range-picker`, `time-picker`, `color-picker`, `emoji-picker` |
| Editing | `rich-text-editor`, `signature-pad`, `file-dropzone`, `avatar-upload` |
| Navigation | `tabs`, `breadcrumb`, `pagination`, `mega-menu-morph`, `toc-progress` |
| Disclosure | `accordion`, `expandable-card`, `expandable-text`, `resizable-panels`, `scroll-area` |
| Overlays | `dialog`, `drawer`, `bottom-sheet`, `popover`, `hover-card`, `tooltip`, `share-access`, `confirm-popover` |
| Messaging | `alert`, `toast`, `toast-stack`, `announcement-bar`, `cookie-consent`, `undo-toast` |
| Progress | `progress`, `skeleton`, `stepper`, `countdown`, `usage-meter`, `onboarding-checklist` |
| Avatars | `avatar`, `avatar-group`, `badge`, `kbd`, `presence-stack` |
| Cards | `card`, `metric-card`, `empty-state`, `metric-ticker` |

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
npm run check            # typecheck + lint + registry + install smoke test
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