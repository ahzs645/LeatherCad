# LeatherCad

A web-based 2D CAD tool for leathercraft pattern design, built with React, TypeScript, and Vite.

LeatherCad is local-first. Drafting, the local library, recovery, file import/export,
printing and manufacturing run without a cloud account or backend. The current plan
uses no Convex deployment; see [the local workflow](docs/LOCAL_FIRST_WORKFLOW.md).

## Features

- [Wallet studio](docs/WALLET_STUDIO.md) in **Draft → Wallet studio**. Measure stills or video, edit two connected trifold constructions, trace mating seams in 3D, print a full-scale mock-up and export the CAD drawing or GLB.
- 2D pattern editor with analytic cubic/ellipse geometry, text, nested sketch groups and shape protection/opacity
- Analytic constraint/dimension engine API, plus editor alignment constraints
- Pattern grading
- Geometry import: JSON, native web LCAD, plain/observed-v1 sealed LCC, SVG, and ASCII DXF
- Pattern PDF import (**Output → Pattern PDF**): reads a published template sheet as pieces, stitch runs, seams, and folds
- Tracing import (reference overlays only, not editable geometry): raster images and PDF
- Export: SVG, PDF, DXF, JSON, LCAD, legacy LCC, and validated STL patterns/positioning jigs
- 3D preview via Three.js
- Template and leather catalog management
- Stitch hole rendering and cut line tools
- Nesting layout optimization
- Persistent selection of 20 interface locales, workflow-specific translations and English fallback
- Inactive optional cloud/community implementation; hosted sharing is deferred in the current local-first plan
- Draft recovery, acknowledged autosave, sign-in draft preservation and versioned library backup/restore
- Searchable settings, configurable wheel/trackpad/tool rail, workspace presets and direct phone file actions
- Reference-style drafting surface: dark grid, edge rulers, tool hint, single-key tools, per-tool options bar, numeric selection geometry, selection-aware menu, arithmetic in number fields and touch pinch/undo gestures ([details](docs/INTERFACE_IMPLEMENTATION_2026-11-01.md))
- Magnified aiming on the grid, layer menu, leather covered by clicking, and seams that close in 3D ([details](docs/LAYERS_LEATHER_GRID_3D_2026-12-30.md))

The **Output** ribbon includes **DXF In**, **Save LCAD**, **STL / Jig**, and
**Cloud**. On phones these workflows are under **Options → File → File tools → Apply**.
The observed sealed LCC v1 format has a verified read-only import path; unsupported
versions or payload features reject before changing the drawing. See the
[implementation report](docs/COFFEE_CAD_IMPLEMENTATION_2026-10-31.md),
[DXF format support](docs/DXF_IMPORT.md),
[language coverage](docs/LOCALIZATION.md), and
[cloud setup](docs/CLOUD_COMMUNITY.md) for supported behavior and limits.
The current interface/options and feature backlog is in
[NEXT_PARITY_PRIORITIES.md](docs/NEXT_PARITY_PRIORITIES.md).
The [follow-up implementation report](docs/FOLLOWUP_IMPLEMENTATION_2026-10-31.md)
records the subsequent fixes, interface improvements, manufacturing controls and
verification. The earlier [analysis](docs/REMAINING_PARITY_ANALYSIS_2026-10-31.md)
preserves the baseline findings that drove this work. Cloud activation is deferred;
the [provider-specific runbook](docs/CLOUD_DEPLOYMENT_RUNBOOK.md) is maintainer reference.

The [remaining-limits follow-up](docs/REMAINING_LIMITS_IMPLEMENTATION_2026-11-01.md)
records verified sealed import, print scale/calibration fixes, native constraint
engine extensions, finishing support, specialist translations and cloud activation
tooling. The [paper/device kit](docs/PHYSICAL_DEVICE_ACCEPTANCE.md) provides printable
calibration artifacts and the real-device acceptance walkthrough.

## Getting Started

LeatherCad consumes the shared [Atelier](https://github.com/ahzs645/atelier) CAD editor
runtime as a sibling checkout through pnpm `link:` dependencies — the same setup Seamer
Studio uses. Clone both repositories next to each other:

```bash
git clone https://github.com/ahzs645/atelier.git
git clone https://github.com/ahzs645/LeatherCad.git
cd atelier && pnpm install && cd ../LeatherCad
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.
See [`docs/ATELIER.md`](docs/ATELIER.md) for how the engine is consumed and the
staged adoption plan, [`docs/FOLD_DRAPE_FOLLOW_UPS.md`](docs/FOLD_DRAPE_FOLLOW_UPS.md)
for what the simulated fold has shipped and what is still open on it, and
[`docs/SEAMER_FOLD_KERNEL_UPSTREAM.md`](docs/SEAMER_FOLD_KERNEL_UPSTREAM.md)
for the two engine defects that port owes upstream.

## Native AI Agent

LeatherCad can also run as a Node-served app with a native live AI Builder agent:

```bash
pnpm agent
```

This builds the app, serves `dist/`, and enables the AI Builder's **Native Live Agent** panel. Without `OPENAI_API_KEY`, it streams deterministic local leather-template drafts for testing the live canvas loop. With `OPENAI_API_KEY`, the server also asks the configured OpenAI model to refine the local draft before the final preview.

After a build, the same server can be started directly:

```bash
pnpm agent:serve -- --port 4177
```

The package exposes a `leathercad` bin, so local `npx`/package-runner workflows can start the same server entrypoint.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server with HMR |
| `pnpm build` | Type-check and build for production |
| `pnpm agent` | Build and run the Node native AI agent server |
| `pnpm agent:serve` | Serve an existing build with the native AI agent server |
| `pnpm preview` | Preview the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run tests |
| `pnpm test:ai-builder-benchmarks` | Validate AI Builder swarm benchmark outputs |
| `pnpm render:ai-builder-benchmarks` | Render swarm benchmark outputs into PNG/HTML previews |
| `pnpm pattern:pdf <file.pdf>` | Import a pattern PDF into an assembled project |
| `pnpm test:watch` | Run tests in watch mode |

### Measuring canvas panning

After `pnpm build`, run `node scripts/measure-canvas-pan.mjs > pan.json` from this directory. It uses Playwright Chromium on loopback. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium. Add `--headed` to check the browser's acceleration status with a display. Close other busy tabs and keep power and display settings fixed.

The default examples are the starter and the trifold with a hidden snap. Each gets two warmups and six recorded 50-move drags. Pass a different example ID such as `card-case` to test it alone. Repeat with `--reverse` to switch button order. Set `LEATHERCAD_PAN_DIST` to a second production build made with `pnpm build` to compare the same inputs across revisions.

Use the middle of each distribution and check the slowest release separately. Each window includes 300 ms after pointer release. Paint, raster and function totals sum task durations and can overlap. Dropped-frame events are Chromium trace counts. A missing event timestamp is reported as `null`. Compare like-for-like viewport, stitch counts, scale and acceleration state. These browser timings cannot measure physical display latency.

## Tech Stack

- **React 19** with TypeScript
- **[Atelier](https://github.com/ahzs645/atelier)** shared CAD editor runtime (`@atelier/*`, consumed as sibling source)
- **Vite** for bundling and dev server
- **Three.js** for 3D preview
- **Vitest** with happy-dom for testing
- **clipper-lib** for polygon boolean operations
- **opentype.js** for font parsing
- **pdfjs-dist** for PDF import

## Deployment

Automatically deployed to GitHub Pages on push to `main` via GitHub Actions.
