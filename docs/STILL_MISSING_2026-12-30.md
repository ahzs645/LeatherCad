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
# From the still-missing list, 30 December 2026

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
