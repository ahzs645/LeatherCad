# Wallet studio

Build a full-size paper prototype from a wallet video or photograph. Start in **Draft → Wallet studio** or in the pattern library. On a phone, use **Options → File → Wallet studio → Apply** and open **Design** to change the construction. The offline HTML file has the same measuring, pattern, 3D and fit tools. It runs locally in a recent desktop browser. Use a browser with WebGL 2 for the interactive view.

## Choose the construction by what moves

| Feature | Mini trifold | Book trifold |
|---|---|---|
| Distinguishing detail | A transit card slides into the back. A separate lid closes the central pouch. | The coin box leaf and a short card page turn on one sewn spine. Notes lie full length behind them. A lined ID slot sits inside the coin box. |
| Reference | [WhiteStitch, second run, black variant](https://www.idus.com/v2/product/4f83abe5-24e0-46e4-96d4-a4a6b4069eb7) | [LeatherWorks TANTAN, Stra mini](https://www.creema-springs.jp/projects/ambico-mini) |
| Nominal closed width × height | 102 × 75 mm | 95 × 80 mm |
| Empty 3D bounds, width × height × depth | 102 × 77.14 × 10.57 mm | 96.03 × 85.21 × 21.57 mm |
| Outer wrap, unfolded | 102 × 200 mm, maker dimensions | 95 × 226.5 mm, length inferred |
| Leather in this draft | 0.5 mm Nappa, based on the listing | 1.0 mm assumed |
| Native pattern | 10 pieces, 12 sewn joins, 2 snap pairs | 12 pieces, 19 sewn joins, 2 snap pairs |

Both are independent reconstructions. The maker’s roughly 30 mm and 40 mm depths describe entire wallets. The studio’s closed height controls the middle panel. Bends, reinforcement, thread and contents add to the finished size. Compare the [frame notes](wallets/references.md) with the [research and additional tool options](wallets/research.md) before inferring hidden construction.

**Fit & build** measures the closed studio mesh including bends, thread and hardware. The native editor uses a separate folding approximation, so its outer dimensions can differ. For a tight case or bag, use the measured outside of a loaded physical prototype. The Book study includes the hidden ID lining, the full-length note space behind the lining and the side card slip under it. The large rear cutout is omitted because its cutting geometry is uncertain.

## Check the angle against the original clip

Choose **Draft → Patterns → Wallets**, select **Mini trifold wallet** or **Stra mini book trifold**, then choose **Customize in Wallet studio → Motion**. Select a named pose or move the slider to check the opening sequence. **Add photo or video** places a local reference under the model. Adjust **Model opacity** or switch on **Contours** to see where the edges line up. **Save pose GLB** exports the current fitted model.

Motion follows the timing and framing of each original clip at 15 samples per second. The public app includes the fitted poses only. Supply the corresponding uncropped clip for a synchronized overlay. Other photos and videos need manual comparison. Frames with insufficient evidence have no model. Use **3D view** to evaluate edits to the pattern dimensions.

## Work from a photo or clip

1. **Measure** a local still or video. With video, scrub or use **Find clear frames**. It samples three frames per interval and keeps the one with the most defined edges in each of up to eight intervals. It may favour a textured background. Select a thumbnail, fine-tune the time and choose **Use frame**. The named times in the study menu apply only to the original clips. For unsupported codecs use a still image.
2. **Set scale** with a ruler or a blank ID-1 card. For a front view, mark two ends of a known length. For a tilted view, choose **4 corners** and mark the perimeter of a known rectangle in order, starting along its width. The card preset is 85.60 × 53.98 mm. Work on the same flat surface. A pocket above the card, folded leather or a curved lens can bias the result.
3. **Measure** two endpoints. Use zoom, drag or move a focused point with the arrow keys. Choose the target dimension. For stitch pitch, mark the first and last hole centres and count the gaps between them. The displayed sensitivity describes moving a single point by one pixel. Depth differences and camera tilt can cause larger errors.
4. Check against another frame or a maker dimension. **Apply measurement** updates the layout, fold positions, fit checks and 3D geometry. Use **Undo** to retain the original value. **Sample colour** takes a single pixel or an average over a 5 × 5 area for leather or thread. A sample depends on lighting.
5. **Compare in 3D** places the frozen image beside the model. Select the reference image to enlarge it. Verify the free edges, snap position and opening order before matching cosmetics. The private example file starts each study frame in a related pose. For your own clip, choose the motion yourself.

The default drawings use maker dimensions where available. The blue card at 4.00 s suggests **102.75 mm** for the Mini, close to the 102 mm listing. Using the published 95 mm width at 18.20 s suggests **78.92 mm** for the Book height. These readings illustrate the ruler. They are not independent measurements of every dimension. Printed precision does not imply accuracy to a hundredth of a millimetre.

## Go from a seam to its 3D partners

- In **Pattern**, select a piece and a connection. Use **Focus** for a close inspection. Choose **Inspect in 3D** to separate the layers and highlight the pair. Try **Page card pocket** and **Coin box leaf** in the Book design.
- In **3D view**, drag to orbit, scroll or pinch to zoom, and flip over to inspect the reverse. With the view focused, arrow keys rotate, plus and minus zoom and Home resets. **Wrap** opens the outside, **Pouch** lifts the small lid, **Pages** turns the coin box leaf and then the card page, and **Layers** separates the pieces. **Tour** plays the features one after another, in the order of the reference clip, from the side that opens. It uses your own sizes, colours and hand. Pause it, step through it or orbit at any point.
- Choose **Inserts** for examples of cards, paper or coins. Open **Pouch** fully and turn on **Inserts** to see the Mini business card or Book coin box. Use **ID slot** on the Book to exchange the coins for a partially withdrawn blank card. Reset the camera to see inside.
- Expand **Folds, seams & hardware** to change the stitch inset, pitch, flap radius, gusset depth, snap diameter and extra allowance per fold. Changing thickness or fold allowance can change the required wrap length. **Left** mirrors the opening. **Finish** sets the outside leather, the lining, the thread and nickel or brass snaps. *Mustard and pine* is the two-leather version. The 3D view shows a smooth grain side and a dull flesh side. Keep a separate recipe for each variant.
- For a different flat outline in the full editor, calibrate its plane and choose **Trace flat piece**. Review **Photo to lines** and delete shadows, fingers and false edges. By default only approved lines go beside your current drawing. Leave **Keep the photo under the lines** off to exclude the photo. Create and pair new parts in the editor if the pocket construction differs. A trace alone cannot identify a hidden join.
- **Open in editor** creates a native project after confirmation when a drawing is present. Editor Undo can bring the previous drawing back. Save the recipe separately. Changes to the imported drawing do not propagate back to the recipe.

## Decide what to save

| Output | Best use |
|---|---|
| `.wallet.json` | Load in the studio to continue adjusting the design. Each field keeps its latest applied measurement. |
| `.doc.json` | Open with **Load JSON / LCC** to edit the actual pieces, fold lines, stitch holes, sewn connections and hardware in LeatherCad. |
| `.svg` | A full-size vector layout with millimetre units. Verify the cut layer before sending any paths to a cutter. |
| A4 or US Letter | Print paper samples at 100%. The default pieces fit whole. Long custom pieces can use a marked 12 mm overlap. |
| Fit samples | Print two ID-1 blanks with rulers, a 90 × 50 mm pouch card, a coin disc and two note-sized slips on one sheet. |
| `.glb` | One current 3D pose, including any layer separation. Materials, stitches and hardware are included. Example inserts and inspection colours are omitted. Units are metres. |
| `.report.json` | Dimensions, connectivity, expected openings, one-item checks and warnings for the selected design. |

A recipe saved before there was a lining colour opens with the lining in the leather's colour and nickel snaps. The app keeps a short undo history for each construction. Save before reloading. The recipe can include a filename or label, frame time, scale and normalised points. It contains no media. Reload the corresponding source to recall a saved time and marks, then check the points visually. Matching uses the label and time, so two files with the same name could be mistaken for one another. Manually changing a field removes its measurement attribution.

## Test before cutting leather

1. Read **Fit & build**. Check the measured opening and exposed edge for each item. The bill tests use paper measuring 154 × 68 mm or 160 × 76 mm. A separate estimate checks the width between the folded side rails. A single insert cannot prove capacity.
2. Print on the selected paper at actual size with scaling disabled. Measure every 50 mm line, then the wrap width and length. A solid outline is a cut. Blue marks are folds. The stitch marks and snap centres need a trial with your own punch and fittings. The last sheet lists joining partners.
3. In **Pattern → Print**, choose **Fit samples** for A4 or US Letter. Verify both the vertical and horizontal 50 mm lines. Cut along the dark outlines. The two rulers start at different edges so you can read the visible card length at the lip of a top or side opening. Paper tests reach. Use a 0.76 mm blank for stiffness and thickness.
4. Make a paper sample. Keep the long bill edge open. Test with blank cards and note-sized paper. Close the small pouch, tuck the page in, fold up the lower leaf and bring the upper flap over it.
5. Repeat with scrap of the intended thickness and reinforcement. Try the intended load, check card retrieval and make sure no metal rubs a card. Mark snap centres under compression. Check post length against the actual stack before punching.

The preview moves the cut pieces about their hinges. It cannot predict leather stretch, friction, wear, local skiving or every collision. The fit report is a screening tool. Hidden stitch routes, the Book back slip and both bellows are design assumptions. The turning leaf stretches a little where its foot is sewn. Real leather curls there instead.

## Repeat or automate a study

Use the [normal repository setup](../README.md) with its matching [Atelier checkout](ATELIER.md). The commands below run from the LeatherCad root. The two repository skills cover [capture and drafting](../.agents/skills/wallet-reference/SKILL.md) and [fit review](../.agents/skills/wallet-fit-review/SKILL.md).

```sh
pnpm check:engine
pnpm wallet:build --design trifold --samples --out artifacts/mini
pnpm wallet:build --design book --set hand=left --set thicknessMm=0.9 --out artifacts/book-left
pnpm wallet:build --recipe artifacts/mini/wallet-trifold-right-102x75.wallet.json --check
pnpm wallet:build --design trifold --measure docs/wallets/examples/trifold-card-edge.json --check
pnpm wallet:build --design book --measure docs/wallets/examples/book-front.json --check
pnpm wallet:build --design trifold --measure docs/wallets/examples/plane.json --check
pnpm wallet:offline --out artifacts/wallet-studio.html
pnpm wallet:verify
```

- Use `--check` for a report without writing files. Use `pnpm --silent wallet:build` for machine-readable stdout. `--out` writes a recipe, native document, report, SVG, two printable HTML files and two fixed-pose GLBs. Add `--samples` to produce the two printable fit sheets. Browser exports include texture maps. The CLI supplies material colours without those maps. `--no-glb` skips GLBs. Existing outputs require `--force` to replace them.
- Use [spec.ts](../src/features/editor/wallet-reference/spec.ts) for ranges. Repeat `--set` using a dimension name, `hand=left`, `hand=right`, `metal=nickel`, `metal=brass`, or `leatherColor`, `liningColor` or `threadColor` with a quoted hex value. Numeric fields are in millimetres.
- Apply one or more `--measure` files after the overrides. In the [two-point example](wallets/examples/trifold-card-edge.json), `marksPx` starts with two scale points. In the [perspective example](wallets/examples/plane.json), `knownHeightMm` selects four ordered rectangle corners. Both formats end with the two measured points. Coordinates are [x, y] from the top left in the stated frame resolution. Use `intervals` to average pitch across gaps. The synthetic plane recovers 100 mm. The latest reading for a field takes precedence.
- The offline builder includes no reference media by default. To reproduce the private gallery, supply `--frames path/to/local-stills` containing PNGs named `trifold-external.png`, `book-closed.png` and so on. Use only the corresponding time and crop from [evidence.ts](../src/features/editor/wallet-reference/evidence.ts). Those example marks assume the two study views. For unrelated photos or videos, use the file picker. Keep any build with private stills private.

### Extend the construction

The [wallet-reference directory](../src/features/editor/wallet-reference) holds the shared generator and views. Add a new design and bounded parameters in `spec.ts`, label its observed and inferred features in `evidence.ts` and validate recipe compatibility. In `pattern-layout.ts`, keep cutting-sheet coordinates distinct from placement on the open shell. In `pattern.ts`, define named edges and joins, set the correct material face and leave each opening free. Pair punches from the same run. Register the motion in `preview-assembly.ts`, its steps in `preview-tour.ts` and its clearance checks in `report.ts`. The drawing, printing and GLB paths should consume the same pieces.

For geometry changes, run the regular suite and `pnpm wallet:verify`. The latter adds 160 seeded cut checks and exercises 48 native assemblies in three poses after JSON import. Check representative left and right designs, high and low thicknesses, long wraps and narrow openings. Reopen the exported drawing and run the [browser workflow](../e2e/wallet-studio.spec.ts) as well. Include the measured error and untested physical conditions in a handoff.

## Matching the source camera

The [motion comparison](../scripts/wallet-motion/README.md) follows the mini trifold and Stra mini in the two supplied videos. It includes matched views, projected contours, an optional crop that follows the wallet and a GLB export for each fitted pose. Use the overlay to locate discrepancies in silhouette, pocket height and fold order before changing the paper pattern.
