import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { gridSystem, itemsPerRow } from '../src/gridSystem'
import { getValue, init, publish, subscribe } from '../src/urx'

describe('grid system', () => {
  it('outputs a single probe item once totalCount is set', () => {
    const { gridState, scrollTop, totalCount, viewportDimensions } = init(gridSystem)
    expect(getValue(gridState).items).toHaveLength(0)
    publish(totalCount, 200)
    publish(scrollTop, 0)
    publish(viewportDimensions, {
      height: 200,
      width: 300,
    })
    expect(getValue(gridState).items).toHaveLength(1)
  })

  it('outputs enough items to fill in the screen', () => {
    const { gridState, itemDimensions, scrollTop, totalCount, viewportDimensions } = init(gridSystem)

    publish(totalCount, 2000)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(scrollTop, 0)

    expect(getValue(gridState).items).toHaveLength(1)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(itemDimensions, {
      height: 200,
      width: 300,
    })

    const itemCount = Math.floor(1000 / 300) * Math.ceil(500 / 200)

    expect(getValue(gridState).items).toHaveLength(itemCount)

    publish(viewportDimensions, {
      height: 500,
      width: 2000,
    })

    const newItemCount = Math.floor(2000 / 300) * Math.ceil(500 / 200)

    expect(getValue(gridState).items).toHaveLength(newItemCount)
  })

  it('reuses currently rendered items if possible', () => {
    const { gridState, itemDimensions, scrollTop, totalCount, viewportDimensions } = init(gridSystem)

    publish(totalCount, 2000)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(scrollTop, 0)

    expect(getValue(gridState).items).toHaveLength(1)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(itemDimensions, {
      height: 200,
      width: 300,
    })

    const sub = vi.fn()
    subscribe(gridState, sub)

    publish(scrollTop, 50)
    expect(sub).toHaveBeenCalledTimes(1)
  })

  it('offsets the item list when scrolling', () => {
    const { gridState, itemDimensions, scrollTop, totalCount, viewportDimensions } = init(gridSystem)

    publish(totalCount, 2000)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(scrollTop, 0)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(itemDimensions, {
      height: 200,
      width: 300,
    })

    publish(scrollTop, 300)
    expect(getValue(gridState).items[0]).toMatchObject({ index: 3 })
  })

  it('calculates the offsets correctly', () => {
    const { gridState, itemDimensions, scrollTop, totalCount, viewportDimensions } = init(gridSystem)

    publish(totalCount, 2000)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(scrollTop, 0)

    publish(viewportDimensions, {
      height: 500,
      width: 1000,
    })

    publish(itemDimensions, {
      height: 200,
      width: 300,
    })

    publish(scrollTop, 300)

    const rows = Math.ceil(2000 / 3)
    const totalHeight = rows * 200
    const listHeight = 3 * 200
    expect(getValue(gridState)).toMatchObject({
      offsetBottom: totalHeight - 200 - listHeight,
      offsetTop: 200,
    })
  })

  it('does not overflow past the last item', () => {
    const { gridState, itemDimensions, overscan, scrollTop, totalCount, viewportDimensions } = init(gridSystem)
    publish(overscan, 4)
    publish(totalCount, 39)
    publish(viewportDimensions, {
      height: 6,
      width: 9,
    })

    publish(itemDimensions, {
      height: 2,
      width: 3,
    })
    publish(scrollTop, 20)
    const items = getValue(gridState).items
    expect(items[0]!.index).toBe(30)
    expect(items[items.length - 1]!.index).toBe(38)
  })

  it('does not overflow past the first item', () => {
    const { gridState, itemDimensions, overscan, scrollTop, totalCount, viewportDimensions } = init(gridSystem)
    publish(scrollTop, 0)
    publish(overscan, 2)
    publish(totalCount, 30)
    publish(viewportDimensions, {
      height: 5,
      width: 10,
    })
    publish(itemDimensions, {
      height: 2,
      width: 3,
    })
    const sub = vi.fn()
    subscribe(gridState, sub)
    publish(scrollTop, 8)
    publish(scrollTop, 2)
    const items = getValue(gridState).items
    expect(items[0]!.index).toBe(0)
    expect(items[items.length - 1]!.index).toBe(11)
  })

  it('correctly calculates items per row', () => {
    const { gap, gridState, itemDimensions, scrollTop, totalCount, viewportDimensions } = init(gridSystem)

    publish(totalCount, 2000)

    publish(scrollTop, 0)

    publish(gap, {
      column: 5,
      row: 5,
    })

    // Experimentally-determined values that create a rounding error

    publish(viewportDimensions, {
      height: 335,
      width: 335,
    })

    publish(itemDimensions, {
      height: 80,
      width: 108.33333587646484,
    })

    expect(itemsPerRow(getValue(viewportDimensions).width, getValue(itemDimensions).width, getValue(gap).column)).toBe(3)
    expect(getValue(gridState).items).toHaveLength(12)

    publish(viewportDimensions, {
      height: 505,
      width: 405,
    })

    publish(itemDimensions, {
      height: 80,
      width: 131.6666717529297,
    })

    expect(itemsPerRow(getValue(viewportDimensions).width, getValue(itemDimensions).width, getValue(gap).column)).toBe(3)
    expect(getValue(gridState).items).toHaveLength(18)

    publish(viewportDimensions, {
      height: 770,
      width: 653,
    })

    publish(itemDimensions, {
      height: 150,
      width: 104.66667175292969,
    })

    expect(itemsPerRow(getValue(viewportDimensions).width, getValue(itemDimensions).width, getValue(gap).column)).toBe(6)
    expect(getValue(gridState).items).toHaveLength(30)
  })

  describe('state restoration', () => {
    function setup() {
      const system = init(gridSystem)
      const { itemDimensions, scrollTop, totalCount, viewportDimensions } = system
      publish(totalCount, 1000)
      publish(scrollTop, 0)
      publish(viewportDimensions, { height: 300, width: 1200 })
      publish(itemDimensions, { height: 80, width: 300 })
      return system
    }

    it('keeps the full list height while the scroll position is restored', () => {
      const { gridState, stateRestoreInProgress } = setup()

      publish(stateRestoreInProgress, true)

      // the scroller needs the full height to reach the restored position
      expect(getValue(gridState)).toMatchObject({ items: [], offsetBottom: 250 * 80, offsetTop: 0 })
    })

    it('renders the items at the restored position once the scroller gets there', () => {
      const { gridState, scrollTop, stateRestoreInProgress } = setup()

      publish(stateRestoreInProgress, true)
      publish(scrollTop, 2000)
      publish(stateRestoreInProgress, false)

      expect(getValue(gridState).items[0]).toMatchObject({ index: 100 })
    })

    it('does not report the state while the scroll position is restored', () => {
      const { scrollTop, stateChanged, stateRestoreInProgress } = setup()
      const sub = vi.fn()
      subscribe(stateChanged, sub)

      publish(stateRestoreInProgress, true)
      publish(scrollTop, 2000)
      expect(sub).not.toHaveBeenCalled()

      publish(stateRestoreInProgress, false)
      expect(sub).toHaveBeenCalledTimes(1)
      expect(sub).toHaveBeenLastCalledWith(expect.objectContaining({ scrollTop: 2000 }))
    })

    describe('from restoreStateFrom', () => {
      const snapshot = {
        gap: { column: 0, row: 0 },
        item: { height: 80, width: 300 },
        scrollTop: 2000,
        viewport: { height: 300, width: 1200 },
      }

      beforeEach(() => {
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
          callback(0)
          return 0
        })
      })

      afterEach(() => {
        vi.unstubAllGlobals()
      })

      it('scrolls to the restored position', () => {
        const { propsReady, restoreStateFrom, scrollTo, stateRestoreInProgress, totalCount } = init(gridSystem)
        const sub = vi.fn()
        subscribe(scrollTo, sub)

        publish(totalCount, 1000)
        publish(restoreStateFrom, snapshot)
        publish(propsReady, true)

        expect(sub).toHaveBeenCalledWith({ top: 2000 })
        expect(getValue(stateRestoreInProgress)).toBe(true)
      })

      it('waits for items before scrolling to the restored position', () => {
        const { propsReady, restoreStateFrom, scrollTop, scrollTo, stateRestoreInProgress, totalCount } = init(gridSystem)
        const sub = vi.fn()
        subscribe(scrollTo, sub)

        publish(restoreStateFrom, snapshot)
        publish(propsReady, true)
        // a scroll position reported before the data arrives does not end the restore
        publish(scrollTop, 0)
        expect(sub).not.toHaveBeenCalled()
        expect(getValue(stateRestoreInProgress)).toBe(true)

        publish(totalCount, 1000)
        expect(sub).toHaveBeenCalledWith({ top: 2000 })
        publish(scrollTop, 2000)
        expect(getValue(stateRestoreInProgress)).toBe(false)
      })

      it('scrolls again when a hidden scroller gets measured', () => {
        const { propsReady, restoreStateFrom, scrollTop, scrollTo, stateRestoreInProgress, totalCount, viewportDimensions } =
          init(gridSystem)
        const sub = vi.fn()
        subscribe(scrollTo, sub)

        publish(totalCount, 1000)
        publish(restoreStateFrom, snapshot)
        publish(propsReady, true)
        // a hidden scroller ignores the scroll and reports nothing
        expect(sub).toHaveBeenCalledTimes(1)
        expect(getValue(stateRestoreInProgress)).toBe(true)

        // the viewport is measured when the scroller is shown
        publish(viewportDimensions, { height: 300, width: 1200 })
        expect(sub).toHaveBeenCalledTimes(2)
        expect(sub).toHaveBeenLastCalledWith({ top: 2000 })

        publish(scrollTop, 2000)
        expect(getValue(stateRestoreInProgress)).toBe(false)

        // the restore is over, later measurements do not scroll
        publish(viewportDimensions, { height: 400, width: 1200 })
        expect(sub).toHaveBeenCalledTimes(2)
      })
    })
  })
})
