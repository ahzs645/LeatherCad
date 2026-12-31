# Interface languages

Language switching is available in the workbench header, in the phone Options menu, and in the main Options dialog. It updates controls immediately, sets the document’s HTML language for assistive technology, and persists the choice in this browser. English is the default.

## Coverage

The catalog offers the same 20 languages as the reviewed reference app. Coverage is deliberately distinguished:

| Language | Bundled translation entries | Scope |
| --- | ---: | --- |
| English | Source text | Default interface and fallback |
| Japanese | 4820 | The workbench, every window and panel, tool hints, the status line, and the warnings of files that are read or written |
| Armenian, Danish, German, Spanish, Finnish, French, Italian, Korean, Norwegian, Polish, Brazilian Portuguese, Portuguese, Romanian, Russian, Turkish, Ukrainian, Traditional Chinese, Simplified Chinese | 170 each | Editing shell and tools, common file actions, recovery decisions/actions, native geometry/protection inspector, and shared print/manufacturing controls |

All 19 non-English dictionaries include the recovery choice, replacement warning and actions; native cubic/ellipse fields, validation and shape-protection controls; and 39 shared specialist labels, four fit-calibration actions and physical-unit aliases. Japanese additionally supplies the complete currently inventoried print-preview and manufacturing control copy. Recovery timestamps use the selected locale. Domain identifiers, paper IDs and canonical millimetre values do not change.

The used-key audit finds 2421 keys. It resolves 2413 in Japanese; the others are the same in both languages (AI, DXF, PDF, SVG, X (mm)). In each smaller dictionary it resolves about 141, so most windows are still English there. These are counts of inventoried keys, not product-completeness percentages. The audit also lists 34 texts that are not translated on purpose: units, format names, addresses and typed commands.

Remaining work: the windows in the 18 smaller dictionaries; and, in every language, errors sent by a backend, raw errors of the browser and of libraries, assembly diagnostics made from piece names, the AI builder’s prompt and schema messages, the licence text, and default names that become part of a drawing (“Fold 1”, “… copy”). The supplied translations have not had native-speaking CAD or manufacturing review.

`getLocaleCoverage` in `ops/locale-dictionaries.ts` exposes counts and scope from the actual dictionaries. Brazilian Portuguese uses `pt-BR`, Traditional Chinese uses `zh-TW`, and Simplified Chinese uses `zh-CN` so the HTML language is a valid locale tag.

Document names, user-supplied layer/piece labels, catalog contents and saved geometry are preserved. Changing the interface language does not translate or rewrite the drawing.

## Custom translations

Existing TSV and JSON translation imports continue to work. An imported value overrides the selected built-in language. Clearing custom translations restores that language; it does not force the interface back to English.

Supported examples:

```text
Save	保存する
Import DXF	DXF ファイルを読み込む
```

```json
{
  "Save": "保存する",
  "stl.download": "STL ファイルを保存"
}
```

For `t(key, englishFallback)`, lookup order is imported key, imported English fallback, built-in key, built-in English fallback, then unchanged English fallback. This permits stable semantic keys for new UI while retaining existing plain-label imports. Missing entries are never shown as fabricated translations.

## Adding translated UI

Call `useTranslate` in the component and translate application-owned copy, labels and accessibility text. Do not translate user data or operation identifiers. Keep command IDs and `data-testid` values stable.

```tsx
const t = useTranslate()
return <button>{t('stl.download', 'Download STL')}</button>
```

Keep a sentence whole and put its values in with `fillText(t('{count} shapes'), { count })`. Do not glue translated words together: other languages order them differently. When one English word needs two translations, give it a key of its own with the English as fallback, such as `t('Back.side', 'Back')`.

The messages of the status line are made in English all over the app and translated where they are shown: `ops/say-status.ts` finds the template a message was made from and fills in the translated one. Add the Japanese of a new message to `ops/locale-ja-status.ts`. Tests read the source and name every text of the workbench, the windows and the status line that has no Japanese (`ops/locale-ja-*.test.ts`).

The hook uses browser preference/override stores and can render in reusable workbench components without requiring the editor’s document providers. Storage listeners are shared, snapshots are stable, and live imported overrides notify already-mounted consumers.

## Verification

`LanguageSelector.test.tsx` verifies actual header/ribbon switching, persistence, imported overrides, fallback, cross-tab updates, sample German/French/Chinese controls and shared-key coverage for all selectable languages. `SpecialistLocalization.test.tsx` renders every locale's recovery decisions and native inspector, checks canonical geometry/settings and user group/draft preservation, and exercises localized print/manufacturing inputs, whole-message placeholders and imported overrides. Existing Workbench tests continue to run in English.

`e2e/localization.spec.ts` checks desktop Japanese/German switching and persistence, the phone language selector, and Japanese/German print controls at desktop and 390px phone widths. The print check preserves paper IDs and numeric input, verifies exact US Letter dimensions, checks horizontal overflow and reaches the print action by scrolling. Screenshots are in [desktop print](verification/specialist-print-desktop.png), [Japanese phone print](verification/specialist-print-phone.png) and [German phone print](verification/specialist-print-german-phone.png). These checks do not replace fluent-speaker review or prove complete localization of all 20 languages.

`StlCalibrationDownload.test.tsx` verifies independent checklist downloads without Worker support, one cached gauge packet, synchronous startup/post failures, malformed-response retry and cancellation after timeout or unmount. `e2e/calibration.spec.ts` downloads the actual worker-generated 88 × 60 × 8 mm gauge, verifies the current drawing STL remains byte-identical, and checks the Japanese panel at 390px. See [calibration panel](verification/specialist-calibration-panel.png) and [Japanese phone panel](verification/specialist-calibration-phone.png). Physical printing and hardware measurements remain unperformed.

## Source-backed coverage audit

Run `node scripts/audit-localization.mjs --out docs/verification/localization-coverage.json --check-core` to regenerate the [used-key inventory](verification/localization-coverage.json). It inventories static/conditional `t()` keys and known tool/ribbon/settings/manufacturing label and application-owned manufacturing-error registries, reports built-in key/fallback availability by workflow and locale, and lists dynamic key expressions for manual review. Missing-key lists are deduplicated across locales with the same coverage.

The report separately lists candidate unwired JSX/accessibility copy for manual review, and validates placeholder sets in built-in translations. Candidates are not counted as translated keys. Dynamic expressions remain visible rather than being assumed covered. Imported custom translations and user-generated text are excluded. `--check-core` fails when a selectable language lacks the shared shell, recovery, specialist-control or native-editor vocabulary, or when a built-in placeholder set changes. Deeper workflow gaps remain visible; linguistic quality requires human review.
