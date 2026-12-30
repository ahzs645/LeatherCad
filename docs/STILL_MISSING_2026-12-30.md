# Still missing, 2026-12-30: what was added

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
