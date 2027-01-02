# The pattern library

**Draft › Patterns** (or *Pattern library* in the top bar's menu and the phone's tool list) shows the patterns that come with the app, and under *My patterns* the ones kept in this browser. Choosing one shows what it takes: pieces, leather with waste, thread, fittings and making steps, counted from the drawing itself. Opening one replaces the open drawing, and undo brings that back.

## Reconstructing a wallet

Go to **Draft › Patterns › Wallets** and choose **Mini trifold wallet** (10 pieces) or **Stra mini book trifold** (12 pieces, two leathers). Search also finds WhiteStitch and LeatherWorks TANTAN. Both patterns are independent prototypes. Check the fit on paper before cutting leather.

- **Open** creates a fresh drawing at the catalog dimensions. Changes to a drawing leave the catalog intact.
- **Customize in Wallet studio** goes to the selected construction and recalls its edits for this session. Change the dimensions, inspect the moving parts or measure a local reference. The [studio guide](WALLET_STUDIO.md) covers the controls and how to save a recipe.

The library generates both drawings from the studio defaults via `walletDesign`. Edit the defaults and regenerate the pictures when changing these patterns.

## Keeping your own

Open or import a drawing, go to **Patterns › My patterns**, name it and press *Keep it*. Keeping under the same name replaces the earlier one. Kept patterns are the saved templates of the Templates window, so exporting and importing that list carries them to another browser.

## Adding one for everyone

1. Save the project from the app and put the JSON in `docs/fixtures/pattern-library/<id>.doc.json`.
2. Name the file in `FILES` of `src/features/editor/data/pattern-library-docs.ts`.
3. Add it to `LIBRARY_PATTERNS` in `src/features/editor/data/pattern-library.ts`: a name, a kind, one sentence about it, and a `credit` when the measurements are not our own.
4. Add the Japanese to `src/features/editor/ops/locale-ja-patterns.ts`.
5. Take its picture with the app running: `node scripts/pattern-library-pictures.mjs --base-url=http://127.0.0.1:5199 <id>`.

`pattern-library.test.ts` reads and counts every entry and checks its picture. A drawing without pieces has nothing to count, so those stay out of the library.

## What may go in

This repository is public, and so is everything in the library.

- Our own drawings may.
- A rebuild from published measurements may, when the terms allow it. The window names the source and its terms, and says so when the maker has to be asked before selling.
- Somebody's pattern PDF, or a drawing read from one, may not without their permission, unless they give it away for free themselves. Keep such a pattern under *My patterns*.

The passport wallet, pencil case, watch strap and knife sheath are under CC BY-NC-SA 4.0: not for commercial use, and what is made from them is passed on under the same terms. The keychain wallet was read from a PDF its maker gives away for personal use. Sources and measurements are in [PATTERN_ACCEPTANCE.md](PATTERN_ACCEPTANCE.md).
