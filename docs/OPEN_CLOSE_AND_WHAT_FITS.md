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

Not covered: folds that must move at the same time to pass one another, and
leather that gets in the way of itself while it moves.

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

The thicknesses are for new bills. Used ones, wrinkled, take up more. The
2.5 mm is a rule of thumb for leather of 1 to 1.5 mm and has not been checked
against finished pieces. The panel is in English, like the rest of the 3D
inspector.
