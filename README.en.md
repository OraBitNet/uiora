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

Use React 19.2 or later. For the CLI, use a Node.js version supported by your installed shadcn release. This repository uses Node.js 24 or later.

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

`foundation` is required: it provides every semantic token, the themes and the focus ring. The CLI installs each item’s declared dependencies, including `@uiora/cx` where needed.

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

Without the CLI, fetch any item from `https://registry.orabit.net/r/<name>.json` and copy each file to its `target`. Install the npm packages in `dependencies` and follow `registryDependencies` recursively. Next.js and Vite differ only in the alias and import location; Vite needs `@` mapped to the project root in `vite.config`.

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

The docs site combines props from the installed source, demos from [preview/demos](./preview/demos) and accessibility notes maintained in [uiora-web](https://github.com/OraBitNet/uiora-web).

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

Set `data-theme="dark"` for dark mode. The default accent is `blue`. Set `data-accent` to `neutral`, `violet`, `blue`, `green`, `amber`, `orange`, `coral` or `rose`.

Spacing, radii, control heights, type scale and motion are tokens too: `--space-*`, `--radius-*`, `--control-height-*`, `--text-*`, `--duration-*`, `--ease-*`. Every transition and animation uses them and collapses to a fade under `prefers-reduced-motion: reduce`.

## Components

The sidebar groups items by `kind` in the order [components](https://ui.orabit.net/components), [blocks](https://ui.orabit.net/blocks), [screens](https://ui.orabit.net/screens) and AI. Each list is sorted by install name. An empty AI tab means there are currently no AI items.

Use MCP `list_components` with `kind` set to `component`, `block`, `screen` or `ai`. For topics previously passed as `category`, send a `query` to `search_components`. The full registry also includes tokens and utilities available by name through `get_component` and `get_install_command`. [Registry index](https://registry.orabit.net/r/registry.json) · [MCP and Skill setup](https://ui.orabit.net/docs/ai)

Use `npx shadcn@latest add @uiora/<name>` for any item. A block's `.data.ts` file is demo data and is copied with the block; the component imports it relatively. After replacing the data, merge or delete the file and remove the matching import. The `settings-page` save shortcut supports both `Ctrl+S` (Windows / Linux) and `Cmd+S` (macOS) and intercepts the browser save dialog.

## Repository layout

```text
registry/
  registry.ts             single registry entry point, discovers declarations by kind
  core.ts                 public types and queries
  helpers.ts              file and installation path conventions
  items/<kind>/<name>.ts  one declaration per installable item
  uiora/
    foundation.css        all design tokens, themes, focus ring
    lib/cx.ts             class name helper
    lib/motion-tokens.ts  shared motion presets
    lib/use-copy-feedback.ts  copy feedback helper
    <name>/<name>.tsx     component source
    <name>/<name>.module.css  component styles
preview/demos/<name>.tsx  source for previews and generated examples
scripts/
  build-registry.mjs      generates public/r/*.json and public/llms.txt
  build-preview.mjs       builds public/preview/ and its index
  check-registry.mjs      validates registry against source
  test-install.mjs        install smoke test: copy by target and verify imports
types/css.d.ts            minimal CSS Modules typings
public/r/                 build output, gitignored
.github/assets/           README banner and showcase images
```

## Local development

Use Node.js 24 or later. Run the following commands in `uiora/`.

```bash
npm ci
npm run check
```

The full check runs TypeScript, lint, tests, per-item dependency checks, shadcn validation, preview builds and artifact verification. For a quick check while editing a declaration, run `npm run check:registry` and `npm run check:install`.

1. Register each item by exporting `item` in `registry/items/<kind>/<name>.ts`. The directory sets the kind and the file name sets the install name. See [button.ts](./registry/items/component/button.ts) and [sidebar.ts](./registry/items/block/sidebar.ts).
2. Declare dependencies and bilingual usage guidance. Standard TSX, CSS and block sample data paths are automatic. Use `extraFiles` for local additions, `sharedFiles` for shared hooks and `sampleData` for custom demo data. Keep preview demos in `preview/demos/`.
3. Run `npm run check` in the library. In the adjacent docs repository, run `npm run generate:registry`, `npm run generate:docs` and `npm run check`. Start the site with `npm run dev`. [Docs repository](https://github.com/OraBitNet/uiora-web)

## Distribution artifacts

`npm run registry:build` writes each installable item to `public/r/<name>.json` and produces the registry, catalog, manifest, signatures, changelog and standalone TypeScript snapshot in `public/r/`. The browsable index lives at `public/llms.txt`. Run `npm run preview:build` for `public/preview/`. After both builds, `npm run check:artifacts` verifies the output. `npm run registry:clean` removes `public/r/`, `public/preview/` and `public/llms.txt`.

Pushing to `main` builds and publishes to Cloudflare Pages through GitHub Actions; `public/_headers` sets CORS and caching.

## Related repository

| Repository | Responsibility |
| --- | --- |
| uiora (this one) | Component source, tokens, registry declarations and distribution checks |
| [uiora-web](https://github.com/OraBitNet/uiora-web) | Docs, examples, props tables, MCP 2026-07-28, Skills over MCP and two static Skill packages |

## Contributing

- Open an issue to align on scope before implementing
- One PR does one thing; new components update the registry, file list and dependencies together
- Public API changes need matching props, accessibility notes and examples in uiora-web, with cross-referenced PRs
- Run `npm run check` before submitting
- Participation is governed by the [Code of Conduct](./CODE_OF_CONDUCT.md)

Development conventions are in [CLAUDE.md](./CLAUDE.md); the full workflow is in [docs/development-workflow.md](./docs/development-workflow.md).

## License

[MIT](./LICENSE) © 2026 uiora contributors
