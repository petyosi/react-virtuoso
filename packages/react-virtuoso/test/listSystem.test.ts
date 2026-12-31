import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { walk } from '../src/AATree'
import { listSystem } from '../src/listSystem'
import { getValue, init, publish, subscribe } from '../src/urx'

import type { AANode } from '../src/AATree'

// The initial-location and restore paths wait four animation frames (`skipFrames(4)`, about 67ms in jsdom) before
// scrolling. With real timers, a loaded machine can stretch those frames past the test's wait, so these tests run on
// fake timers (which also fake `requestAnimationFrame`) and advance the clock explicitly.
function useFrameClock() {
  vi.useFakeTimers()
}

describe('list engine', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  describe('basics', () => {
    it('returns empty rows by default', () => {
      const { listState } = init(listSystem)
      expect(getValue(listState)).toMatchObject({ items: [] })
    })

    it('returns a probe row when location / dimensions are reported', () => {
      const { listState, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)
      publish(totalCount, 1000)
      publish(propsReady, true)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      expect(getValue(listState)).toMatchObject({
        items: [{ index: 0, offset: 0, size: 0 }],
      })
    })

    it('returns the full set if a default item height is set', () => {
      const { defaultItemHeight, listState, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 1000)
      publish(defaultItemHeight, 30)
      publish(propsReady, true)

      publish(viewportHeight, 200)
      // 7 items should be rendered
      expect(getValue(listState).items).toHaveLength(7)
    })

    it('returns the full set if a an initialItemCount is set', () => {
      const { initialItemCount, listState, propsReady } = init(listSystem)

      publish(initialItemCount, 10)
      publish(propsReady, true)
      expect(getValue(listState).items).toHaveLength(10)
    })

    it('clamps initialItemCount to data length when data has fewer items', () => {
      const { data, initialItemCount, listState, propsReady } = init(listSystem)

      publish(data, ['a', 'b', 'c'])
      publish(initialItemCount, 10)
      publish(propsReady, true)

      const items = getValue(listState).items
      expect(items).toHaveLength(3)
      expect(items.every((item) => item.data !== undefined)).toBe(true)
    })

    it('does not render phantom items when data shrinks while initialItemCount is stale', () => {
      const { data, initialItemCount, listState, propsReady } = init(listSystem)

      publish(data, ['a', 'b', 'c'])
      publish(initialItemCount, 3)
      publish(propsReady, true)
      expect(getValue(listState).items).toHaveLength(3)

      // same-render re-publish: data shrinks first, before the new initialItemCount lands in its cell
      publish(data, ['a', 'b'])
      let items = getValue(listState).items
      expect(items).toHaveLength(2)
      expect(items.every((item) => item.data !== undefined)).toBe(true)

      publish(initialItemCount, 2)
      items = getValue(listState).items
      expect(items).toHaveLength(2)
      expect(items.every((item) => item.data !== undefined)).toBe(true)
    })

    it('recomputes the list state when initialItemCount changes after data changes', () => {
      const { data, initialItemCount, listState, propsReady } = init(listSystem)

      publish(data, ['a', 'b', 'c'])
      publish(initialItemCount, 3)
      publish(propsReady, true)
      expect(getValue(listState).items).toHaveLength(3)

      publish(data, ['a', 'b', 'c', 'd', 'e'])
      expect(getValue(listState).items).toHaveLength(3)

      publish(initialItemCount, 5)
      const items = getValue(listState).items
      expect(items).toHaveLength(5)
      expect(items.every((item) => item.data !== undefined)).toBe(true)
    })

    it('clamps initialItemCount to the data remaining after initialTopMostItemIndex', () => {
      const { data, initialItemCount, initialTopMostItemIndex, listState, propsReady } = init(listSystem)

      publish(data, ['a', 'b', 'c'])
      publish(initialTopMostItemIndex, 1)
      publish(initialItemCount, 3)
      publish(propsReady, true)

      const items = getValue(listState).items
      expect(items).toHaveLength(2)
      expect(items.map((item) => item.data)).toEqual(['b', 'c'])
    })

    it('renders no items on mount when data is explicitly empty', () => {
      const { data, initialItemCount, listState, propsReady } = init(listSystem)

      publish(data, [])
      publish(initialItemCount, 3)
      publish(propsReady, true)

      expect(getValue(listState).items).toHaveLength(0)
    })

    it('renders initialItemCount items on mount when data is omitted', () => {
      const { initialItemCount, listState, propsReady } = init(listSystem)

      publish(initialItemCount, 3)
      publish(propsReady, true)

      const items = getValue(listState).items
      expect(items).toHaveLength(3)
      expect(items.every((item) => item.data === undefined)).toBe(true)
    })

    it('returns the full set if a fixed item height is set', () => {
      const { fixedItemHeight, listState, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 1000)
      publish(fixedItemHeight, 30)
      publish(propsReady, true)

      publish(viewportHeight, 200)
      expect(getValue(listState).items).toHaveLength(7)
    })

    it('updates the rows when new sizes are reported', () => {
      const { listState, propsReady, scrollTop, sizeRanges, totalCount, viewportHeight } = init(listSystem)

      const sub = vi.fn()
      subscribe(listState, sub)

      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)

      // probe item is sent
      expect(getValue(listState)).toMatchObject({
        items: [{ index: 0, offset: 0, size: 0 }],
      })
      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])

      // 7 items should be rendered
      expect(getValue(listState).items).toHaveLength(7)

      expect(getValue(listState)).toMatchObject({
        offsetBottom: 29790,
        offsetTop: 0,
      })

      // check if we don't render too much due to streams diamond shapes
      expect(sub).toHaveBeenCalledTimes(3)
    })
  })

  describe('initial index', () => {
    it('starts from a specified location', async () => {
      useFrameClock()
      const INITIAL_INDEX = 300
      const SIZE = 30
      const {
        initialTopMostItemIndex,
        listState,
        propsReady,
        scrollerWindow,
        scrollTo,
        scrollTop,
        sizeRanges,
        totalCount,
        viewportHeight,
      } = init(listSystem)

      publish(initialTopMostItemIndex, INITIAL_INDEX)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)
      // The scroller's mount effect publishes its window; null keeps the global requestAnimationFrame.
      publish(scrollerWindow, null)
      expect(getValue(listState)).toMatchObject({
        items: [{ index: INITIAL_INDEX, offset: 0, size: 0 }],
      })

      const sub = vi.fn()
      subscribe(scrollTo, sub)

      publish(sizeRanges, [{ endIndex: INITIAL_INDEX, size: SIZE, startIndex: INITIAL_INDEX }])

      expect(getValue(listState).items).toHaveLength(0)

      await vi.advanceTimersByTimeAsync(100)
      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INITIAL_INDEX * SIZE,
      })

      // the UI responds by publishing back through the scrollTop stream
      publish(scrollTop, INITIAL_INDEX * SIZE)
      expect(getValue(listState).items).toHaveLength(7)
    })

    it('starts from a specified location with fixed item size', async () => {
      useFrameClock()
      const INITIAL_INDEX = 300
      const SIZE = 30
      const {
        fixedItemHeight,
        initialTopMostItemIndex,
        listState,
        propsReady,
        scrollerWindow,
        scrollTo,
        scrollTop,
        totalCount,
        viewportHeight,
      } = init(listSystem)

      publish(initialTopMostItemIndex, INITIAL_INDEX)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)
      publish(scrollerWindow, null)
      publish(fixedItemHeight, SIZE)
      expect(getValue(listState)).toMatchObject({
        items: [],
      })

      const sub = vi.fn()
      subscribe(scrollTo, sub)

      expect(getValue(listState).items).toHaveLength(0)

      await vi.advanceTimersByTimeAsync(100)
      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INITIAL_INDEX * SIZE,
      })

      // the UI responds by publishing back through the scrollTop stream
      publish(scrollTop, INITIAL_INDEX * SIZE)
      expect(getValue(listState).items).toHaveLength(7)
    })

    it('applies initial location options when the initial index is zero', async () => {
      useFrameClock()
      const SIZE = 30
      const OFFSET = 40
      const {
        fixedItemHeight,
        initialTopMostItemIndex,
        listState,
        propsReady,
        scrollerWindow,
        scrollTo,
        scrollTop,
        totalCount,
        viewportHeight,
      } = init(listSystem)

      publish(initialTopMostItemIndex, { index: 0, offset: OFFSET })
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)
      publish(scrollerWindow, null)
      publish(fixedItemHeight, SIZE)
      expect(getValue(listState)).toMatchObject({
        items: [],
      })

      const sub = vi.fn()
      subscribe(scrollTo, sub)

      await vi.advanceTimersByTimeAsync(100)
      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: OFFSET,
      })
    })
  })

  describe('scroll seek with an initial location', () => {
    const INITIAL_INDEX = 300
    const SIZE = 30

    function setup(behavior: 'auto' | 'smooth' = 'auto') {
      const system = init(listSystem)
      const {
        initialTopMostItemIndex,
        isSeeking,
        propsReady,
        scrollerWindow,
        scrollSeekConfiguration,
        scrollTop,
        sizeRanges,
        totalCount,
        viewportHeight,
      } = system

      const enter = vi.fn((velocity: number) => Math.abs(velocity) > 200)
      publish(scrollSeekConfiguration, {
        enter,
        exit: (velocity: number) => Math.abs(velocity) < 30,
      })
      publish(initialTopMostItemIndex, behavior === 'smooth' ? { behavior, index: INITIAL_INDEX } : INITIAL_INDEX)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)
      publish(scrollerWindow, null)
      publish(sizeRanges, [{ endIndex: INITIAL_INDEX, size: SIZE, startIndex: INITIAL_INDEX }])

      const sub = vi.fn()
      subscribe(isSeeking, sub)

      let position = INITIAL_INDEX * SIZE
      function scroll(step: number) {
        for (let frame = 0; frame < 10; frame++) {
          position += step
          publish(scrollTop, position)
          vi.advanceTimersByTime(16)
        }
      }

      return { ...system, enter, scroll, sub }
    }

    it('does not enter while the list scrolls to the initial location', async () => {
      useFrameClock()
      const { scrollTo, scrollTop, sub } = setup()
      // the browser reports the new position with the next frame
      subscribe(scrollTo, ({ top }) => {
        requestAnimationFrame(() => {
          publish(scrollTop, top!)
        })
      })

      await vi.advanceTimersByTimeAsync(1000)
      expect(sub).not.toHaveBeenCalledWith(true)
    })

    it('ignores the last velocity sample of a smooth initial scroll', () => {
      useFrameClock()
      const { enter, scrollTop, smoothScrollTargetReached } = setup('smooth')
      vi.advanceTimersByTime(80)
      publish(scrollTop, 8500)
      vi.advanceTimersByTime(50)
      publish(scrollTop, 8800)
      vi.advanceTimersByTime(50)
      publish(scrollTop, 9000)
      publish(smoothScrollTargetReached, true)
      vi.advanceTimersByTime(200)

      expect(enter).not.toHaveBeenCalled()
    })

    it('waits for a smooth initial scroll to stop after the scroller timeout', () => {
      useFrameClock()
      const { enter, scroll, scrollTo, scrollTop, smoothScrollTargetReached, sub } = setup('smooth')
      subscribe(scrollTo, () => {
        // useScrollTop reports success after one second even if the browser is still scrolling.
        setTimeout(() => publish(smoothScrollTargetReached, true), 1000)
      })
      vi.advanceTimersByTime(80)
      for (let frame = 1; frame <= 45; frame++) {
        vi.advanceTimersByTime(25)
        publish(scrollTop, frame * 200)
      }
      vi.advanceTimersByTime(200)
      expect(enter).not.toHaveBeenCalled()

      scroll(5)
      expect(sub).not.toHaveBeenCalledWith(true)
      scroll(100)
      expect(sub).toHaveBeenCalledWith(true)
    })

    it('measures the next scroll from the initial location', async () => {
      useFrameClock()
      const { scroll, scrollTop, sub } = setup()
      await vi.advanceTimersByTimeAsync(100)
      publish(scrollTop, INITIAL_INDEX * SIZE)
      await vi.advanceTimersByTimeAsync(1000)

      scroll(5)
      await vi.advanceTimersByTimeAsync(1000)
      expect(sub).not.toHaveBeenCalledWith(true)

      scroll(100)
      expect(sub).toHaveBeenCalledWith(true)
    })
  })

  describe('scroll to index', () => {
    let sub: any
    let sti: any
    let sr: any

    const INDEX = 300
    const SIZE = 30
    const VIEWPORT = 200
    const TOTAL_COUNT = 1000
    beforeEach(() => {
      const { propsReady, scrollTo, scrollToIndex, scrollTop, sizeRanges, totalCount, viewportHeight } = init(listSystem)

      sti = scrollToIndex
      sr = sizeRanges
      publish(scrollTop, 0)
      publish(viewportHeight, VIEWPORT)
      publish(totalCount, TOTAL_COUNT)

      sub = vi.fn()
      subscribe(scrollTo, sub)

      publish(sizeRanges, [{ endIndex: 0, size: SIZE, startIndex: 0 }])
      publish(scrollToIndex, INDEX)
      publish(propsReady, true)

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INDEX * SIZE,
      })
    })

    it('navigates to index', () => {
      publish(sti, INDEX)

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INDEX * SIZE,
      })
    })

    it('navigates to index with center', () => {
      publish(sti, { align: 'center', index: INDEX })

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INDEX * SIZE - VIEWPORT / 2 + SIZE / 2,
      })
    })

    it('navigates to index with end', () => {
      publish(sti, { align: 'end', index: INDEX })

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INDEX * SIZE - VIEWPORT + SIZE,
      })
    })

    it('navigates to last index', () => {
      publish(sti, { align: 'end', index: 'LAST' })

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: TOTAL_COUNT * SIZE - VIEWPORT,
      })
    })

    it('readjusts once when new sizes are reported', () => {
      const DEVIATION = 20
      publish(sti, { align: 'end', index: INDEX })

      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INDEX * SIZE - VIEWPORT + SIZE,
      })

      publish(sr, [{ endIndex: INDEX - 1, size: SIZE + DEVIATION, startIndex: INDEX - 1 }])

      return new Promise((resolve) => {
        setTimeout(() => {
          expect(sub).toHaveBeenCalledWith({
            behavior: 'auto',
            top: INDEX * SIZE - VIEWPORT + SIZE + DEVIATION,
          })
          resolve(true)
        }, 20)
      })
    })
  })

  describe('scrolling up after a jump', () => {
    it('readjusts measurements to avoid jump', async () => {
      useFrameClock()
      const INITIAL_INDEX = 300
      const SIZE = 30
      const {
        initialTopMostItemIndex,
        listState,
        propsReady,
        scrollerWindow,
        scrollBy,
        scrollContainerState,
        scrollTo,
        sizeRanges,
        totalCount,
        viewportHeight,
      } = init(listSystem)

      publish(initialTopMostItemIndex, INITIAL_INDEX)
      publish(scrollContainerState, { scrollHeight: 1000 * 30, scrollTop: 0, viewportHeight: 200 })
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)
      publish(scrollerWindow, null)
      expect(getValue(listState)).toMatchObject({
        items: [{ index: INITIAL_INDEX, offset: 0, size: 0 }],
      })

      const sub = vi.fn()
      subscribe(scrollTo, sub)

      const scrollBySub = vi.fn()
      subscribe(scrollBy, scrollBySub)

      publish(sizeRanges, [{ endIndex: INITIAL_INDEX, size: SIZE, startIndex: INITIAL_INDEX }])

      expect(getValue(listState).items).toHaveLength(0)

      await vi.advanceTimersByTimeAsync(100)
      expect(sub).toHaveBeenCalledWith({
        behavior: 'auto',
        top: INITIAL_INDEX * SIZE,
      })

      await vi.advanceTimersByTimeAsync(1000)
      publish(scrollContainerState, {
        scrollHeight: 1000 * 30,
        scrollTop: INITIAL_INDEX * SIZE,
        viewportHeight: 200,
      })

      publish(scrollContainerState, {
        scrollHeight: 1000 * 30,
        scrollTop: INITIAL_INDEX * SIZE - 2,
        viewportHeight: 200,
      })

      publish(sizeRanges, [
        {
          endIndex: INITIAL_INDEX - 1,
          size: SIZE + 40,
          startIndex: INITIAL_INDEX - 1,
        },
      ])

      expect(scrollBySub).toHaveBeenCalledWith({ behavior: 'auto', top: 40 })
    })
  })

  describe('top items', () => {
    it('puts the top list items in topItems', () => {
      const { listState, propsReady, scrollTop, sizeRanges, topItemsIndexes, totalCount, viewportHeight } = init(listSystem)
      publish(topItemsIndexes, [0, 1, 2])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [{ index: 0, offset: 0, size: 0 }],
        topItems: [],
      })

      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])

      // 4 items should be rendered
      expect(getValue(listState).items).toHaveLength(4)
      expect(getValue(listState)).toMatchObject({
        topItems: [
          { index: 0, offset: 0, size: 30 },
          { index: 1, offset: 30, size: 30 },
          { index: 2, offset: 60, size: 30 },
        ],
        topListHeight: 90,
      })

      expect(getValue(listState)).toMatchObject({
        offsetBottom: 29790,
        offsetTop: 90,
      })
    })
  })

  describe('grouped mode', () => {
    it('creates total count from groupCounts', () => {
      const { groupCounts, totalCount } = init(listSystem)
      const sub = vi.fn()
      subscribe(totalCount, sub)
      publish(groupCounts, [10, 10, 10])
      expect(sub).toHaveBeenCalledWith(33)
    })

    it('probes with a group item / item tuple', () => {
      const { groupCounts, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(groupCounts, [10, 10, 10])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 0, offset: 0, size: 0, type: 'group' },
          { groupIndex: 0, index: 0, offset: 0, size: 0 },
        ],
      })
    })

    it('probes with a correct group item / item tuple for initialTopMostItemIndex ', () => {
      const { groupCounts, initialTopMostItemIndex, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(initialTopMostItemIndex, 22)
      publish(groupCounts, [10, 10, 10])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 2, offset: 0, size: 0, type: 'group' },
          { groupIndex: 2, index: 22, offset: 0, size: 0 },
        ],
      })
    })

    it('probes only the group header when the only group is empty', () => {
      const { groupCounts, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(groupCounts, [0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [{ index: 0, offset: 0, size: 0, type: 'group' }],
      })
    })

    it('probes only group headers when all groups are empty', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [0, 0, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [{ index: 0, offset: 0, size: 0, type: 'group' }],
      })

      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])
      publish(sizeRanges, [
        { startIndex: 1, endIndex: 1, size: 50 },
        { startIndex: 2, endIndex: 2, size: 70 },
      ])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { index: 1, offset: 30, size: 50, type: 'group' },
          { index: 2, offset: 80, size: 70, type: 'group' },
        ],
      })
    })

    it('probes a group header and an item again when empty groups receive items', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      publish(groupCounts, [5])

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 0, offset: 0, size: 0, type: 'group' },
          { groupIndex: 0, index: 0, offset: 0, size: 0 },
        ],
      })

      publish(sizeRanges, [
        { startIndex: 0, endIndex: 0, size: 30 },
        { startIndex: 1, endIndex: 1, size: 100 },
      ])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { groupIndex: 0, index: 0, offset: 30, size: 100 },
          { groupIndex: 0, index: 1, offset: 130, size: 100 },
        ],
      })
    })

    it('probes again when empty groups receive items without growing the total count', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [0, 0, 0, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      publish(groupCounts, [3])

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 0, offset: 0, size: 0, type: 'group' },
          { groupIndex: 0, index: 0, offset: 0, size: 0 },
        ],
      })

      publish(sizeRanges, [
        { startIndex: 0, endIndex: 0, size: 30 },
        { startIndex: 1, endIndex: 1, size: 100 },
      ])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { groupIndex: 0, index: 0, offset: 30, size: 100 },
          { groupIndex: 0, index: 1, offset: 130, size: 100 },
        ],
      })
    })

    it('probes the new groups when fewer empty groups receive items behind a leading empty group', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [0, 0, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      publish(groupCounts, [0, 1])

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 1, offset: 0, size: 0, type: 'group' },
          { groupIndex: 1, index: 0, offset: 0, size: 0 },
        ],
      })

      publish(sizeRanges, [
        { startIndex: 1, endIndex: 1, size: 30 },
        { startIndex: 2, endIndex: 2, size: 100 },
      ])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { index: 1, offset: 30, size: 30, type: 'group' },
          { groupIndex: 1, index: 0, offset: 60, size: 100 },
        ],
      })
    })

    it.each([
      [[0], [5]],
      [[0, 0, 0, 0, 0, 0, 0, 0], [4]],
      [
        [0, 0, 0, 0, 0, 0],
        [0, 3],
      ],
      [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 20],
      ],
    ])('does not report endReached before the items are measured when %j receives items as %j', (from, to) => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, from)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      const sub = vi.fn()
      subscribe(endReached, sub)
      publish(groupCounts, to)

      expect(sub).not.toHaveBeenCalled()
    })

    it('keeps the measured item size when items return after every group was empty', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [3])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [
        { startIndex: 0, endIndex: 0, size: 30 },
        { startIndex: 1, endIndex: 1, size: 100 },
      ])

      publish(groupCounts, [0])
      publish(groupCounts, [3])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { groupIndex: 0, index: 0, offset: 30, size: 100 },
          { groupIndex: 0, index: 1, offset: 130, size: 100 },
        ],
      })
    })

    it('keeps the header size when more empty groups arrive', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [0, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      publish(groupCounts, [0, 0, 0])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        items: [
          { index: 1, offset: 30, size: 30, type: 'group' },
          { index: 2, offset: 60, size: 30, type: 'group' },
        ],
      })
    })

    it('probes again after empty groups receive items when initialItemCount is set', () => {
      const { groupCounts, initialItemCount, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(initialItemCount, 1)
      publish(groupCounts, [0])
      publish(propsReady, true)
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(sizeRanges, [{ startIndex: 0, endIndex: 0, size: 30 }])

      publish(groupCounts, [5])

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 0, offset: 0, size: 0, type: 'group' },
          { groupIndex: 0, index: 0, offset: 0, size: 0 },
        ],
      })
    })

    it('keeps fixed item sizes when empty groups receive items', () => {
      const { fixedItemHeight, groupCounts, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(fixedItemHeight, 100)
      publish(groupCounts, [0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      publish(groupCounts, [5])

      expect(getValue(listState)).toMatchObject({
        items: [{ groupIndex: 0, index: 0, offset: 100, size: 100 }],
      })
    })

    it('probes the first non-empty group after leading empty groups', () => {
      const { groupCounts, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(groupCounts, [0, 3])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 1, offset: 0, size: 0, type: 'group' },
          { groupIndex: 1, index: 0, offset: 0, size: 0 },
        ],
      })
    })

    it('probes the last item when the initial topmost item is LAST', () => {
      const { groupCounts, initialTopMostItemIndex, listState, propsReady, scrollTop, viewportHeight } = init(listSystem)
      publish(groupCounts, [3, 3])
      publish(initialTopMostItemIndex, { index: 'LAST' })
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      expect(getValue(listState)).toMatchObject({
        items: [
          { index: 1, offset: 0, size: 0, type: 'group' },
          { groupIndex: 1, index: 5, offset: 0, size: 0 },
        ],
      })
    })

    it('renders groups and items', () => {
      const { groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(groupCounts, [3, 3, 3, 10])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 5, size: 20, startIndex: 1 },
      ])

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        topListHeight: 30,
      })

      expect(getValue(listState)).toMatchObject({
        items: [
          { groupIndex: 0, index: 0, offset: 30, size: 20 },
          { groupIndex: 0, index: 1, offset: 50, size: 20 },
          { groupIndex: 0, index: 2, offset: 70, size: 20 },
          { index: 1, offset: 90, size: 30, type: 'group' },
          { groupIndex: 1, index: 3, offset: 120, size: 20 },
          { groupIndex: 1, index: 4, offset: 140, size: 20 },
          { groupIndex: 1, index: 5, offset: 160, size: 20 },
          { index: 2, offset: 180, size: 30, type: 'group' },
        ],
      })
    })

    it('takes header height into account', () => {
      const { groupCounts, headerHeight, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(
        groupCounts,
        Array.from({ length: 20 }, () => 3)
      )
      publish(scrollTop, 0)
      publish(viewportHeight, 300)
      publish(propsReady, true)

      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 3, size: 20, startIndex: 1 },
      ])

      publish(headerHeight, 80)

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
        topListHeight: 30,
      })

      publish(scrollTop, 90)

      expect(getValue(listState)).toMatchObject({
        topItems: [{ index: 0, offset: 0, size: 30, type: 'group' }],
      })

      /*
        expect(getValue(listState)).toMatchObject({
          items: [
            { index: 0, groupIndex: 0, size: 20, offset: 30 },
            { index: 1, groupIndex: 0, size: 20, offset: 50 },
            { index: 2, groupIndex: 0, size: 20, offset: 70 },
            { type: 'group', index: 1, size: 30, offset: 90 },
            { index: 3, groupIndex: 1, size: 20, offset: 120 },
            { index: 4, groupIndex: 1, size: 20, offset: 140 },
            { index: 5, groupIndex: 1, size: 20, offset: 160 },
            { type: 'group', index: 2, size: 30, offset: 180 },
          ],
        })
           */
    })
  })

  describe('headerHeight', () => {
    it('offsets the list at the top mode', () => {
      const { headerHeight, listState, propsReady, scrollTop, sizeRanges, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(headerHeight, 50)
      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])
      publish(propsReady, true)

      // 7 items should be rendered
      expect(getValue(listState).items).toHaveLength(5)
    })
  })

  describe('scroll to index with gap', () => {
    const SIZE = 30
    const GAP = 10
    const HEADER = 50

    function setup(headerHeightValue: number, scrollTopValue = 0) {
      const system = init(listSystem)
      const { gap, headerHeight, propsReady, scrollTo, scrollTop, sizeRanges, totalCount, viewportHeight } = system

      publish(scrollTop, scrollTopValue)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(gap, GAP)
      publish(headerHeight, headerHeightValue)
      publish(sizeRanges, [{ endIndex: 0, size: SIZE, startIndex: 0 }])
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(scrollTo, sub)
      return { ...system, sub }
    }

    it('scrolls the first item to the top, just past the header', () => {
      const { scrollToIndex, sub } = setup(HEADER)
      publish(scrollToIndex, 0)
      expect(sub).toHaveBeenCalledWith({ behavior: 'auto', top: HEADER })
    })

    it('scrolls the second item past the first item and one gap', () => {
      const { scrollToIndex, sub } = setup(HEADER)
      publish(scrollToIndex, 1)
      expect(sub).toHaveBeenCalledWith({ behavior: 'auto', top: HEADER + SIZE + GAP })
    })

    it('applies the offset to the first item without a header', () => {
      const { scrollToIndex, sub } = setup(0)
      publish(scrollToIndex, { index: 0, offset: 20 })
      expect(sub).toHaveBeenCalledWith({ behavior: 'auto', top: 20 })
    })

    it('keeps index-zero scrolling unchanged when the gap is zero', () => {
      const { gap, scrollToIndex, sub } = setup(HEADER)
      publish(gap, 0)
      publish(scrollToIndex, 0)
      expect(sub).toHaveBeenCalledWith({ behavior: 'auto', top: HEADER })
    })

    it('keeps the real gap after a group header for item and group locations', () => {
      const { gap, groupCounts, headerHeight, propsReady, scrollTo, scrollToIndex, sizeRanges, viewportHeight } = init(listSystem)
      publish(viewportHeight, 200)
      publish(groupCounts, [10, 10])
      publish(gap, GAP)
      publish(headerHeight, HEADER)
      publish(sizeRanges, [
        { endIndex: 0, size: 20, startIndex: 0 },
        { endIndex: 1, size: SIZE, startIndex: 1 },
      ])
      publish(propsReady, true)
      const sub = vi.fn()
      subscribe(scrollTo, sub)
      publish(scrollToIndex, 0)
      expect(sub).toHaveBeenLastCalledWith({ behavior: 'auto', top: HEADER + 20 + GAP })
      publish(scrollToIndex, { groupIndex: 0 })
      expect(sub).toHaveBeenLastCalledWith({ behavior: 'auto', top: HEADER + 20 + GAP })
    })

    it('preserves the snapshot through repeated restores without a header', async () => {
      useFrameClock()
      async function restore(savedScrollTop: number) {
        const { didMount, gap, propsReady, scrollerWindow, restoreStateFrom, scrollTo, scrollTop, totalCount, viewportHeight } =
          init(listSystem)
        publish(restoreStateFrom, { ranges: [{ endIndex: Infinity, size: SIZE, startIndex: 0 }], scrollTop: savedScrollTop })
        publish(scrollTop, 0)
        publish(viewportHeight, 200)
        publish(totalCount, 1000)
        publish(gap, GAP)
        publish(propsReady, true)
        publish(scrollerWindow, null)
        const sub = vi.fn()
        subscribe(scrollTo, sub)
        publish(didMount, true)
        await vi.advanceTimersByTimeAsync(100)
        expect(sub).toHaveBeenCalled()
        return (sub.mock.lastCall as [{ top: number }])[0].top
      }
      const positions = [await restore(1000)]
      positions.push(await restore(positions.at(-1)!))
      positions.push(await restore(positions.at(-1)!))
      positions.push(await restore(positions.at(-1)!))
      positions.push(await restore(positions.at(-1)!))
      expect(positions).toEqual([1000, 1000, 1000, 1000, 1000])
    })

    it('scrollIntoView does not move a first item that is already at the top', () => {
      const { scrollIntoView, sub } = setup(HEADER, HEADER)
      publish(scrollIntoView, { index: 0 })
      expect(sub).not.toHaveBeenCalled()
    })
  })

  describe('gap below top items', () => {
    const SIZE = 50
    const GAP = 10

    function setup(scrollTopValue: number) {
      const { didMount, gap, groupCounts, listState, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)
      publish(viewportHeight, 200)
      publish(groupCounts, [10, 10])
      publish(gap, GAP)
      // the probe measures a group header and an item
      publish(sizeRanges, [
        { endIndex: 0, size: SIZE, startIndex: 0 },
        { endIndex: 1, size: SIZE, startIndex: 1 },
      ])
      // the group header and its items have the same size, so measuring them merges the first group into one range
      publish(sizeRanges, [{ endIndex: 5, size: SIZE, startIndex: 0 }])
      publish(propsReady, true)
      publish(didMount, true)
      publish(scrollTop, scrollTopValue)
      return getValue(listState)
    }

    it('keeps the gap between the sticky group header and the first item', () => {
      for (const scrollTopValue of [0, 10, 40, 55]) {
        const { items, topItems } = setup(scrollTopValue)
        expect(topItems.map((item) => item.originalIndex)).toEqual([0])
        expect(items.map((item) => [item.originalIndex, item.offset]).slice(0, 3)).toEqual([
          [1, SIZE + GAP],
          [2, 2 * (SIZE + GAP)],
          [3, 3 * (SIZE + GAP)],
        ])
      }
    })

    it('keeps the gap between the top items and the first item', () => {
      for (const scrollTopValue of [0, 10, 40, 55]) {
        const { didMount, gap, listState, propsReady, scrollTop, sizeRanges, topItemCount, totalCount, viewportHeight } = init(listSystem)
        publish(viewportHeight, 200)
        publish(totalCount, 100)
        publish(topItemCount, 2)
        publish(gap, GAP)
        publish(sizeRanges, [{ endIndex: 5, size: SIZE, startIndex: 0 }])
        publish(propsReady, true)
        publish(didMount, true)
        publish(scrollTop, scrollTopValue)
        const { items, topItems } = getValue(listState)
        expect(topItems.map((item) => item.originalIndex)).toEqual([0, 1])
        expect(items.map((item) => [item.originalIndex, item.offset]).slice(0, 2)).toEqual([
          [2, 2 * (SIZE + GAP)],
          [3, 3 * (SIZE + GAP)],
        ])
      }
    })
  })

  describe('total height changed', () => {
    it('includes the header and the total list height', () => {
      const {
        footerHeight,
        headerHeight,
        listState,
        propsReady,
        scrollTop,
        sizeRanges,
        totalCount,
        totalListHeightChanged,
        viewportHeight,
      } = init(listSystem)

      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(totalCount, 1000)
      publish(headerHeight, 50)
      publish(footerHeight, 40)
      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])
      const sub = vi.fn()
      subscribe(totalListHeightChanged, sub)
      publish(propsReady, true)

      expect(sub).toHaveBeenCalledWith(50 + 40 + 1000 * 30)
      // 7 items should be rendered
      expect(getValue(listState).items).toHaveLength(5)
    })
  })

  describe('align to bottom', () => {
    it('pads the top with the difference of the viewport and the list size', () => {
      const { alignToBottom, paddingTopAddition, propsReady, scrollTop, sizeRanges, totalCount, viewportHeight } = init(listSystem)

      publish(alignToBottom, true)
      publish(scrollTop, 0)
      publish(viewportHeight, 1200)
      publish(totalCount, 5)
      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])
      const sub = vi.fn()
      subscribe(paddingTopAddition, sub)
      publish(propsReady, true)

      // throttling is necessary due to react 18
      return new Promise((resolve) => {
        setTimeout(() => {
          expect(sub).toHaveBeenCalledWith(1200 - 5 * 30)
          publish(viewportHeight, 1100)
          setTimeout(() => {
            expect(sub).toHaveBeenCalledWith(1100 - 5 * 30)
            resolve(void 0)
          })
        })
      })
    })
  })

  describe('shifting items', () => {
    it.skip('preserves the last item size and removes the ones at the top', () => {
      const { firstItemIndex, sizeRanges, sizes, totalCount } = init(listSystem)
      publish(totalCount, 100)
      publish(firstItemIndex, 4000)
      publish(sizeRanges, [{ endIndex: 0, size: 30, startIndex: 0 }])

      publish(sizeRanges, [{ endIndex: 99, size: 20, startIndex: 99 }])

      publish(totalCount, 95)
      publish(firstItemIndex, 4005)

      expect(toKV(getValue(sizes).sizeTree)).toEqual([
        [0, 30],
        [94, 20],
      ])
    })
  })

  describe('unshifting group items', () => {
    it('updates the size tree when unshifting with new group counts and decreasing firstItemIndex', () => {
      const { firstItemIndex, groupCounts, sizeRanges, sizes } = init(listSystem)
      publish(groupCounts, [3, 3])
      publish(firstItemIndex, 4000)
      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 1, size: 20, startIndex: 1 },
      ])

      publish(sizeRanges, [{ endIndex: 2, size: 25, startIndex: 2 }])

      publish(groupCounts, [3, 5, 3])
      publish(firstItemIndex, 4000 - 5)

      expect(toKV(getValue(sizes).sizeTree)).toEqual([
        [0, 30],
        [1, 20],
        [4, 30],
        [5, 20],
        [8, 25],
        [9, 20],
        [10, 30],
        [11, 20],
      ])
    })

    it.skip('shifts the first group size correctly when shifting (increasing firstItemIndex)', () => {
      const { firstItemIndex, groupCounts, sizeRanges, sizes } = init(listSystem)
      publish(groupCounts, [3, 3, 3, 3])
      publish(firstItemIndex, 4000)
      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 1, size: 20, startIndex: 1 },
      ])

      publish(sizeRanges, [{ endIndex: 7, size: 25, startIndex: 7 }])

      let theSizeTree = toKV(getValue(sizes).sizeTree)

      publish(groupCounts, [1, 3, 3])
      publish(firstItemIndex, 4000 + 5)

      theSizeTree = toKV(getValue(sizes).sizeTree)

      expect(theSizeTree).toEqual([
        [0, 30],
        [1, 25],
        [2, 30],
        [3, 20],
        [6, 30],
        [7, 20],
      ])
    })

    it.skip('re-creates the size record that the group deletes', () => {
      const { firstItemIndex, groupCounts, sizeRanges, sizes } = init(listSystem)
      publish(groupCounts, [3, 3, 3, 3])
      publish(firstItemIndex, 4000)
      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 1, size: 20, startIndex: 1 },
      ])

      let theSizeTree = toKV(getValue(sizes).sizeTree)

      publish(groupCounts, [1, 3, 3])
      publish(firstItemIndex, 4000 + 5)

      theSizeTree = toKV(getValue(sizes).sizeTree)

      expect(theSizeTree).toEqual([
        [0, 30],
        [1, 20],
        [2, 30],
        [3, 20],
        [6, 30],
        [7, 20],
      ])
    })
  })

  describe('endReached', () => {
    it('reports the last item index for a flat list', () => {
      const { defaultItemHeight, endReached, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 10)
      publish(defaultItemHeight, 50)
      publish(propsReady, true)
      publish(viewportHeight, 200)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(scrollTop, 350)

      expect(sub).toHaveBeenCalledWith(9)
    })

    it('reports the last item index for a grouped list, excluding group headers', () => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)

      publish(groupCounts, [2, 1])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 4, size: 20, startIndex: 1 },
      ])

      // the last rendered row is the data item at index 2 (internal index 4),
      // group headers must not be counted in the reported index
      expect(sub).toHaveBeenCalledWith(2)
    })

    it('reports the last item index when the last group is empty', () => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)

      publish(groupCounts, [2, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 3, size: 20, startIndex: 1 },
      ])

      // the last rendered row is the empty group's header (internal index 3),
      // the last real item is at index 1
      expect(sub).toHaveBeenCalledWith(1)
    })

    it('does not fire when every group is empty', () => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)

      publish(groupCounts, [0, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(sizeRanges, [{ endIndex: 1, size: 30, startIndex: 0 }])

      expect(sub).not.toHaveBeenCalled()
    })

    it('fires again when an item returns after every group was empty', () => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)

      publish(groupCounts, [1, 0])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(sizeRanges, [{ endIndex: 2, size: 30, startIndex: 0 }])
      publish(groupCounts, [0, 0])
      publish(groupCounts, [1, 0])

      expect(sub.mock.calls).toEqual([[0], [0]])
    })

    it('reports the last item index after the group counts change', () => {
      const { endReached, groupCounts, propsReady, scrollTop, sizeRanges, viewportHeight } = init(listSystem)

      publish(groupCounts, [2, 1])
      publish(scrollTop, 0)
      publish(viewportHeight, 200)
      publish(propsReady, true)

      const sub = vi.fn()
      subscribe(endReached, sub)

      publish(sizeRanges, [
        { endIndex: 0, size: 30, startIndex: 0 },
        { endIndex: 4, size: 20, startIndex: 1 },
      ])

      publish(groupCounts, [2, 1, 2])

      expect(sub).toHaveBeenLastCalledWith(4)
    })

    // https://github.com/petyosi/react-virtuoso/issues/1059
    describe('when the items do not fill the viewport', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })
      afterEach(() => {
        vi.useRealTimers()
      })

      const ITEM_SIZE = 50
      const items = (length: number) => Array.from({ length }, (_, index) => ({ id: index }))

      // the component publishes only the sizes that differ from the known ones, and then reports the measurement
      function measure(
        system: ReturnType<typeof setup>['system'],
        sizeRanges: { endIndex: number; size: number; startIndex: number }[] = []
      ) {
        if (sizeRanges.length > 0) {
          publish(system.sizeRanges, sizeRanges)
        }
        publish(system.itemsMeasured, true)
      }

      function setProps(system: ReturnType<typeof setup>['system'], set: () => void) {
        publish(system.propsReady, false)
        set()
        publish(system.propsReady, true)
      }

      function setup() {
        const system = init(listSystem)
        const calls: number[] = []
        subscribe(system.endReached, (index) => calls.push(index))
        publish(system.scrollTop, 0)
        publish(system.viewportHeight, 400)
        return { calls, system }
      }

      function setupWithData() {
        const result = setup()
        setProps(result.system, () => {
          publish(result.system.data, items(3))
        })
        measure(result.system, [{ endIndex: 0, size: ITEM_SIZE, startIndex: 0 }])
        expect(result.calls).toEqual([2])
        return result
      }

      it('fires for each page of data until the viewport is full', () => {
        const { calls, system } = setupWithData()
        for (const length of [6, 9]) {
          setProps(system, () => {
            publish(system.data, items(length))
          })
          measure(system)
        }
        expect(calls).toEqual([2, 5])
      })

      it('fires for each page when only totalCount is set', () => {
        const { calls, system } = setup()
        setProps(system, () => {
          publish(system.totalCount, 3)
        })
        measure(system, [{ endIndex: 0, size: ITEM_SIZE, startIndex: 0 }])
        setProps(system, () => {
          publish(system.totalCount, 6)
        })
        measure(system)
        expect(calls).toEqual([2, 5])
      })

      it('fires for each page when the items have a fixed size and are not measured', () => {
        const { calls, system } = setup()
        for (const length of [3, 6, 9]) {
          setProps(system, () => {
            publish(system.fixedItemHeight, ITEM_SIZE)
            publish(system.data, items(length))
          })
          vi.advanceTimersByTime(0)
        }
        expect(calls).toEqual([2, 5])
      })

      it('waits for the measurement, and does not fire when the new items fill the viewport', () => {
        const { calls, system } = setupWithData()
        setProps(system, () => {
          publish(system.data, items(6))
        })
        expect(calls).toEqual([2])
        measure(system, [{ endIndex: 5, size: 300, startIndex: 3 }])
        expect(calls).toEqual([2])
      })

      it('fires once per page when the new items have a different size', () => {
        const { calls, system } = setupWithData()
        setProps(system, () => {
          publish(system.data, items(6))
        })
        measure(system, [{ endIndex: 5, size: ITEM_SIZE + 10, startIndex: 3 }])
        measure(system)
        expect(calls).toEqual([2, 5])
      })

      it.each([undefined, ITEM_SIZE])(
        'does not fire at once for a new array of the same length (fixedItemHeight: %s)',
        (fixedItemHeight) => {
          const { calls, system } = setup()
          const setData = () => {
            setProps(system, () => {
              publish(system.fixedItemHeight, fixedItemHeight)
              publish(system.data, items(3))
            })
            vi.advanceTimersByTime(0)
            // the component measures the items after each render
            measure(system)
          }
          setData()
          measure(system, [{ endIndex: 0, size: ITEM_SIZE, startIndex: 0 }])
          setData()
          expect(calls).toEqual([2])
        }
      )

      it('fires once when the array is replaced before the new items are measured', () => {
        const { calls, system } = setupWithData()
        for (let i = 0; i < 2; i++) {
          setProps(system, () => {
            publish(system.data, items(6))
          })
        }
        measure(system)
        expect(calls).toEqual([2, 5])
      })

      it('fires for the items that are added while it fires', () => {
        const { calls, system } = setupWithData()
        const setData = (length: number) => {
          setProps(system, () => {
            publish(system.data, items(length))
          })
        }
        subscribe(system.endReached, (index) => {
          if (index === 4) {
            setData(7)
          }
        })
        setData(5)
        measure(system)
        measure(system)
        expect(calls).toEqual([2, 4, 6])
      })

      it('fires when the new items come with a fixed size', () => {
        const { calls, system } = setupWithData()
        setProps(system, () => {
          publish(system.data, items(6))
          publish(system.fixedItemHeight, ITEM_SIZE)
        })
        vi.advanceTimersByTime(0)
        expect(calls).toEqual([2, 5])
      })

      it('fires when the list is emptied and gets the same number of items', () => {
        const { calls, system } = setupWithData()
        for (const length of [0, 3]) {
          setProps(system, () => {
            publish(system.data, items(length))
          })
        }
        measure(system)
        expect(calls).toEqual([2, 2])
      })

      it('fires for the new items when the previous array was replaced', () => {
        const { calls, system } = setupWithData()
        for (const length of [3, 6]) {
          setProps(system, () => {
            publish(system.data, items(length))
          })
          measure(system)
        }
        expect(calls.at(-1)).toBe(5)
      })
    })
  })

  describe('minOverscanItemCount', () => {
    it('appends extra items after the visible range', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 100)
      publish(defaultItemHeight, 50)
      publish(minOverscanItemCount, 3)
      publish(propsReady, true)
      publish(viewportHeight, 200)

      const state = getValue(listState)
      // 200px viewport / 50px items = 4 visible + 3 overscan = 7 items
      // But we start at index 0, so we can only append after
      expect(state.items.length).toBeGreaterThanOrEqual(7)
      // Last item index should be at least 6 (0-6 = 7 items)
      expect(state.items[state.items.length - 1]!.index).toBeGreaterThanOrEqual(6)
    })

    it('prepends extra items before the visible range when scrolled', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(totalCount, 100)
      publish(defaultItemHeight, 50)
      publish(minOverscanItemCount, 3)
      publish(propsReady, true)
      publish(viewportHeight, 200)
      // Scroll to show items starting around index 20
      publish(scrollTop, 1000)

      const state = getValue(listState)
      // First item should be 3 items before the visible range
      // Visible range starts at 1000/50 = 20, so first item should be 17
      expect(state.items[0]!.index).toBeLessThanOrEqual(17)
    })

    it('handles asymmetric top/bottom configuration', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(totalCount, 100)
      publish(defaultItemHeight, 50)
      publish(minOverscanItemCount, { bottom: 5, top: 2 })
      publish(propsReady, true)
      publish(viewportHeight, 200)
      // Scroll to middle of list
      publish(scrollTop, 1000)

      const state = getValue(listState)
      const visibleStartIndex = 20 // 1000/50
      const visibleEndIndex = 23 // (1000+200)/50 - 1

      // First item should be at most 2 before visible start
      expect(state.items[0]!.index).toBeLessThanOrEqual(visibleStartIndex)
      expect(state.items[0]!.index).toBeGreaterThanOrEqual(visibleStartIndex - 2)

      // Last item should be at least 5 after visible end
      expect(state.items[state.items.length - 1]!.index).toBeGreaterThanOrEqual(visibleEndIndex + 5)
    })

    it('does not prepend items beyond the start of the list', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 100)
      publish(defaultItemHeight, 50)
      publish(minOverscanItemCount, 10)
      publish(propsReady, true)
      publish(viewportHeight, 200)

      const state = getValue(listState)
      // Even with 10 overscan, first item should be 0 when at top
      expect(state.items[0]!.index).toBe(0)
    })

    it('does not append items beyond the end of the list', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(totalCount, 10)
      publish(defaultItemHeight, 50)
      publish(minOverscanItemCount, 20)
      publish(propsReady, true)
      publish(viewportHeight, 200)
      // Scroll to near end
      publish(scrollTop, 300)

      const state = getValue(listState)
      // Last item should not exceed totalCount - 1
      expect(state.items[state.items.length - 1]!.index).toBeLessThanOrEqual(9)
    })

    it('recalculates when minOverscanItemCount changes', () => {
      const { defaultItemHeight, listState, minOverscanItemCount, propsReady, scrollTop, totalCount, viewportHeight } = init(listSystem)

      publish(scrollTop, 0)
      publish(totalCount, 100)
      publish(defaultItemHeight, 50)
      publish(propsReady, true)
      publish(viewportHeight, 200)

      const initialState = getValue(listState)
      const initialCount = initialState.items.length

      publish(minOverscanItemCount, 5)

      const newState = getValue(listState)
      // Should have more items after setting overscan
      expect(newState.items.length).toBeGreaterThan(initialCount)
    })
  })
})

function toKV<T>(tree: AANode<T>) {
  return walk(tree).map((node) => [node.k, node.v] as [number, T])
}
