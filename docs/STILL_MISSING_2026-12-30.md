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
