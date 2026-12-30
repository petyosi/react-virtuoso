import { describe, expect, it, vi } from 'vitest'

import { gridSystem } from '../src/gridSystem'
import { init, publish, subscribe } from '../src/urx'

import type { GridIndexLocation } from '../src/interfaces'

// 4 items of 250x100 in a row, item 40 is in row 10
function scrollTopFor(location: GridIndexLocation, headerHeight: number) {
  const system = init(gridSystem)
  publish(system.totalCount, 100)
  publish(system.viewportDimensions, { height: 500, width: 1000 })
  publish(system.itemDimensions, { height: 100, width: 250 })
  publish(system.headerHeight, headerHeight)

  const scrollTo = vi.fn()
  subscribe(system.scrollTo, scrollTo)
  publish(system.scrollToIndex, location)
  expect(scrollTo).toHaveBeenCalledTimes(1)
  return scrollTo.mock.calls[0]![0].top
}

describe('grid scrollToIndex', () => {
  it.each([
    ['start', 1000],
    ['center', 800],
    ['end', 600],
  ] as const)('aligns the item to the %s without a header', (align, top) => {
    expect(scrollTopFor({ align, index: 40 }, 0)).toBe(top)
  })

  it.each([
    ['start', 1150],
    ['center', 950],
    ['end', 750],
  ] as const)('adds the header height when aligning the item to the %s', (align, top) => {
    expect(scrollTopFor({ align, index: 40 }, 150)).toBe(top)
  })
})
