import type { InsertView } from './preview-inserts'
import { walletPose, type WalletPose } from './preview-pose'
import type { WalletDesign, WalletSpec } from './spec'

/** From the wallet towards the viewer. x runs along the folds, y up off the bench, z to the foot of the wrap. */
export type Look = readonly [number, number, number]
export type TourStep = { title: string; text: string; pose: WalletPose; look: Look; contents: InsertView }

const looks = {
  front: [-0.46, 1.01, 0.9],
  back: [0.46, -1.01, -0.9],
  edge: [-1, 0.16, 0.24],
  spread: [-0.89, 1.01, 0.44],
  box: [-0.56, 0.94, -1.36],
  behind: [-1.1, 0.62, 0.5],
} satisfies Record<string, Look>

type Entry = [title: string, text: string, look: keyof typeof looks, pose?: Partial<WalletPose>, contents?: InsertView]

const tours: Record<WalletDesign, Entry[]> = {
  book: [
    ['Back and tab', 'The tab folds over the open edge. One row of stitches holds both of its sides.', 'back', { open: 0 }],
    ['Open edge', 'Notes and the side card slip go in here. The other long edge is the sewn spine.', 'edge', { open: 0 }],
    ['Flap', 'One snap closes the wrap. Its stud sits in a stitched band, so nothing shows on the front.', 'front', { open: 0.5 }],
    ['Spread', 'The coin box stands on a leaf that runs the length of the wrap. Lining shows only along the flap.', 'spread'],
    ['Coin box', 'The lid has its own snap. Folded bellows let the box open wide.', 'box', { pocket: 1 }, 'pouch'],
    ['Hidden ID slot', 'A card slides behind the front wall of the coin box.', 'box', { pocket: 1 }, 'id'],
    ['Turning leaf', 'The leaf turns on the spine like a notebook page. Its foot is sewn for a short way and stops the notes.', 'behind', { page: 0.56 }],
    ['Page and notes', 'The page turns too. Cards go in its pocket, and notes lie flat along the lining.', 'behind', { page: 1 }, 'page'],
    ['Closed', 'The lower leaf folds up first and the flap comes over it.', 'front', { open: 0 }],
  ],
  trifold: [
    ['Back', 'A transit card slides into the slip on the back.', 'back', { open: 0 }],
    ['Open edge', 'Notes go in along this edge. The liner is sewn along the other one.', 'edge', { open: 0 }],
    ['Flap', 'The stud sits in a facing, so nothing shows on the front.', 'front', { open: 0.5 }],
    ['Spread', 'Notes lie behind the liner. Two cards share the slip on the lower leaf.', 'spread', {}, 'wallet'],
    ['Card pouch', 'The pouch has a lid and a snap of its own.', 'box', { pocket: 1 }, 'pouch'],
    ['Closed', 'The lower leaf folds up first and the flap comes over it.', 'front', { open: 0 }],
  ],
}

/** The features in the order of the reference clip, seen from the side that opens. */
export function walletTour({ design, hand }: WalletSpec): TourStep[] {
  const mirror = hand === 'right' ? -1 : 1
  return tours[design].map(([title, text, look, pose, contents = 'empty']) => {
    const [x, y, z] = looks[look]
    return { title, text, pose: walletPose(pose), look: [x * mirror, y, z], contents }
  })
}

const ease = (t: number) => t * t * (3 - 2 * t)

export type TourFrame = Pick<TourStep, 'pose' | 'look'>

/** Between two steps. What has to be closed first is closed in the first half. */
export function betweenSteps(from: TourFrame, to: TourFrame, time: number): TourFrame {
  if (time <= 0 || time >= 1) return time < 1 ? { pose: from.pose, look: from.look } : { pose: to.pose, look: to.look }
  const first = ease(Math.min(1, time * 2))
  const second = ease(Math.max(0, time * 2 - 1))
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  const leaves = (key: 'pocket' | 'page') => mix(from.pose[key], to.pose[key], to.pose[key] < from.pose[key] ? first : second)
  const closing = to.pose.open < from.pose.open
  const inside = from.pose.pocket + from.pose.page + to.pose.pocket + to.pose.page > 0
  const open = mix(from.pose.open, to.pose.open, !inside ? ease(time) : closing ? second : first)
  const turn = ease(time)
  return {
    pose: { open, pocket: leaves('pocket'), page: leaves('page'), explode: mix(from.pose.explode, to.pose.explode, first) },
    look: [0, 1, 2].map((i) => mix(from.look[i], to.look[i], turn)) as unknown as Look,
  }
}
