# Opening a finished piece, and what fits into it

## Open and close

When a pattern has folds that only a snap or a buckle, or nothing at all, holds
shut, the assembled 3D view has a bar with a button and a slider. It moves the
model and never the pattern: nothing is saved and there is nothing to undo.

- `three/opening.ts` finds the folds. A fold opens when taking it out of the
  piece leaves two sides with no stitches between them. Folds side by side, such
  as the two of a spine, move together. The narrowest spine closes first, because
  the wider one goes round it. A fold timeline made by hand is followed instead.
- Pieces sewn on follow the part of the leather they are sewn to.
- Snaps and buckles let go as soon as it is not fully closed.
- The position is kept outside React, so that a step rebuilds the model only.

Not covered: folds that must move at the same time to pass one another.

## Leather that bends instead of creasing

While it opens and closes, and when it is shut, the leather rolls round its folds
the way wallet leather does, with no sharp corners. **Folds** in the 3D settings
goes back to the exact folds as drawn, and **Leather is** sets how firm it is:
soft leather turns tightly, firm leather stands off more.

- `three/leather-roll.ts` works out the shape from the side, as a chain of short
  lengths that resist bending, keep out of each other, lie on the table and are
  held by a snap or a clasp once it is shut. The length of the leather never
  changes. It remembers part of each fold, as used leather does.
- `three/rolled-model.ts` puts the model on that shape. Thread, edges, bills and
  linings bend along. Snaps, coins and clasps move as one piece. Cards and hidden
  plates hold the leather flat where they are, by how stiff they are.
- With more in it than it closes round, the snap does not reach and the flap
  stops on what is in its way.
- `opening.ts` decides where this works: one strip with its folds side by side,
  and everything else sewn flat onto it. Other patterns keep their exact folds,
  and the settings say so. Seam gaps are always measured on the exact folds.

It is calculated on the processor, once per pattern, in well under a second. It
does not use NeDO. How stiff cards (15 layers of leather) and steel (300) count,
and how much of a fold is remembered (0.3), are judgements, not measurements.

## A video of it opening

**Video of it opening** in the 3D inspector makes an MP4 of the piece opening,
standing open and shutting again, for a shop listing or a customer. It is filmed
from where the model is looked at, on a plain ground, without grid, labels or
outlines. What it lies on when shut stays on the table (`three/panel-on-table.ts`),
so the inside comes into view.

- `three/opening-film.ts` plans every frame before the first is drawn. The camera
  draws back far enough ahead of a flap that swings towards it.
- `three/film-encoder.ts` gives each picture its own moment. A slow computer takes
  longer over it; the film runs just as smoothly.
- Frames are drawn at twice their size and made smaller, which smooths the edges.
  Where that takes more than a quarter of a second a frame, they are drawn once.
- H.264 is used where the browser can make it, otherwise H.265, VP9 or AV1. A
  browser without WebCodecs is told so.

The MP4 is written by [mediabunny](https://github.com/Vanilagy/mediabunny)
(MPL-2.0, [license](../public/licenses/mediabunny-LICENSE.txt)), unmodified and
loaded only when a video is made. Nothing leaves the browser.

### Settings for it

Shape, background, what it does, speed, how long it stays open, viewpoint,
turning camera, frame rate, quality and file name are set in the same panel and
kept for next time. **Usual settings** goes back.

## What fits

Under **What fits** in the 3D inspector, on the desktop and on the phone, the
assembled view lists every pocket with its size, and what goes in.

A pocket is a piece sewn to another along two or three sides, whether by a face
join or by seams. `fit/pockets.ts` measures it on the flat pattern:

- between the stitches, not the leather's edges; where no stitches are drawn they
  are taken to run where the piece's own stitch line would,
- up to the mouth, on to the first fold, and as far as there is leather,
- through the pocket and out of the other end, where that end is open.

Bills, coins and cards have their published sizes (`fit/pocket-items.ts`). Bills
may be folded once. Something that sticks out by more than half of its length
counts as too big.

What is put in shows in 3D at its real size and thickness. It bends with the
leather, lifts what lies above it, and follows the slider. It is saved with the
project and can be undone.

`fit/room.ts` says whether the piece then closes. Between two parts of the
leather that lie over one another there is as much room as the strip between
their folds is wide, less all the leather in between.

| Verdict | When |
| --- | --- |
| Closes flat | what is in there is no thicker than the room |
| Bulges | up to 2.5 mm thicker, which leather gives |
| Does not close | thicker than that |

When the room is too small it names the two folds and how much wider the strip
between them has to be.

**Widen until it closes flat** then does that, in one step to undo. `fit/resize.ts`
widens each strip by as much as it takes, in half millimetres, and
`ops/piece-stretch.ts` lengthens the piece there: what is sewn along the strip
grows with it, stitches are spaced again, and holes, folds and fittings beyond it
move along. The two halves of a snap still meet: only one of the panels between
them grows.

**Size it for … money** does the same across the pocket for bills. The pattern
is taken to be drawn for US bills unless **Drawn for** says otherwise. The pocket
gets the same room round the largest bill of the other country as it had, both
ways. It stays as wide as a bank card needs, and says so when something could not
follow.

The thicknesses are for new bills. Used ones, wrinkled, take up more. The
2.5 mm is a rule of thumb for leather of 1 to 1.5 mm and has not been checked
against finished pieces. The panel is in English, like the rest of the 3D
inspector.

### How many go in

Under each thing stands how many go into that pocket beside what is in there
already: how many with which it still closes flat, and how many with which it
closes and bulges. **Put in 26** puts them in. `fit/capacity.ts` tries counts
until the next one no longer fits, up to 60.

Bills go across a spine and are counted on both sides of it. Cards, coins,
passports and phones lie beside the spine, never over it. A lining sewn across a
spine bends with the leather under it (`fit/billfold.test.ts`, and
`docs/fixtures/billfold.doc.json` to try it).

These are estimates: they add up thicknesses and allow 2.5 mm of bulging. Real
leather stretches with use and bills are rarely flat.

## Cutting list

**Output › Cutting list**, on the phone under Options › File, makes one page to
print: the pieces to scale with their sizes and number, leather, thread, fittings,
holes, rows to sew, and the order in which it goes together.

- `ops/cutting-list.ts` counts it off the drawing. Stitches that lie on each other
  once the pieces are sewn are one row, through as many layers as there are pieces.
  The two halves of a snap are one fitting.
- Thread is twice the row, plus twice through the leather for every hole, plus
  30 cm to hold. This is for saddle stitch with two needles.
- Leather is the pieces' own area plus a share for offcuts, 25% until changed. That
  is a guess and not a layout; **Nesting** shows how the pieces fit a hide.
- The cost has only prices typed in by the user. They are kept in the browser, not
  in the drawing. A material without a price is left out, and the total says so.
- Rows that are to be sewn and have no holes yet are counted at 3.5 mm and marked
  “about”.

- Edges are listed by finish, colour and sealer with their length. Edges that lie on
  each other once sewn are finished as one and counted once.

Labour is not in the cost, and the slits for the prongs of a metal trim are not in
the list of holes.

## Edges

**Edges** in the 3D inspector sets how cut edges are finished, for all pieces or for
one: left raw, burnished or painted, in a colour, and sealed with nothing, wax,
burnishing gum or clear acrylic. **Piece › Edge Finish** has the same choices for the
selected piece (`components/EdgeFinishFields.tsx`).

- A burnished edge keeps the leather's own colour, darker, unless it is dyed. Paint
  always has a colour.
- The model shows the colour, and the sealer as more or less shine. A finished edge is
  outlined in its own colour. How much each one shines is a judgement by eye.
- Files from before the sealer was added open as they were, with nothing over the edge.

## Folds and the thickness of the leather

A fold drawn with the Fold tool starts as thick as **Thickness (mm)** in the 3D inspector, with the tightest
radius that passes the check (1.5 times the thickness, `MIN_FOLD_RADIUS_RATIO`). A new thickness, or *Reset 3D
Settings*, takes along every fold that still had the old one, in the same undo step. A thickness or radius that
was set by hand stays. Files open as they were saved. Creases that *Close seams* suggests are drawn sharp, so
that the model does not move when they are drawn.

## Names and fixes

The name of the drawing in the header can be clicked and changed. Saved files are called after it. A problem in
**Assembly Diagnostics** has the same buttons that put it right as its pin on the drawing.
