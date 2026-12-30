# Still missing: what was added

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
