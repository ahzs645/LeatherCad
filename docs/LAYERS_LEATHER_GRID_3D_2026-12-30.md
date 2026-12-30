# Drawing, layers, leather, grid and the 3D link

Implemented 2026-12-30, after a second walk through the captured reference editor. Behaviour was reproduced from its observable interface; no reference code, text or assets were copied. This continues the [interface implementation report](INTERFACE_IMPLEMENTATION_2026-11-01.md).

## Drawing by pointing

| Change | Details | Where |
| --- | --- | --- |
| Pick, drag, offset, corner | The nearest line is picked and highlighted before the click. Offset and Corner show their result under the pointer and stay on until Done or Escape. | [`edit-commands.ts`](../src/features/editor/ops/edit-commands.ts), [`EditCommandBar.tsx`](../src/features/editor/components/EditCommandBar.tsx) |
| Trim | Removes the part up to the nearest crossing on each side, and shows it first. | [`trim-edit.ts`](../src/features/editor/ops/trim-edit.ts) |
| Stitch a line | Holes along a whole run, previewed, by fixed distance or by count. | [`stitch-run.ts`](../src/features/editor/ops/stitch-run.ts) |
| Drawing check | Finds ends that do not meet, tiny lines and duplicates; fixes one or all. | [`drawing-check.ts`](../src/features/editor/ops/drawing-check.ts) |

**Areas.** Offset (with nothing selected) and Leather point at an enclosed area. It can be a joined outline or what crossing lines enclose. The **Area** choice says whether an outline that lines cross counts as a whole or as the parts between them. ([`enclosed-areas.ts`](../src/features/editor/ops/enclosed-areas.ts), Atelier `planarRegions`)

## Grid

Snap points near the pointer show as dots. Resting near one while drawing, or while dragging an end, opens a 4x magnifier with a finer grid that the point snaps to; moving away closes it. Lines drawn almost level or upright become exactly so. Ctrl/Cmd places a point freely. **Grid…** in the status bar holds spacing, unit, rulers, what to snap to, the dots and the magnifier; the Document tab shows the same panel. ([`aiming.ts`](../src/features/editor/ops/aiming.ts), [`GridOptions.tsx`](../src/features/editor/components/GridOptions.tsx))

## Layers

Right-click a layer, or use ⋯. Every entry acts on that layer and is one undo step: show only it, select what is on it, move or copy the selection to it or to a new layer, merge it down or into any other, merge all. ([`layer-menu.ts`](../src/features/editor/workbench/layer-menu.ts))

- **Ignore:** the layer stays in view, faint, and cannot be picked, snapped to or taken by Select all. The setting was stored before but did nothing.
- **Keep apart:** the layer snaps only to itself and no other layer snaps to it. It still opts out of linked groups.
- **Colour lines by layer** puts a colour swatch on each row.

## Leather

Add a picture or a plain colour, choose **Cover areas by clicking**, then click an area to cover or bare it. Dragging moves the picture. It keeps its proportions, repeats where it is too small, and can be turned, flipped, scaled, reordered, or drawn over the lines to hide them. An area carries one leather.

On the phone, **Leather** in Options opens the same panel under the drawing. It folds to a strip, and two fingers zoom without moving the leather.

Leather shows on the 3D model in Final Product, Assembled and Fold: turned, repeated and two-leather panels match the drawing, and undo and dragging reach the open 3D view. The model shows it opaque, whatever its opacity on the drawing. It outranks the older 3D texture setting on the pieces it covers. ([`LeatherAreas.tsx`](../src/features/editor/components/canvas/LeatherAreas.tsx), [`leather-image-fill-ops.ts`](../src/features/editor/ops/leather-image-fill-ops.ts), [`leather-skins.ts`](../src/features/editor/three/leather-skins.ts))

## 3D

- The floor uses the 2D grid's steps in real millimetres, and says which.
- "All seams closed" used to count stitches only. The gap is now measured on the leather as drawn, and the widest seam is named. **Close seams** rolls, wraps or arches pieces to shut them; it closes all four seamed samples in one undo step.
- Final Folds sliders move the wallet: an angle set by hand outranks the timeline.
- Outlines open by up to 3 mm are bridged in 3D with a warning naming the piece; larger gaps are reported.
- One selection and one pointer in both views, in Final Product too. Assembly problems are pinned on the 2D pattern, with a fix where there is one.

See the [seam review](SEAM_2D_3D_REVIEW.md) for the geometry.

## Known limits

- Leather laid on the drawing covers both sides of a piece in 3D, the back a little darker; the flesh side has no leather of its own. The 3D light makes upward faces paler than the picture.
- A narrow, pointed piece folded flat on itself stays about 3 mm open at its tip, and is named. Seams that curve both ways, or that need a crease nobody drew, now close, and creases you drew are turned first; see `SEAM_2D_3D_REVIEW.md`.
