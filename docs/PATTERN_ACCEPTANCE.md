# Published patterns rebuilt in LeatherCad

Seven published leather patterns were rebuilt through the interface, with the pointer, the ribbon and typed sizes, as an acceptance test. Nothing was written into a document by hand.

Only measurements and construction were used. No file, picture, artwork or text from the sources is in this repository. Several sources are licensed for non-commercial use with share-alike: check that before selling anything built from them. Five of the rebuilds ship as samples (Output › Templates › Presets).

## Sources

| Sample | Source | Terms | Measurements taken | Chosen here |
| --- | --- | --- | --- | --- |
| Five-pocket card holder | [5 Pocket Leather Card Holder](https://www.instructables.com/A-5-Pocket-Leather-Card-Holder/), jerome94 | CC0 | Panels 110 × 80, pockets 51 high, T pocket 12 above the foot and 17 below the top, 3 mm overlap, R10 corners, holes 3 mm in and 3 mm apart | T leg 78 wide, head 15 high |
| Passport wallet | [Make a Leather Passport Wallet](https://www.instructables.com/Make-a-Leather-Passport-Wallet/), Crd119 | CC BY-NC-SA 4.0 | Outer 220 × 140; slots 95, 100 and 85 wide; stitching 4 mm in; coin-sized corners | 3 mm pitch, R12, straight slot edges, divider length |
| Round pencil case | [Leather Pencil Case](https://www.instructables.com/Leather-Pencil-Case/), Daniel Stabile | CC BY-NC-SA 4.0 | Body 200 × 220, ends Ø55, straps 15 × 250, supports 5 × 170, holes 2.5 mm in and 5 mm apart | 35 holes to an end: the text stops the line at 13.25 cm, but the round end needs 17.25 |
| Watch strap | [Handcrafting a Leather Watch Strap](https://www.instructables.com/The-Art-of-Luxury-Leathercraft-Handcrafting-a-Leat-2/), Panthera_ | CC BY-NC-SA 4.0 | 20 to 16 mm taper, stitching 2.75 mm in, 2 mm holes 5 mm apart | Lengths 125 and 75, 3 mm pitch, tip radius, keeper 56 × 8 |
| Knife slip sheath | [Simple slip sheath for a chef knife](https://www.instructables.com/Easy-to-Make-Simple-slip-Sheath-for-a-Chef-Knife-i/), bjorn3 | CC BY-NC-SA 4.0 | Panels 12 mm larger than the blade, a welt filling that band, stitches every 5 mm | The blade: 200 × 45 with a curved belly |
| Tote, not shipped | [Leather Baby Tote Bag](https://www.instructables.com/A-Cute-and-Simple-Leather-Baby-Tote-Bag/), Leathersaurus | CC0 | Outline 210 × 400, waist 130 × 80, side seams 160, handles 260 × 15, stitching 4 mm in | 4 mm pitch, handle positions |
| Triangle pouch, not shipped | [Leather Square Pouch](https://www.instructables.com/Leather-Square-Pouch/), benh293 | CC BY-NC-SA 4.0 | Right triangle with 200 mm legs, two corners folded to the third, loop 80 × 10 | 4 mm pitch, 3.5 mm in |

## Results

Sizes in mm. "Closed" is what the 3D view reports after Close seams. Every pattern reopened from its saved file unchanged.

| Pattern | Largest size error | Holes | Seams closed | DXF extent, holes | Verdict |
| --- | --- | --- | --- | --- | --- |
| Card holder | 0 | 416; mated sides match | 7 of 7 | 240 × 221, 416 | Pass |
| Passport wallet | 0 | 603; mated sides match | 3 of 3 | 325 × 300, 603 | Pass, laid open |
| Pencil case | 0 | 208; 35 on each end and on the body | 2 of 2 | 390 × 370, 208 | Pass; the straps and supports lie loose, and the supports cut through the case |
| Watch strap | 0 | 284; 87 to 87 and 55 to 55 | 3 of 3 | 206 × 140, 284 | Pass |
| Knife sheath | 0.01 | 258; 86 on each layer | 2 of 2 | 212.5 × 269.5, 258 | Pass |
| Tote | 0 | 240; mated sides match | 4 of 4 | 500 × 400, 240 | Pass after the fix below |
| Triangle pouch | 0 | 160 | 1 of 3, widest 6.7 mm | 300 × 200, 160 | **Fail in 3D**: near, not shut |

SVG keeps 100 mm of empty margin on every side and PDF 10 mm. Both have the right scale and hole count.

## What failed, and what was done

**Tote.** It closed as a crumpled cushion, gathering by 27 %, with its six drawn creases left at 0°. Three causes, all fixed:

- Close seams ignored creases that were drawn but not yet turned. It now tries those first, and turns them in the drawing in the same undo step.
- A crease cut the piece along its whole line, not only where it was drawn, so opposite flaps folded together.
- A seam's direction came from which half of an edge was clicked. Where the two sides share a corner, that corner is now sewn to itself. **Seams picked before this change keep their old direction**: pick such a seam again if it will not close.

All four seams now close with every crease at 90° and no gathering.

**Passport wallet, folded.** With the centre fold at 100°, seams stood 197 to 267 mm open. The seam solver turned folds the opposite way from the leather on screen, which does not show on a flat or fully folded piece, and it hung both pockets on one side. Now two of three seams close and the third stops at 2.7 mm, because the drawn fold is rounded and the solver's is sharp.

**Triangle pouch.** Close seams now turns both creases to 180°. One seam closes and the widest gap is 6.7 mm (9.0 when the creases are turned by hand first), where two flat folds meet at a point and their rounded bends overlap. Still open.

## Keeping it working

- `src/features/editor/data/published-sample-patterns.test.ts` checks sizes, hole counts, matching side lengths and 3D closing.
- `src/features/editor/three/drawn-creases.test.ts` closes the tote and the folded wallet.
- `e2e/published-patterns.spec.ts` opens each sample from the template list and closes it.
