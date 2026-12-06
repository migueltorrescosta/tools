# tools

A collection of small browser tools built with SvelteKit 2, Svelte 5 and TypeScript, deployed as a Cloudflare Worker. Everything runs client-side; there is no backend or database.

## Tools

Every tool is listed, with a one-line description, on the index page at https://tools.mptc.uk, generated from `routes` in `src/lib/routes.ts` (add new tools there; `src/lib/routes.spec.ts` fails when a route directory is missing from it). Some tools have notes in `docs/<tool>.md`.

## Setup

Requires the Node version in `.nvmrc` and pnpm. Use pnpm only; the repo tracks `pnpm-lock.yaml`.

```sh
pnpm install
pnpm exec playwright install chromium   # browser for component and e2e tests
pnpm dev                                # http://localhost:5173
```

## Quality gates

Run all of these before committing:

```sh
pnpm test:unit         # Vitest, runs once: node specs plus Svelte component specs in Chromium
pnpm run check         # svelte-check, strict TypeScript
pnpm run lint          # Prettier and ESLint
pnpm test:e2e          # Playwright, one suite per route under src/routes/<route>/e2e/
```

`pnpm test:unit:watch` reruns the unit specs on change. `pnpm test` runs the unit and e2e suites together. Set `CI=1` for e2e runs so Playwright starts its own dev server instead of reusing whatever already listens on port 5173.

CI: `.github/workflows/ci.yml` runs check, lint, unit, build and e2e on every pull request. Cloudflare Workers Builds deploys `main`.

## Layout

- `src/routes/<tool>/`: one SvelteKit page per tool, with its e2e suite in `e2e/`.
- `src/lib/`: tool logic lives in `src/lib/<tool>/` or `src/lib/<tool>.ts`; a route may keep route-only helpers in `src/routes/<tool>/lib/`; specs sit next to the module they test. Bundled data is in `src/lib/data/`.
- `src/lib/ui/` and `src/lib/styles/`: shared components and design tokens (light/dark via `light-dark()`); pages use these instead of their own colours.
- `static/`: static assets.

## Build and deploy

```sh
pnpm run build     # builds with @sveltejs/adapter-cloudflare
pnpm run preview   # builds, then serves the Worker locally with wrangler
pnpm run deploy    # builds and runs wrangler deploy
```

`wrangler.jsonc` holds the Worker configuration. No route reads `platform`, so `App.Platform` in `src/app.d.ts` is left empty; the comment there says how to type bindings when one is needed. `pnpm run gen` writes the git-ignored `worker-configuration.d.ts` for reference only: the type check does not read it.
