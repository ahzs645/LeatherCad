# Leather, thread and tools a pattern takes

**Output › Cutting list** works these out from the drawing. **Output › Making instructions**
prints them in front of the steps.

## Leather

The list shows the area of the pieces, what to buy, and what that costs when a price is
filled in. What to buy is the larger of two numbers:

1. the area of the pieces plus waste, and
2. the smallest rectangle the pieces were laid out on, 5 mm apart and 5 mm in from the
   edge (`ops/leather-needed.ts`). Up to 40 pieces are laid out; with more only the first counts.

How much waste there is goes by where the leather comes from. It can be set by hand.

| Leather | Waste |
|---|---|
| A panel cut to size | 15 % |
| A shoulder, back or side (the default) | 25 % |
| Belly, or leather with scars and brands | 35 % |

These are rules of thumb. No standard was found, and the sources differ:

| Source | What it says |
|---|---|
| [Price Prof Tools](https://priceprofittools.com/guides/how-to-price-leather-goods) | 3–10 % for small flat goods, 15–20 % and more for bags |
| [Stitch Math](https://stitchmath.net/tools/leather-project-calculator) | 15 % with some practice, 30 % for beginners |
| [Calculator Hub](https://calculatorhub.com/tools/leather-area-calculator) | 10–15 % for panels cut to size, 25 % for whole hides |
| [Complete Calculators](https://completecalculators.com/calculators/leathercraft/leather-quantity-calculator) | 15–20 % for sides and shoulders, 25–35 % for belly or branded leather |

Not counted: the direction of the grain, stretch, and scars where they really are.

## Thread and needles

Thread is measured along the seams: twice the row for a saddle stitch, the way through the
leather at every hole, and what is left over at the ends. It comes out within the 3.2–4.4
times the seam that [Leather Compass](https://leathercompass.com/en/guide/leather-thread-calculator)
gives for usual leather.

`ops/thread-size.ts` pairs the thread with the distance between the holes, and a John James
harness needle with the thread. Both can be changed.

| Holes apart, up to | Thread | Needle |
|---|---|---|
| 2.7 mm | 0.45 mm | 004 |
| 3.6 mm | 0.55 mm | 002 |
| 4.2 mm | 0.6 mm | 002 |
| 5.2 mm | 0.8 mm | 1 |
| more | 1 mm | 0 |

Makers do not agree to the tenth of a millimetre. This is what lies between
[Stitch Math](https://stitchmath.net/tools/needle-thread-size-calculator),
[British Leather Supplies](https://britishleathersupplies.co.uk/blogs/journal/what-size-thread-for-leather-complete-uk-guide-2026),
[Stitch & Mallet](https://stitchandmallet.com/guides/stitch-spacing) and
[Leathercraft Haven](https://leathercrafthaven.com/best-stitch-length-leather).

## Tools

`ops/making-tools.ts` reads the tools off the steps, in the sizes drawn: a 16 mm punch for a
16 mm window, a corner template for 10 mm corners, irons for the distance between the holes.
A step that is left out takes its tools with it. Tick the ones you have; the browser keeps
that for every pattern. What gets used up is listed apart from the tools.

Checked against the starting sets of [Tandy](https://tandyleather.com) and
[Sailrite](https://www.sailrite.com/leatherworking-tools-for-beginners).

## Not in the list

- Glue, edge paint and dye are named, without an amount.
- Lining cloth has its area, without waste of its own.
- There is one price for each leather, and no price for your time.
