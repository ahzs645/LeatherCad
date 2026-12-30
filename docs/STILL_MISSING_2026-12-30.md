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

## Joining a piece to the face of another

**What it does.** Piece → Join faces → *Rivet* fixes a spot of one piece to a spot of another with a
rivet, snap, buckle, clasp or pair of magnets: click the piece that goes on top, then the matching
spot. *Sew onto* sews its lines to lines drawn on the other piece: click them, then where they go, in
the same order. *By holes* finds pieces whose stitch holes lie hole on hole with those of a larger
one. A phone has the same tools in its tool list. Each join has a letter on both pieces and a row in
the list; pick it to choose the face it lies on, *Face down*, an angle, or to delete it.

In 3D the joined pieces are laid on each other, layer on layer. A strap held at both ends bends to
reach. The view says how many joins are closed and which stays open by how much. Pins in the drawing
name what does not agree: hole sizes, line lengths, stitch counts, a face that is not the one that
meets, or a closure that comes down beside its other half. Where a pin can put it right it has a button.

**Where it lives.** `assembly/face-join-*.ts` (what the joins mean, and what is wrong with them),
`three/face-join-placement.ts` and `three/joined-models.ts` (laying and drawing), `tools/face-join-tools.ts`,
`ops/face-join-*.ts`, `components/FaceJoinBar.tsx`. Bending a strip and fitting two sets of points are
in Atelier, `packages/geometry`: `bendRibbon`, `rigidFit`.

**Why a list of its own.** A document has `faceJoins` beside `seamConnections`. A seam is two stretches of
outline of the same length; its corners, creases, sewing order and stress all rest on that. A rivet
in the middle of a panel has no edge, so it would have been an exception in each of those places. Files
without `faceJoins` open as before, and seam numbers do not change. The join names both markers, not
one its mate, because one marker can hold more than one piece and the side and angle belong to the pair.

**Known limits.**

- Leather has no weight here: straps arch, they do not hang.
- A strap with folds or a second layer on it is moved stiffly.
- *By holes* cannot know which face is meant. It takes the front; pick the join to change it.
- Fold and Final Product mode do not show joins.
- A lining sewn on by an edge seam is not counted as a layer.
- Joined pieces show sharp creases. A fold of more than 135° is drawn by the fold solver, as before.

## Clasps, magnets and metal trim

**What it does.** Three more kinds of hardware. *Turn-lock clasp* and *Hidden magnets* are placed with the
Rivet tool: the piece clicked first gets the window plate or the flap's magnet, the other the post or
the second magnet, in the same size. The Hardware tool (Piece → Join faces → *Hardware*, or H) places one
half alone, and *Metal trim*: a bar that lies along the edge it is put down near. Half, size, rotation
and the leather a post goes through are set in the bar above the drawing, in the inspector, and in the
bar on a phone. Changing the size, kind or half of one side changes the other too, in one undo step.

- *Drawing and exports.* The window, the four slits for the plate's prongs and the two for the post's are
  cuts, in SVG, cutter SVG, DXF, PDF and print. The outline of the plate, the base, a magnet and a trim
  are marks. Holes of rivets and snaps are now printed as well; before, print left all hardware out.
- *3D.* The plate has its window and the leather is open under it, so the post is seen through it. The knob
  stands across the window when the flap is down and along it when it is opened with the slider. Magnets
  are discs let into the leather, or hidden between two layers. A trim follows the leather it is on.
- *Checks.* The bar says how thick the flap is at the clasp beside what the post goes through, and how much
  leather lies between two magnets. Pins say when the post is too short; when there is more than 3 mm
  between magnets; when the halves differ in kind or size or are the same half; when metal reaches past
  an edge or over a fold; when the post stands across its window (*Turn it to …°*); and when another piece
  covers the clasp and needs the window too (*Cut it in …*). For magnets there is a line about cards with
  a magnetic stripe. No holding force is given: it depends on the magnet that is bought.

**Sizes, and where they come from.** Looked up on 2026-12-30.

| Part | Sizes offered | Source |
| --- | --- | --- |
| Turn lock, oval plate | 28 × 16 and 33 × 18 mm | rmleathersupply.com, product page |
| | 38 × 22 mm | maclaceleather.com.au and a walmart.com listing, seen only in search results |
| Its window | half the plate's length, 12/22 of its width | the last of these gives 19 × 12 mm inside |
| Leather a post goes through | 2.5 mm | a tandyleather.com listing for a round turn lock, seen only in search results |
| Magnets | 10, 12, 14 and 18 × 2 mm | 14 mm at buckleguy.com and 12 × 3 mm at themagnetbaron.com, seen only in search results; 10 and 18 mm, and 2 mm thick, have no source |

Shops do not print where the prongs are, so **the slits are a guess in proportion to the plate.** Lay the
part that was bought on the leather before cutting them. Every size can be typed.

**Where it lives.** `ops/hardware-parts.ts` has the sizes and outlines that the drawing, the exports and 3D all
use; `assembly/hardware-checks.ts` the checks; `three/hardware-models.ts` the metal; `components/HardwareFields.tsx`
the settings. The markers of a file are the same list as before, with optional `half`, `lengthMm`, `widthMm`,
`thicknessMm`, `reachMm`, `rotationDeg` and `face`, which only these kinds have. A half is a marker and not a
pair, because each belongs to a piece of its own and moves, copies and is deleted with it. An older
version of the app opens such a file and shows these markers as snaps with a 0.1 mm hole.

**Working with hidden metal.** Pick a hidden plate or a magnet with leather over it, and the inspector
says how large a one goes in there: 2 mm clear of stitch holes and other metal, 5 mm of the edges, and
not over a fold. One click makes it that long. *Made of* sets the metal; it starts at a usual thickness
for it and changes how stiff the plate is in 3D. *Cut a filler* makes a piece as thick as the metal, in the
shape of the leather over it, with the metal cut out, so that no ridge shows. *Cut a wrapper* makes a piece of
thin leather to fold round it. Both are real pieces: they are drawn, exported, and on the cutting list with
a step of their own. They are not drawn in 3D, and the filler does not follow the plate: cut it again after
moving the metal. The clearances, the starting thicknesses and the 0.4 mm from which a ridge is warned of are
judgements. `assembly/hidden-metal.ts`, `components/HiddenMetalFields.tsx`.

**Hidden plate.** A flat piece of metal between two layers of leather, so that a flap stays straight.
*Lies on* is the face that something is sewn over. It cuts nothing, stays unseen in 3D, and in the cutting
list is glued in before that seam. A pin says when nothing is sewn over it, or when a stitch hole on either
layer is on it or within 2 mm: the needle has to pass beside metal. The 0.5 mm it starts with and the 2 mm
are judgements. Makers put a layer of the same thickness round the metal so that its edges do not show, as
described for magnets on [leatherworker.net](https://leatherworker.net/forum/topic/86211-sewing-round-hidden-magnetic-snaps);
without it a straight ridge shows, which 3D does not draw.

**Heads of snaps and rivets** are seen where the leather over them has a hole of its own at that spot.
Otherwise that leather hides them, as when a snap is set in a lining before the lining is sewn on.

**Known limits.**

- One thickness goes for the whole document, so a flap skived thinner counts as full.
- Lining is counted when it is joined by a face join, not when an edge seam holds it.
- A trim is straight. Along an arched edge it is brought in until its ends lie on leather.
- The rivets or prongs of a trim are not drawn; add rivets for them.
- Magnets in a closed flap are not seen from outside, only named in the bar.
- Fold and Final Product mode do not show this metal.

## Line types

The forty line types are a grid of small samples, each showing the line itself and its number.

- Press one to draw with it. With shapes selected they get it too, as one step to undo; locked
  ones keep theirs. The keys `1`–`9` and `0` do the same for the first ten.
- Ctrl or Cmd and a click hides or shows one. What is hidden also leaves the selection.
- Double-click, or **Edit**, opens its name, use, style, colour, thickness and printing. The
  colour is set for the background you are drawing on, light or dark.
- Right-click: show only this one, select all its shapes, take them out of the selection, keep
  only them, or put the line type back as it was.
- The status bar names the line type, or for a selection its numbers and the total length.
- Two styles are new, dash dot and centre line. They go through DXF, PDF and project files.
  In a new drawing, 31 to 40 are dashed, dotted, dash dot and centre lines that are not cut.

Not brought over: a fill colour per line type. The Leather panel already colours areas.
