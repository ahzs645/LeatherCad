# One look for windows, panels and controls

Every window is a [`ModalWindow`](../src/features/editor/components/ModalWindow.tsx); its look is
in [`_windows.scss`](../src/app/styles/partials/_windows.scss). Controls outside windows take their
size from the tokens in [`_controls.scss`](../src/app/styles/partials/_controls.scss).

## Sizes

| | Windows | Panels, tool bars |
| --- | --- | --- |
| Control height | 32 px (touch 44) | `--ctl-h`, 26 px (touch 44) |
| Text and controls | 13 px | `--ctl-font`, 12 px |
| Hints and notes | 12 px, muted | `--ctl-font-small`, 11 px, muted |
| Group heading | 13 px bold | 12 px bold |
| Between rows of a group | 8 px | 6 px |
| Between groups, and padding | 16 px (12 on a phone) | 12 px |
| Corner of a control | `--ctl-radius` | `--ctl-radius` |

Colours come from the theme's variables only, so that light and dark both work.

## A window

- **Header**: the title, at most a line under it, and × at the right. No second Close or Done.
- **Body**: groups (`.window-section`, with an `h3` when there is more than one). Only the body scrolls.
- **Footer**: only when the window *does* something. Cancel, then the action as `.button-primary` last, at the
  right. The button says what it does ("Import", "Apply size"), not "OK". What deletes or resets goes at the
  left in `footerStart`, as `.button-danger` when it cannot be undone. Settings that hold at once need no footer.
- **Width**: `s` a question, `m` a form, `l` a form beside a picture or a list, `xl` a table with filters.

## Fields

- `.field-row`: label left, field right, all fields of a window in one line and equally wide.
- `.field-stack`: label over field, in columns (`.field-grid`) or for long text.
- `.check-row`: tick box, then its text, on one line.
- `.button-row`: buttons that belong together inside the body.
- `.window-notice`: something to know before going on; with `.is-problem` when something is wrong.
- Units stand in the label, "Width (mm)", or directly behind the field, the same way within one window.
- Sentence case everywhere: "Pattern page", not "Pattern Page". Headings are not in capitals.
- `.segmented`: two to four choices of which one is on, as joined buttons.
- `.check-grid`: many tick boxes, in as many columns as fit.
- `.window-list`: rows of things, each with its buttons at the right.
- `.fact-list`: a name and what it is, line by line.

## Windows with more than one part

- `.window-columns` with `.window-column`: two columns that scroll together.
- `.window-split`: columns that scroll each for themselves, such as settings beside a page (cutting list, closures).
- `.window-with-nav` with `.window-nav`: a list of pages at the left; on a phone it stands on top.

## Names on the drawing

All writing on the canvas (piece names, hardware, seam notes) goes through one layer, `CanvasLabelLayer`, so
that no two texts lie on each other. `ops/label-places.ts` finds the places: a label says where it would like to
be, and gets the nearest spot clear of other texts, of symbols and, where it can, of lines. A piece's name
stays inside its outline, gets a little smaller to fit, or stands just outside. What still has no room is left
out until there is more on zooming in. Hardware shows its short name; its full text appears when it is selected
or pointed at. Add new writing as a wish in `ops/canvas-labels.ts`, never as a text of its own.

## Tool bars

A tab of the ribbon fits a window 1700 px wide without scrolling. When one gets too full, move a group to the tab
it belongs to rather than let its end disappear.
