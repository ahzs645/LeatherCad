import { expect, it } from 'vitest'
import { documentFileName } from './document-name'

it('calls the file what the drawing is called', () => {
  expect(documentFileName('Trifold wallet', 'json')).toBe('Trifold wallet.json')
  expect(documentFileName('Trifold wallet.json', 'lcad')).toBe('Trifold wallet.lcad')
  expect(documentFileName('財布 3/4: "A"', 'json')).toBe('財布 3-4- -A-.json')
})

it('has a name for a drawing without one', () => {
  for (const name of [null, undefined, '', '  ', '..']) expect(documentFileName(name, 'json')).toBe('leathercraft-doc.json')
})
