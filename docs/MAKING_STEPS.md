# Making steps

Every pattern comes with the steps to make it. They are read off the drawing, so they
change when it does. The same list is used in four places:

- **3D › Making steps** shows them one by one on the model: what is glued so far, which
  edges and holes the step is about, and whether the pieces lie flat or stand up.
- **Output › Making instructions** prints them with a picture for each step, the tools and
  the materials. It saves as PDF or for Word.
- **Present**, in the steps panel and beside Open/Close, shows the pattern to somebody as
  slides over the whole window: the finished piece, its pieces, each joining step, and the
  piece folding shut. Choose one piece at the top to see where it sits, what it looks like on
  its own and only the steps it takes part in; it is orange and the rest see-through. Arrow
  keys turn the slides, the space bar plays them and Esc leaves. Nothing of it is saved.
- The project file keeps what you changed: your notes, steps you added, left out, ticked or
  moved, and the choices below. The rest is worked out again when it is opened.

## What decides the order

`ops/making-steps.ts` follows two rules.

- An edge that is out of reach once its piece is glued on is finished before that.
- A row of stitches is sewn before anything covers it.

Choices that change the steps, in the panel:

| Choice | Otherwise |
|---|---|
| Stitch holes are punched in the flat pieces | pierced through all layers after gluing |
| Round corners are cut on every piece | trimmed through all layers after gluing |
| Thread ends are melted | glued, or hidden inside |

A piece can have its sewn edges skived (0.6 mm over 8 mm to begin with). Text drawn on a
piece becomes a stamping step, unless its line type is a guide: then it only names the piece.
In 3D the sewn edges slope to the thickness they are skived to, the layers on them settle down
with them, and the letters are pressed into the front. In the step-by-step view both appear
once their step is done. Edges that are not sewn, such as a pocket's opening, stay as they are.

## What was added after watching wallets being made

Two videos of small wallets being sewn by hand were compared with the steps the app had.
These were missing: finish edges before they are out of reach, a trial fit without glue,
roughen the grain side where it is glued, pierce through all layers after gluing, trim
corners through all layers, skive, a punched hole at the end of an inside corner, a magnet
dressed in leather and glued in behind an opening, back stitches at both ends, hammer the
seam, melt the thread ends, and open the pockets with a bone folder.

## Limits

- What fits in a pocket is worked out with the full thickness, also where the edges are skived.
- How long glue and edge finish take to dry is not said; it depends on the product.
