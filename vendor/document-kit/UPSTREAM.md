# document-kit

Vendored from the document-kit repository at commit
`de7b02a5fd23681442d99e0958643584f52d0b18` (MIT; `LICENSE`). Its layout engine
is reamkit (MIT, Alexandr Krassavin; `NOTICE-REAMKIT.md`).

`runtime/` is the kit's own library build (`vite build --minify` with its
`vite.config.ts`), cut down to the files reachable from the entries below. The
copy here is the one Knitterer vendors at that commit, file for file.

| entry | used by |
|---|---|
| `document-kit` (`runtime/index.js`) | the builders of the document model, `src/features/editor/preview/cutting-list-document.ts` |
| `document-kit/docx` | `writeDocx`, loaded when a document is first laid out |
| `document-kit/layout` | `layoutDocx` (PDF and SVG pages), loaded with `docx` |
| `document-kit/pdf-attachments` | not used yet |

The kit has no types of its own. The parts used here are typed in
`src/types/document-kit.d.ts`.

No fonts are vendored here: documents are set in the app's own fonts
(`src/assets/fonts/`), handed to the layout as bytes. Nothing here fetches
anything.

The kit's runtime dependencies (`docx`, `fast-xml-parser`, `fflate`) are npm
dependencies of this package and are installed with the app's own.

To refresh:

1. Check out the kit at the wanted commit and run `npm ci` there.
2. Here, run `node vendor/document-kit/sync.mjs ../document-kit`.
3. Update the commit above, and `dependencies` in `package.json` if the kit's
   have changed.
4. Run `pnpm install`: pnpm keeps a copy of this folder in `node_modules`. The
   next `pnpm dev` needs `--force` once, or Vite goes on with the old copy.
5. Run `pnpm vitest run src/features/editor/preview/cutting-list-document.test.ts`.
