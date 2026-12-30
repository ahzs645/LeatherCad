# The still-missing list, worked through

What was left after the layers, leather and 3D work of the same day, one section each.

## Mirroring across a line you point at

**Modify › Mirror** (M) takes the selection, or the line you click first, and then
its mirror line: any straight line in the drawing, or two points. The result shows
before the second click. "Keep the original" is remembered. Stitch holes go along.

## Tangent lines and circles

**Modify › Tangent** draws the common tangents of two circles or arcs, a tangent
from a point, or a circle of a given radius touching two or three things. All the
answers show; the one nearest the pointer is taken. The geometry is Atelier's
`tangents`. "Arc only" keeps just the part between the touching points.

Both are pointing commands (`ops/pointing-commands.ts`): one function gives the
preview and the click, so what is shown is what is drawn. Escape first takes back
the points picked so far, then ends the command.

## Corners on curved edges

**Corner** rounds or bevels where a line meets an arc or curve, or two curves meet
(`ops/geometry/curved-corner.ts`). It says no when the radius reaches past an edge.

## Export for cutting machines

- **SVG for a cutter**: hairlines at true size with no margin. Each job has its own
  named layer and colour (labels, marks, stitch lines, folds, holes, cuts), in the
  order a machine should run them. Lines that touch within 0.05 mm are one path, and
  a piece is cut after everything inside it. Guide lines are left out, and so is a
  stitch line that has holes on it: cutting it would open the seam.
- **SVG**: no white page behind the drawing and no 100 mm margin; joined paths,
  grouped by line type.
- **Copy SVG** puts either on the clipboard.
- **DXF**: layers are named after the job (`CUTS`, `HOLES`, `FOLDS`, `STITCH_LINES`,
  `MARKS`, `LABELS`). Export options has "As in the drawing" for the drawing's own
  layers. R12 now keeps circles and arcs; only free curves and ovals become lines.
- Rivet and snap holes are exported. They were missing from every format.

Three or more lines meeting at one point end the path there, since there is no one
way on.

## Dimensions that follow the drawing

**What it does.** Draft › Dimensions › Dimension (`#`, or the tool list on a phone). Two clicks take the ends, a third places the line.
An end on a line's end, middle, centre, crossing or anywhere along a line stays with that place. A click within 12 px of a circle measures its diameter, of an arc its radius.
Shift, or Direction in the option bar, keeps it horizontal or vertical. The line stands at least 2 mm away; Gap fixes the distance.
The number is worked out whenever it is drawn, with two decimals (four in inches). Edit dimensions, or a double-click on a number, opens its settings.
Text typed over the number is underlined, and the settings say what the dimension really measures.
When the shape goes away the dimension stays where it was, dashed and grey, and is called loose. Undoing the deletion links it again. The settings can also link an old or loose dimension to what lies under its ends.

**Where it lives.** `ops/dimension-links.ts` works the ends out again. The document reducer (`EditorDocumentStateProvider.tsx`) calls it after every change to the shapes, so no edit has to remember to.
`ops/dimension-drawing.ts` describes how a dimension looks; screen, print, SVG, PDF and DXF all draw from it. `ops/dimension-tool.ts` is the placing.
Copy, paste, duplicate, mirrored copies and templates take along the dimensions that measure only what is copied.

**Known limits.**
- A dimension from an older file keeps its look and stays put until it is linked in the settings.
- The first click near a circle always means its diameter. To measure to its rim, choose Horizontal or Vertical, or start at the other end.
- A placed dimension is moved with the Offset field in its settings, not by dragging.
- `.lcad` files have only one kind of dimension and no links; they get the present size, with a warning.
- A loose dimension still prints and exports its last number.
- Laser files leave dimensions out.
- Dimensions are exported and printed when they are shown on the drawing.

## Pattern generators with a preview, saved sizes and editing afterwards

**What it does.** Output › Wizards › Wizard; on a phone Options › File › Pattern generators.
The pattern stands beside its settings and is drawn again a tenth of a second after typing, with its overall size. Pointing at or entering a setting shows the length it sets on the pattern.
A value that cannot be is marked, with a number that works, and Generate waits until it is changed.
Each generator comes back with the sizes used last. "Save these sizes…" keeps a named set; Standard brings back the original ones.
A new pattern is selected and is one group that remembers its generator and sizes. "Edit in generator" (right-click, the option bar, or the generator window while the pattern is selected) replaces it where it now stands, also when it was moved, turned or mirrored, in one undo step.
When shapes or stitch holes were changed by hand it asks first: replace, keep and add a new one, or go back.

**Where it lives.** `ops/generator-fields.ts` holds one table of settings per generator: label, limits, when it applies, and the rules between settings. Each generator in `ops/wizard-ops.ts` returns, for each setting, the two points it sets.
`ops/generated-patterns.ts` finds out where a pattern stands and what was changed by hand, by making it again from its saved sizes and comparing. `ops/generated-groups.ts` looks after the group on copying, deleting and changing layer.
`ops/generator-sizes.ts` keeps the sizes in the browser's local storage. When that refuses, they last until the page closes and the window says so.

**Known limits.**
- Patterns made before this do not know their generator. Neither does one after Ungroup, a copy of only a part, or a copy moved to another layer.
- A mirrored copy stays in the group of the pattern it came from. An update leaves it alone, and it cannot be edited by itself.
- Changing a line type counts as a change by hand.
- Settings that never changed the pattern are gone from the window (strap Width and Buckle End Width), or hidden while they do nothing.
- A new pattern is placed at the origin. The preview shows its shape, not where it lands.
- The saved sizes belong to this browser and are not in the file.

## Slash and spread

**What it does.** Piece > Shape > Spread (Options on a phone, or type `spread`). Click where the
cut turns, on the outline of a piece or on a stitch hole, then the edge to open. One side swings
about the first point and the gap is filled by one smooth curve on that edge. How far is a length
at the edge, an angle, or the pointer; below zero closes. Everything on the swung side goes along:
outline, folds, stitch lines and holes, cut-outs, notches, hardware, text. The piece keeps its id,
its settings and its seams, and the seams stay on the same edges. "Also the piece sewn to it" opens
the partner by the same length at the same place along the seam. "Cuts" spreads the edge evenly
with up to 24 cuts. When it cannot be done the bar says why and the most that works.

**Where it lives.** The general geometry is in Atelier: `packages/geometry/src/measuredPath.ts`
(an outline by distance along it) and `swingPath.ts` (cutting, swinging, filling the gap). In
`src/features/editor/ops`: `piece-outline.ts` (pieces and what is tied to their edges),
`piece-swing.ts` (one cut), `piece-spread.ts` (several cuts, partners, the largest opening),
`spread-command.ts` (the pointing). Lines stay lines and arcs stay arcs.

**Known limits.**

- The cut has to run across the piece without going through a cut-out.
- A partner only follows where it has an edge opposite the seam to turn about. A pointed gore near
  its tip has none; the bar says so, and that seam is then no longer equal.
- Holes in the gap continue the row at its own spacing. When closing, holes that would land on each
  other are thinned out, so the count on the two sides of a seam can differ afterwards.
- A drawn stitch line crossing the cut is opened with the piece. Nothing outside the piece moves
  out of the way, so pieces can end up overlapping on the drawing; the message says so.

## Darts

**What it does.** Piece > Shape > Darts (Options on a phone, or type `dart`). One click on an edge
cuts a V there, or two to nine spread evenly between the corners of that edge. Both sides are
equally long, the tip is rounded, drilled or a point, and the sides can get stitch holes that match
one to one. The sides are sewn to each other as a seam of the piece with itself, placed before the
seams around it. Stitch lines and holes in the way are trimmed. Either the piece sewn to the edge is
shortened by what the darts take out, or "Keep the edge its length" first opens the piece by that
much with slash and spread, so the finished edge and the next piece stay as they were.

In 3D, "Close seams" shuts the darts and the leather domes.

**Where it lives.** `dart.ts` in Atelier `packages/geometry` (the V and its tip);
`src/features/editor/ops/piece-darts.ts` and `dart-command.ts`. For 3D,
`three/crease-inference.ts` tells a dart with an open tip from two edges that fold onto each other,
`three/close-seams.ts` closes darts on a piece with folds drawn on it as well, and
`three/seam-join.ts` leaves the small pucker at an open tip out of the strain it reports.

**Known limits.**

- Darts only close with "Close seams" in the Assembled view. The Fold view shows them open: its
  drape bends along folds and knows no seams.
- When a piece has a fold drawn on it, closing its darts reshapes the whole piece, and the fold does
  not keep the angle it was set to.
- Within about two tip openings of a rounded or drilled tip the 3D model gathers the leather hard,
  by up to half at one spot. The strain it reports leaves that spot out, so try the tip on a scrap.
- Keeping the edge its length needs an opposite edge and nothing cut out in between. It bends that
  opposite edge (its length stays).
- A dart is one V. There are no darts with curved sides and none inside a piece away from its edge.
- Gusset, back and flap around a darted body are not generated.

## A photo or scan into lines

**What it does.** Output → File → *Photo In* on the desktop, Options → File → *Photo to lines* on
a phone, or *Turn into lines…* in the Tracing dialog for a picture that is already in the drawing.
It takes JPEG, PNG and WebP pictures and PDF pages.

1. *Real size.* Put four handles on the corners of an A4 or Letter sheet, a bank card or any
   rectangle whose size you type; they move onto the edges of the sheet, and the tilt of the camera
   is taken out. Or pick two points and type the distance. Or use a resolution: a scan's own, a PDF's
   page size, or the scale the tracing already has.
2. *Lines.* The outline of an object, with or without its holes, or the middle of dark lines on
   paper. The lines are drawn over the photo as the sliders move, with the number of shapes, the
   largest error in millimetres (ringed) and what one pixel is worth.

*Create the lines* is one undo step. It makes lines, arcs, circles and curves with shared ends, on a
new layer or the active one, and keeps the straightened photo under them as a tracing.

**Where it lives.** The image work is in Atelier, `packages/geometry`: `homography`, `snapQuad`,
`raster`, `centreLines`, `fitPath`, `tracePicture`. Here it is `ops/photo-trace/` (the size, the
stages, the worker, and turning the result into shapes), `hooks/usePhotoTrace.ts` and
`components/PhotoTrace*.tsx`. Nothing is shared with `ops/pattern-pdf/`: that reads the vector paths
in a PDF and has no picture to work on.

**How close it gets.** Measured on pictures drawn by the tests, whose true shape is known, not on real
photos. The error is the furthest the traced line is from the true one, at a tolerance of 0.3 mm.

| Picture | Working pixel | Furthest off |
| --- | --- | --- |
| Rounded rectangle, straight down, or with noise, blur, falling light and tilt | 0.17 mm | 0.03 mm |
| Curved bag panel, in 10 pieces | 0.17 mm | 0.13 mm |
| Pen outline and fold, line middles | 0.17 mm | 0.02 mm |
| Stitched outline, 86 stitches ignored | 0.17 mm | 0.02 mm |
| Tan, blue or dark brown leather on grained wood | 0.17 mm | 0.04 to 0.08 mm |
| Shadow beside tan or brown leather | 0.17 mm | 0.11 to 0.29 mm |
| Badly out of focus | 0.17 mm | 0.14 mm |

A photo is kept whole up to 16 million pixels and traced at up to 3.2 million; the dialog says what
one pixel is then worth. The work is in a worker, so the dialog stays usable meanwhile.

**Known limits.**

- **A deep shadow beside black leather is taken for part of it, with no warning.** Neither brightness
  nor colour tells them apart. Compare the line with the photo before cutting.
- Leather on wood of the same colour does not work: it gives dozens of outlines, and says so.
- Natural leather on cream paper can be nearly 1 mm off in places and comes out in too many pieces.
- On loud grain with few pixels (0.25 mm each) straight sides break into several lines, up to
  0.5 mm off. A larger tolerance joins them, but then rounds small corners off to straight cuts.
- Everything has to lie in the plane of the sheet. Leather 3 mm thick photographed from 600 mm looks
  about 0.5% too large: 1 mm over 200 mm. Stand further back.
- The bending of straight lines by a wide-angle lens is not taken out.
- Away from a small card the size is stretched from it, so a slip at the card grows with distance.
- A loose end of a drawn line can stop up to half the width of the pen short.
- Dashed lines are bridged only when *Bridge gaps up to* is set, and become one plain line.
- HEIC photos open only where the browser itself can read them.
- The dialog is translated into Japanese; other languages show it in English.
