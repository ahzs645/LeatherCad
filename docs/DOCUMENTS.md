# Documents made with document-kit

Documents of text and tables are built with document-kit, the kit Knitterer uses. One
layout makes the pages on screen, the pages that are printed and the PDF, so what is
shown is what is saved. The same document is also written for Word.

| Document | Made with | Why |
|---|---|---|
| Cutting list (**Output › Cutting list**) | document-kit | text, tables and a picture |
| Making instructions (**Output › Making instructions**) | document-kit | the same, with a picture for every step |
| Pattern PDF (`io/io-pdf.ts`) | its own writer | lines in millimetres on a page as large as the pattern, which is not a document of paragraphs |
| Print preview and tiled printing (`preview/print-output.ts`) | an SVG page per sheet | the same, with print calibration and rulers |
| Printer fit checklist | plain text | not moved yet |

- `preview/cutting-list-document.ts` builds the cutting list and lays it out. The letters
  go from 10 to 7 points to keep it on one page. When that is not enough it goes on at
  10 points over more pages, with page numbers.
- `documents/document-pages.ts` loads the kit, prints pages and writes the Word file.
- `documents/typeface.ts` picks the font for each letter. Pages are set in Source Sans 3.
  Noto Sans JP is fetched only when something on the page is in Japanese. Both are the
  app's own files in `src/assets/fonts` (SIL Open Font License, see `public/licenses`).
  Letters that neither has, such as Korean or Armenian, print as boxes, and the window
  says which.
- The pieces are lines in the PDF, not a photograph. The Word file has them as an SVG
  and, for programs that cannot draw one, as a PNG.
- The Word file carries Source Sans 3. For Japanese, Word uses a font of its own, so lines
  may end elsewhere than in the PDF.

Nothing of this is in the first load: the kit and the fonts are fetched when the window
opens, from the app's own site.

## Refreshing the vendored copy

The kit is in `vendor/document-kit` as built files. Its commit and the steps to refresh it
are in [UPSTREAM.md](../vendor/document-kit/UPSTREAM.md); types for the parts used here are
in `src/types/document-kit.d.ts`.
