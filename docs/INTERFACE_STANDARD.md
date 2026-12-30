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
