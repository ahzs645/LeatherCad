---
name: wallet-fit-review
description: Use before delivering a LeatherCad wallet recipe, cutting pattern, assembled 3D model or printable mock-up. Check dimensional evidence, pocket access, seam pairs, fold order, hardware registration, export scale and physical test limitations.
---

# Review a wallet prototype

Use the repository root and [Wallet studio](../../../docs/WALLET_STUDIO.md). Work on a copy of the user's recipe. Preserve its source labels and unmodified measurements.

## Establish what was tested

```sh
pnpm check:engine
pnpm wallet:build --recipe path/to/design.wallet.json --check
pnpm wallet:build --recipe path/to/design.wallet.json --samples --out artifacts/fit-study
pnpm wallet:verify
```

- Check the actual recipe in the first two wallet commands. The sweep checks representative designs across both hands. It cannot certify arbitrary input combinations.
- For changes to the generator or preview, run `pnpm typecheck`, `pnpm test --maxWorkers=2`, `pnpm build` and `pnpm test:e2e wallet-studio.spec.ts --project chromium --workers=1`. Keep the separate garment-engine results separate from the wallet checks.
- In the report, investigate all errors. Require closed piece boundaries, a finished mesh and sewn path to the shell for every part, matched punches, both snap pairs and unobstructed openings. Record warnings, including when flat paper must fold or there is too little room beside a seam. Examine the folded box mouth separately from the flat panel width.

## Check the connections

1. Inspect **Pattern** on both sides. Select each critical seam, including its mating edge. Follow **Inspect in 3D** to verify the pair. Check grain side, handedness, crease direction and free edges. A hinge needs room to turn.
2. Check the opened, partly wrapped and closed states. Inspect the pouch lid, bellows and turning leaf independently. Tuck the page, close the smaller lid, bring up the lower leaf, then close the long flap. Check for crossing layers, exposed metal and displaced snap centres, including on the opposite hand.
3. Reopen the native drawing. Compare dimensions and part count. Inspect the GLB in a glTF 2.0 viewer or local validator, including its scale in metres. Inspect the full-size SVG in millimetres. The preview inserts illustrate placement. They do not test capacity, contact, compression or friction.

## Check the physical pattern

- Print the correct A4 or US Letter sheets at **100% / actual size**. Measure each 50 mm gauge and one known cut length on each axis. Stop if the printer changed scale.
- Choose **Pattern → Print → Fit samples** or open the generated sample sheet. Check both axes. Read the 85.60 × 53.98 mm card ruler at the lip. Use a 154 × 68 or 160 × 76 mm blank for the bill path. Start with one item per opening. Test the intended stack separately with realistic thickness. Check insertion, retrieval, retention and closure.
- Repeat the folds with scrap from the intended hide, including lining, edge turn and reinforcement. Check folded thickness and post length. Transfer snap centres from the loaded mock-up before punching the final leather.

Report what passed numerically, warnings, any failure, which input and pose produced it and whether the physical trial took place. Never infer a tested loaded capacity from empty bounds or a successful GLB export.

## Check the camera against footage

When the reference moves, follow the [motion comparison guide](../../../scripts/wallet-motion/README.md). Mark cuts and occlusions. Compare the projected silhouette, then the panel boundaries and snap centres. Check both the key poses and frames between them. In an edge view, check the rounded roll and lower return. In a top view, check the gap, floor and folded sides of the open pouch. Keep changes to perspective and illustrative spread separate from physical dimensions. Report the skipped intervals and any uncertain joins.
