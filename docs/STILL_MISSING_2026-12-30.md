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
