# Magnet and closure library

**Piece › Magnets** opens a list of 375 magnets, magnetic snaps, sew-in magnets, money
clips, phone rings, tapes and steel discs from 18 shops and makers. Every one links to the
page its numbers come from. The list was gathered on 30 December 2026.

- **Find one** by name, shop or size, by kind, by what fits the area that is picked, or
  among those you marked or have.
- **Put it on the leather.** With an area selected it goes in the middle of it. A round
  opening in a piece counts as an area. With an edge selected a row of them stands in from
  the edge. It stays tied to the area: moved, turned or made larger, the area takes it along.
- **As a pair.** Pick the place for the other half, and both are joined as a closure that
  opens in 3D.
- **What you have.** Say how many are in your drawer. The window and the cutting list then
  say how many are still to buy. The browser keeps this for every pattern.
- **Change it later** with *From the library…* on a magnet that is there already.

## How strong it still is

A magnet's pull is measured on bare steel. Through leather there is less. The app works out
the share that is left from the magnet's size and the layers between
(`ops/magnet-pull.ts`). For a disc of 12 × 2 mm that is 63 % through 0.5 mm, 47 % through
1 mm and 30 % through 2 mm. For the one pair measured by
[K&J Magnetics](https://www.kjmagnetics.com/blog/magnetic-closures), 56 % was left through
0.5 mm. It is an estimate: glue, bent leather and halves that do not meet squarely take more.

## What is checked

From what makers of bags and wallets advise ([Weaver Leather Supply](https://weaverleathersupply.com),
[C&T Publishing](https://www.ctpub.com), [Buckleguy](https://www.buckleguy.com),
[Sew4Home](https://sew4home.com)):

- mark the sides that attract before anything is glued,
- put a washer and firm leather behind a snap with prongs, and check that the prongs reach
  through,
- keep stitch holes clear of metal, and metal clear of folds,
- keep magnets away from cards with a magnetic stripe.

The app never makes holes for prongs from the size of the cap: it draws marks, because the
same cap comes with different prongs. Press the real snap into the leather first.

## Where the data is

`data/closures.csv`, with sources and formulas in `public/licenses/closures.txt`. 44 entries
have no pull stated, and none was tested through leather. Prices and stock are not in it.
