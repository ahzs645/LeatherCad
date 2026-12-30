import { afterEach, describe, expect, it, vi } from 'vitest'
import { getLinkedPointer, setLinkedPointer, subscribeLinkedPointer } from './linked-pointer'

describe('linked pointer', () => {
  afterEach(() => {
    setLinkedPointer('2d', null)
    setLinkedPointer('3d', null)
  })

  it('tells listeners once per move', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeLinkedPointer(listener)
    setLinkedPointer('2d', { x: 1, y: 2 })
    setLinkedPointer('2d', { x: 1, y: 2 })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(getLinkedPointer()).toEqual({ view: '2d', point: { x: 1, y: 2 } })
    unsubscribe()
    setLinkedPointer('2d', null)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('lets a view clear only its own point', () => {
    setLinkedPointer('3d', { x: 1, y: 2 })
    // The pointer leaves the canvas after it has already reached the model.
    setLinkedPointer('2d', null)
    expect(getLinkedPointer()?.view).toBe('3d')
    setLinkedPointer('3d', null)
    expect(getLinkedPointer()).toBeNull()
  })
})
