# Nikolai Melnichenko

A personal site: who I am, what I work with and how to reach me.
Live at [www.nikolaidev.online](https://www.nikolaidev.online/).

There is also a [3D version](https://www.nikolaidev.online/3d/): a walk along the
coast with a cat, past three of the jobs and three of the projects. The scene is in
`src/walk/`, its texts in `src/data/walk.ts`. Job titles, dates and project links
come from the same files the main page uses.

## Built with

- Astro 7, static output, no client-side framework
- TypeScript in strict mode, except the 3D scene, which is still plain JavaScript
- three.js, loaded only at `/3d/`
- Plain CSS, no CSS framework: scoped `<style>` in each component, shared tokens
  and cascade layers in `src/styles/`, light and dark themes through `light-dark()`
- Astro content collections with Zod schemas
- Orbitron, Inter and Roboto Mono, self-hosted through Astro's fonts API
- Astro's built-in CSP, with script and style hashes worked out at build time
- Playwright for end-to-end tests, Biome for linting and formatting
- GitHub Actions for CI and deploys to GitHub Pages

## Running it

Needs Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

The dev server runs at http://localhost:4321/.

`pnpm build` and `pnpm preview` show the production build. `pnpm lint`,
`pnpm typecheck` and `pnpm test` are what CI runs.
