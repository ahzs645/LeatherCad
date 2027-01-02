# Interface review, 2 January 2027

The editor was used by hand in Chromium as a new user would: on a laptop, on a tablet both ways up and on a phone, in light and dark. File imports, nesting, real devices and screen readers were not covered.

## Fixed

| What was wrong | What happens now |
|---|---|
| **Fit to content** in the print window only zoomed the drawing, and a wallet was cut off at one page. | **Use enough pages** sets the number of pages that holds the drawing. The warning names the button. |
| The lower tools of the left rail could not be reached on a low screen. | The rail scrolls. |
| On a tablet held sideways the **Draft** tab lay outside the bar. | The first tab is always in reach. |
| On a tablet the inspector lay over the drawing at first start. | It starts closed there. Its tab at the edge opens it. |
| On a phone the settings menu opened behind the canvas. | It opens over it. |
| A drawing was cut off when a panel opened or the 3D view came beside it. | A drawing that was all in view stays in view. A view that was zoomed into is left alone. |
| The open and close slider was 25 px wide in the **Both** view. | It is at least 120 px wide. |
| Undo right after start-up emptied the page. | Undo starts from the drawing that was opened. |
| Ctrl/Cmd+S opened the browser's own save window. | It saves the drawing. |
| Every SVG, PDF and DXF was called `leathercraft-export`. | It has the name of the drawing. |
| In the pattern library the picture covered the name and facts on a low screen. | They stand below each other. |
| Wallet studio had black number fields in dark mode. | Its fields are light, as the rest of it. |
| Help showed made-up crypto addresses with a **Copy** button. | They are gone. |
| “Run coupled WebGPU trial” and two more such buttons stood among the 3D settings. | They are under **Leather simulation (experimental)**, in plain words. |
| In Japanese a closed wallet was said to “have a lid”. | It says that it is closed. |

## Still open, most important first

1. **Seam allowance is drawn but not cut.** A new piece gets a 4 mm allowance on the screen. Print, cutter files and the cutting list leave it out. Decide whether leather pieces should start without one, or whether every output should include it. (`usePatternPieceCommands.ts`, `useExportActions.ts`, `cutting-list.ts`)
2. **Some patterns are wrong or open in 3D.** Many open with their seams apart until **Close seams** is pressed. The tote bag and the pencil case look wrong once closed.
3. **Dragging one side pulls a piece apart.** A click on an outline should take the whole piece, and a second click one side. (`useCanvasShapeDragInteractions.ts`)
4. **Finished patterns open with warnings.** The rule asks for a fold radius of 1.5 times the leather (`MIN_FOLD_RADIUS_RATIO`). Creased wallet folds are tighter by design, so the billfold and both studio wallets show orange pins. A maker should decide the rule for a creased fold.
5. **No size while drawing.** A line or rectangle shows its length only once it is done.
6. **The phone Options menu has over 100 buttons** in one list. It needs groups or a search.
7. **Help links go to the original app's website** and donation pages. The owner should confirm or replace them. (`HelpModal.tsx`)
8. **Wallet studio is in English only**, and about half of the German is missing.
9. **The Output tab does not fit at 1440 px.** Its last commands need a sideways scroll. Templates, tracing and AI could move to another tab.
10. **The list of pieces is twice as long as needed**, because each piece has a row for its label.
11. **Long notes of hardware run across other pieces** on the drawing. They could show on hover or when selected.
12. **The cutting list names unknown edge colours by code**, such as “Paint the edges (#49232a)”.
