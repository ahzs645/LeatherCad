import type { WalletDesign, WalletDimension } from './spec'
import type { InitialReference } from './capture-files'

export type Observation = { id: string; time: number; title: string; note: string }
export type Study = {
  name: string
  label: string
  source: string
  maker: string
  published: string
  inferred: string
  frames: Observation[]
  calibration: { id: string; mm: number; field: WalletDimension; points: number[][] }
  assembly: string[]
}

export const studies: Record<WalletDesign, Study> = {
  trifold: {
    name: 'Mini trifold',
    label: 'Transit slip',
    source: 'https://www.idus.com/v2/product/4f83abe5-24e0-46e4-96d4-a4a6b4069eb7',
    maker: 'WhiteStitch',
    published: 'The second run measures 102 × 75 mm closed and 200 mm open. The listing specifies 0.5 mm Nappa. Its approximate 30 mm depth is for the whole wallet.',
    inferred: 'The rear stop, pouch depth, snap centres and hidden seams need a mock-up. The slot should show about 11 mm of a card.',
    frames: [
      { id: 'open', time: 0.4, title: 'Inside', note: 'The broad flap sits behind a smaller lid. Both closures lie on the centreline.' },
      { id: 'pouch', time: 2.3, title: 'Card pouch', note: 'Business cards slide into the central pouch. Its lid can close independently.' },
      { id: 'slip', time: 3, title: 'Lower slip', note: 'Several cards share one straight opening on the lower leaf.' },
      { id: 'notes', time: 3.63, title: 'Bill path', note: 'The long edge opens behind the pockets. A cross seam here would catch the notes.' },
      { id: 'external', time: 4, title: 'Transit slot', note: 'Compare the blue card’s 85.6 mm edge with the shell. They sit at slightly different depths.' },
      { id: 'closed', time: 5.47, title: 'Closed flap', note: 'The lower leaf turns in first. The rounded outer flap hides the main snap.' },
    ],
    calibration: { id: 'external', mm: 85.6, field: 'widthMm', points: [[222, 460], [527, 436], [193, 463], [559, 433]] },
    assembly: [
      'Cut the wrap, liner and pocket parts in paper. Check the 50 mm gauge and crease both spines.',
      'Mark the flap stud on the facing. Attach the transit slip to the reverse of the wrap. Test the stop with a blank card.',
      'Fit the short lid to the pouch back. Fold both bellows inward and join their edges to the back and front. Leave the mouth free.',
      'Attach the pouch and lower card slip to the liner. Keep all cross stitches clear of the bill path behind it.',
      'Baste the liner to the wrap. Leave the chosen long edge open. Close the small pouch, fold up the lower leaf and bring the flap over it.',
    ],
  },
  book: {
    name: 'Book trifold',
    label: 'Turning leaf and page',
    source: 'https://www.creema-springs.jp/projects/ambico-mini',
    maker: 'LeatherWorks TANTAN · Stra mini',
    published: 'The campaign gives about 95 × 80 mm closed and 40 mm thick when loaded. The wallet comes in one leather or two and for either hand. The coin box has a lined ID slot.',
    inferred: 'The open length, leather weight and both gussets are estimates. The back slip behind the lining is read from its tab and one row of stitches. The notes shown behind the leaf are a size check.',
    frames: [
      { id: 'page', time: 2.63, title: 'Turning leaf', note: 'The coin box leaf and a short page turn on one long edge. The page has a card pocket underneath.' },
      { id: 'open', time: 8.5, title: 'Coin lid', note: 'The short inner lid closes the box separately from the outer wrap.' },
      { id: 'pouch', time: 11.33, title: 'Bellows', note: 'Folded side walls let the coin box open wide. Their tops need to move freely.' },
      { id: 'hidden', time: 12.4, title: 'ID sleeve', note: 'A white card emerges from the inner face of the front wall. Shield it from the snap back.' },
      { id: 'fold', time: 13.53, title: 'Lower leaf', note: 'The lower leaf turns up to expose the outer socket. Tuck the page and gussets in first.' },
      { id: 'closed', time: 18.2, title: 'Stepped front', note: 'Two rounded stitched edges overlap. Use the published 95 mm width for a rough height check.' },
    ],
    calibration: { id: 'closed', mm: 95, field: 'heightMm', points: [[258, 480], [640, 651], [393, 543], [257, 863]] },
    assembly: [
      'Print the pattern at actual size. Check the 50 mm gauge. Crease the two spines on a paper wrap.',
      'Set the stud in the lining and sew its band to the flap. Fold the tab of the card slip over the open edge and sew both sides of it in one row.',
      'Sew the card pocket to the underside of the page. Stack the slip, the lining, the page and the coin box leaf along the spine and sew through them together.',
      'Sew the foot of the coin box leaf for 28 mm from the spine only. Lay a 160 × 76 mm paper note behind it and turn the leaf.',
      'Mark the pouch socket before adding the ID lining. Test access to the scoop. Join the two folded bellows to the front and back and fit the short lid.',
      'Attach the box to its leaf before you sew the spine. Close the coin lid, fold the lower leaf up and bring the flap over it.',
    ],
  },
}

export function timeLabel(seconds: number) {
  return seconds.toFixed(2) + ' s'
}

/** Only the local, opt-in demo build contains reference images. Each key is a fixed observation ID. */
export type StudyFrames = Partial<Record<WalletDesign, Record<string, string>>>
export function initialFrame(design: WalletDesign, id: string, frames?: StudyFrames): InitialReference {
  const study = studies[design]
  const observation = study.frames.find((frame) => frame.id === id)
  const initialSrc = frames?.[design]?.[id]
  if (!initialSrc || !observation) return {}
  const { calibration } = study
  return {
    initialSrc,
    initialName: study.name + ' · ' + observation.title,
    initialTimeSec: observation.time,
    ...(calibration.id === id ? {
      initialKnownMm: calibration.mm, initialField: calibration.field,
      initialMarks: calibration.points.map(([x, y]) => ({ x: x / 720, y: y / 1280 })),
    } : {}),
  }
}
