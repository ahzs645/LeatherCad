import { round } from '../cad/cad-geometry'
import { noteId, pocketItem } from '../fit/pocket-items'
import { ink } from './draft'
import { boxFit } from './pattern-layout'
import { walletDefaults } from './spec'

const green = '#176357'
const wine = '#883f39'
const outline = `fill="none" stroke="${ink.cut}" stroke-width=".23"`

/** The height of a visible card edge is easiest to read directly at the pocket lip. */
function exposureRuler(transform: string) {
  const ticks = Array.from({ length: 20 }, (_, i) => {
    const mm = i + 1
    return `<path d="M0 ${mm}h${mm % 5 ? 2 : 4}" stroke-width=".2" stroke="${green}"/>` + (mm % 5 ? ''
      : `<text x="5.2" y="${mm + .9}" font-size="2.6" fill="${green}">${mm}</text>`)
  })
  return `<g transform="${transform}">${ticks.join('')}</g>`
}

function testCard(x: number, side: boolean) {
  const card = pocketItem('card')!
  const w = card.longMm, h = card.shortMm
  const title = side ? 'Page or ID slot' : 'Transit or inner slip'
  return `<g transform="translate(${round(x)} 0)">
    <rect data-sample="${side ? 'card-side' : 'card-top'}" width="${w}" height="${h}" rx="3.18" ${outline}/>
    ${exposureRuler(side ? `translate(${w} 8) rotate(90)` : 'translate(7 0)')}
    <text x="7" y="29" font-size="4.2" font-weight="bold">${title}</text>
    <text x="7" y="36">ID-1 · ${w.toFixed(2)} × ${h} mm</text>
    <text x="7" y="42">Read the exposed edge in mm.</text>
    <text x="7" y="48">Test again with a ${card.thicknessMm} mm blank.</text>
  </g>`
}

function paper(id: 'book' | 'mini', y: number) {
  const book = id === 'book'
  const { longMm: w, shortMm: h } = pocketItem(book ? 'jpy-10000' : noteId('Blank', 154, 68))!
  const cue = book ? 'Turn the divider with one card, then two. Check both note stops.'
    : 'Slip the paper behind the liner. Check that the pouch stitches leave the bill path clear.'
  return `<g transform="translate(0 ${round(y)})">
    <rect data-sample="${id}-note" width="${w}" height="${h}" ${outline}/>
    <text x="8" y="11" font-weight="bold" fill="${book ? green : wine}" letter-spacing=".5">${book ? 'BOOK' : 'MINI'} TRIFOLD</text>
    <text x="${w - 8}" y="11" text-anchor="end">Paper insert</text>
    <text x="8" y="${h / 2}" font-weight="bold" font-size="6">${w} × ${h} mm</text>
    <text x="8" y="${h / 2 + 9}" font-size="3.25">${cue}</text>
    <path d="M8 ${h - 14} H${w - 8}" stroke="#bac9c4" stroke-width=".2"/>
    <text x="8" y="${h - 7}">Close the wallet, reopen it and check for trapped edges.</text>
  </g>`
}

/** A single sheet for both studies. All numbers in the SVG are millimetres. */
export function fitSampleSheet(width: number, height: number, format: 'A4' | 'US Letter') {
  const card = pocketItem('card')!
  const coin = pocketItem('jpy-coin-500')!
  const pouch = boxFit(walletDefaults('trifold')).insert
  const top = 16, bottom = 9
  const gap = (height - top - bottom - 76 - 68 - card.shortMm - pouch.heightMm) / 3
  const rowCards = 76 + 68 + 2 * gap
  const rowBox = rowCards + card.shortMm + gap
  const x = round((width - 180) / 2)
  return `<section>
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" font-size="3.15" fill="${ink.cut}">
    <g transform="translate(${x} 10)">
      <text y="1" font-weight="bold">Wallet fit samples · ${format} · Print at 100%</text>
      <text x="126" y="1" text-anchor="end">Check 50 mm</text>
      <path d="M130 -2v4 M130 0H180 M155 -1v2 M180 -2v4" stroke="${ink.cut}" stroke-width=".28"/>
    </g>
    <g transform="translate(${x} ${top})">
      ${paper('book', 0)}
      ${paper('mini', 76 + gap)}
      <g transform="translate(172 13) rotate(90)">
        <text x="25" y="-4" text-anchor="middle">Check 50 mm</text>
        <path d="M0 -2v4 M0 0H50 M25 -1v2 M50 -2v4" stroke="${ink.cut}" stroke-width=".28"/>
      </g>
      <g transform="translate(165 ${round(76 + gap + 34)}) rotate(90)" text-anchor="middle">
        <text y="-5" font-weight="bold">Measure both scales first.</text>
        <text y="1">Cut along the dark outlines.</text>
      </g>
      <g transform="translate(0 ${round(rowCards)})">
        ${testCard(0, false)}
        ${testCard(180 - card.longMm, true)}
      </g>
      <g transform="translate(0 ${round(rowBox)})">
        <rect data-sample="pouch" width="${pouch.widthMm}" height="${pouch.heightMm}" ${outline}/>
        <text x="7" y="12" font-weight="bold" fill="${wine}">MINI TRIFOLD</text>
        <text x="7" y="25" font-size="4.2" font-weight="bold">Pouch card</text>
        <text x="7" y="32">${pouch.widthMm} × ${pouch.heightMm} mm</text>
        <text x="7" y="41">Lift the small lid to try this sample.</text>
        <circle data-sample="coin" cx="111" cy="16" r="${coin.longMm / 2}" ${outline}/>
        <text x="111" y="15" text-anchor="middle" font-weight="bold">Coin</text>
        <text x="111" y="20" text-anchor="middle">Ø ${coin.longMm} mm</text>
        <text x="130" y="10" fill="${green}" font-weight="bold">BOOK TRIFOLD</text>
        <text x="130" y="17">Try the coin box.</text>
        <text x="130" y="23">Use a ${coin.thicknessMm} mm spacer</text>
        <text x="130" y="28">to check thickness.</text>
        <text x="98" y="40">Paper tests outline and reach. Check the real</text>
        <text x="98" y="46">stack on scrap before marking the snaps.</text>
      </g>
    </g>
  </svg>
</section>`
}
