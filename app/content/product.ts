/**
 * Everything the page says. The perfume is named only here: the header, the giant
 * word, the label on the bottle, the page title and the meta tags all read it.
 */
const name = 'Nocturne'

export const product = {
  name,
  kind: 'eau de parfum',
  description: 'A fictional eau de parfum told as one night: bergamot at nine, smoke at one, leather by morning. Smoke and glass are drawn live in WebGL.',
  disclaimer: 'Concept mock-up. The perfume and prices are fictional.',
} as const

export interface StoryScene {
  id: string
  /** The giant word. It is painted on the canvas and kept in HTML as a heading. */
  word: string
  text: string
  aside: string
}

export const storyScenes: readonly StoryScene[] = [
  {
    id: 'top',
    word: name,
    text: 'An eau de parfum that starts at nine in the evening and is still there at breakfast.',
    aside: 'Move through the smoke. Scroll to open the bottle.',
  },
  {
    id: 'bergamot',
    word: 'Bergamot',
    text: 'Cold peel, split with a thumbnail. It is loud and bright, and it leaves early.',
    aside: 'The first ten minutes',
  },
  {
    id: 'smoke',
    word: 'Smoke',
    text: 'Birch tar and a match someone just blew out. People will lean in to place it.',
    aside: 'Until one in the morning',
  },
  {
    id: 'leather',
    word: 'Leather',
    text: 'A jacket that was never yours. Heavy, warm, close to the skin.',
    aside: 'Until you wash it off',
  },
]

export const buyScene = {
  id: 'buy',
  title: 'Wear it out',
  text: 'One scent, three sizes. The large one lasts about a year of evenings.',
} as const

/** Bottle sizes in millilitres and their prices in euros. */
export const prices = { 30: 68, 50: 94, 100: 138 } as const

export type Size = keyof typeof prices

export const sizes: readonly Size[] = [30, 50, 100]
export const defaultSize: Size = 50

export function formatPrice(size: Size): string {
  return formatEuro(prices[size])
}

export function formatEuro(amount: number): string {
  return `€${amount}`
}
