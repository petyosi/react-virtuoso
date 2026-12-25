import * as React from 'react'

import { act, cleanup, render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Virtuoso, VirtuosoMockContext } from '../src'

import type { VirtuosoHandle, VirtuosoProps } from '../src'

const ITEM_HEIGHT = 100
const VIEWPORT_HEIGHT = 300
const TOTAL_COUNT = 100

const mock = { itemHeight: ITEM_HEIGHT, viewportHeight: VIEWPORT_HEIGHT }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function setup(props: VirtuosoProps<any, any>) {
  const ref = React.createRef<VirtuosoHandle>()
  const list = (listProps: VirtuosoProps<any, any>) => (
    <VirtuosoMockContext.Provider value={mock}>
      <Virtuoso itemContent={(index) => <input aria-label={`Input ${index}`} />} ref={ref} totalCount={TOTAL_COUNT} {...listProps} />
    </VirtuosoMockContext.Provider>
  )
  const { container, rerender } = render(list(props))

  const listElement = () => container.querySelector<HTMLElement>('[data-testid="virtuoso-item-list"]')!
  const input = (index: number) => container.querySelector<HTMLInputElement>(`[aria-label="Input ${index}"]`)
  const itemOf = (index: number) => input(index)!.closest<HTMLElement>('[data-index]')!
  const inputs = () => Array.from(listElement().querySelectorAll('input')).map((el) => el.getAttribute('aria-label'))

  return {
    container,
    input,
    inputs,
    itemOf,
    listElement,
    rerender: (listProps: VirtuosoProps<any, any>) => {
      rerender(list(listProps))
    },
    scrollTo: (top: number) => {
      act(() => {
        ref.current!.scrollTo({ top })
      })
    },
  }
}

function labels(...indices: number[]) {
  return indices.map((index) => `Input ${index}`)
}

function typeAndFocus(input: HTMLInputElement) {
  input.focus()
  input.value = 'typed'
}

describe('keepMountedIndices', () => {
  it.each([
    { direction: 'above', horizontalDirection: false, kept: 1, start: 0 },
    { direction: 'below', horizontalDirection: false, kept: 51, start: 5000 },
    { direction: 'above', horizontalDirection: true, kept: 1, start: 0 },
    { direction: 'below', horizontalDirection: true, kept: 51, start: 5000 },
  ])(
    'keeps the DOM node, value and focus of an item $direction the viewport (horizontal: $horizontalDirection)',
    ({ horizontalDirection, kept, start }) => {
      const { input, inputs, itemOf, scrollTo } = setup({ horizontalDirection, keepMountedIndices: [kept] })
      scrollTo(start)
      const node = input(kept)!
      const item = itemOf(kept)
      typeAndFocus(node)

      const expectRetained = () => {
        expect(input(kept)).toBe(node)
        expect(itemOf(kept)).toBe(item)
        expect(node.value).toBe('typed')
        expect(document.activeElement).toBe(node)
      }

      scrollTo(2000)
      expect(inputs()).toEqual(kept < 20 ? labels(kept, 20, 21, 22) : labels(20, 21, 22, kept))
      expect(item.style.position).toBe('absolute')
      expectRetained()

      scrollTo(start)
      expect(inputs()).toEqual(labels(kept - 1, kept, kept + 1))
      expect(item.style.position).toBe('')
      expect(item.style.opacity).toBe('')
      expectRetained()
    }
  )

  it('does not change the list spacing, and places the item at its offset', () => {
    const spacing = (props: VirtuosoProps<any, any>) => {
      const { itemOf, listElement, scrollTo } = setup(props)
      scrollTo(2000)
      const { paddingBottom, paddingTop } = listElement().style
      return { itemOf, padding: { paddingBottom, paddingTop } }
    }
    const without = spacing({})
    expect(without.padding).toEqual({ paddingBottom: '7700px', paddingTop: '2000px' })

    const { itemOf, padding } = spacing({ keepMountedIndices: [5, 80] })
    expect(padding).toEqual(without.padding)
    expect(itemOf(5).style.top).toBe('500px')
    expect(itemOf(80).style.top).toBe('8000px')
  })

  it('does not report the items out of the viewport as rendered', () => {
    const rangeChanged = vi.fn()
    const itemsRendered = vi.fn()
    const endReached = vi.fn()
    const { inputs, scrollTo } = setup({ endReached, itemsRendered, keepMountedIndices: [0, TOTAL_COUNT - 1], rangeChanged })
    scrollTo(2000)

    expect(inputs()).toEqual(labels(0, 20, 21, 22, TOTAL_COUNT - 1))
    expect(rangeChanged).toHaveBeenLastCalledWith({ endIndex: 22, startIndex: 20 })
    expect(itemsRendered.mock.lastCall![0].map(({ index }: { index: number }) => index)).toEqual([20, 21, 22])
    expect(endReached).not.toHaveBeenCalled()
  })

  it('ignores invalid indices, and mounts an item once', () => {
    const { inputs, scrollTo } = setup({ keepMountedIndices: [50, -1, TOTAL_COUNT, 1.5, Number.NaN, 21, 50, 3] })
    scrollTo(2000)
    expect(inputs()).toEqual(labels(3, 20, 21, 22, 50))
  })

  it.each([[[]], [undefined]])('unmounts the item when the prop changes to %j', (released) => {
    const { inputs, rerender, scrollTo } = setup({ keepMountedIndices: [1] })
    scrollTo(2000)
    expect(inputs()).toEqual(labels(1, 20, 21, 22))

    rerender({ keepMountedIndices: released })
    expect(inputs()).toEqual(labels(20, 21, 22))
  })

  it.each([0, 1000])('renders the item along with the initial items (firstItemIndex: %i)', (firstItemIndex) => {
    const html = renderToString(
      <Virtuoso
        defaultItemHeight={ITEM_HEIGHT}
        firstItemIndex={firstItemIndex}
        initialItemCount={3}
        itemContent={(index) => <input aria-label={`Input ${index}`} />}
        keepMountedIndices={[1, 50, TOTAL_COUNT].map((index) => firstItemIndex + index)}
        totalCount={TOTAL_COUNT}
      />
    )
    const root = document.createElement('div')
    root.innerHTML = html
    expect(Array.from(root.querySelectorAll('input')).map((el) => el.getAttribute('aria-label'))).toEqual(
      labels(...[0, 1, 2, 50].map((index) => firstItemIndex + index))
    )
    expect(root.querySelector<HTMLElement>('[data-kept-mounted]')!.style.top).toBe(`${50 * ITEM_HEIGHT}px`)
  })

  it('keeps the item when it is listed after it got focus', () => {
    const { input, rerender, scrollTo } = setup({})
    const node = input(1)!
    typeAndFocus(node)
    rerender({ keepMountedIndices: [1] })
    scrollTo(2000)
    expect(input(1)).toBe(node)
    expect(document.activeElement).toBe(node)
  })

  it('keeps the same item when items are prepended', async () => {
    const PREPENDED = 10
    const items = (from: number) => Array.from({ length: 1000 + TOTAL_COUNT - from }, (_, i) => `Item ${from + i}`)
    const itemContent = (index: number, item: string) => <input aria-label={`Input ${index}`} data-item={item} />
    const props = { itemContent, keepMountedIndices: [1001] }

    const { container, input, itemOf, rerender, scrollTo } = setup({
      ...props,
      data: items(1000),
      firstItemIndex: 1000,
      totalCount: TOTAL_COUNT,
    })
    // jsdom does not implement scrollBy, which compensates the prepended height
    container.querySelector<HTMLElement>('[data-testid="virtuoso-scroller"]')!.scrollBy = vi.fn()
    const node = input(1001)!
    typeAndFocus(node)
    scrollTo(2000)
    expect(itemOf(1001).style.top).toBe(`${ITEM_HEIGHT}px`)

    rerender({
      ...props,
      data: items(1000 - PREPENDED),
      firstItemIndex: 1000 - PREPENDED,
      totalCount: TOTAL_COUNT + PREPENDED,
    })
    await waitFor(() => {
      expect(itemOf(1001).style.top).toBe(`${(1 + PREPENDED) * ITEM_HEIGHT}px`)
    })
    expect(input(1001)).toBe(node)
    expect(node.dataset.item).toBe('Item 1001')
    expect(document.activeElement).toBe(node)
  })

  it('keeps the item mounted while the other items are replaced with scroll seek placeholders', () => {
    const { container, input, inputs, scrollTo } = setup({
      components: { ScrollSeekPlaceholder: ({ index }) => <div data-placeholder={index} /> },
      keepMountedIndices: [1],
      scrollSeekConfiguration: { enter: () => true, exit: () => false },
    })
    const node = input(1)!
    typeAndFocus(node)
    const placeholders = () => Array.from(container.querySelectorAll<HTMLElement>('[data-placeholder]')).map((el) => el.dataset.placeholder)

    scrollTo(2000)
    expect(placeholders()).toEqual(['20', '21', '22'])
    expect(inputs()).toEqual(labels(1))

    scrollTo(0)
    expect(placeholders()).toEqual(['0', '2'])
    expect(inputs()).toEqual(labels(1))

    expect(input(1)).toBe(node)
    expect(node.value).toBe('typed')
    expect(document.activeElement).toBe(node)
  })

  it('does not remount a sticky top item', () => {
    const { container, input, inputs, scrollTo } = setup({ keepMountedIndices: [0, 1], topItemCount: 1 })
    const node = input(0)!
    scrollTo(2000)
    // the list has the kept item, but not the sticky one
    expect(inputs()[0]).toBe('Input 1')
    expect(input(0)).toBe(node)
    expect(container.querySelectorAll('[aria-label="Input 0"]')).toHaveLength(1)
  })

  it('does not measure an item while it is out of the viewport', () => {
    const observers: { callback: ResizeObserverCallback; elements: Set<Element> }[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly elements = new Set<Element>()
        constructor(callback: ResizeObserverCallback) {
          observers.push({ callback, elements: this.elements })
        }
        disconnect() {
          this.elements.clear()
        }
        observe(element: Element) {
          this.elements.add(element)
        }
        unobserve(element: Element) {
          this.elements.delete(element)
        }
      }
    )
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(VIEWPORT_HEIGHT)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: VIEWPORT_HEIGHT } as DOMRect)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ columnGap: 'normal', rowGap: 'normal' } as CSSStyleDeclaration)
    const notifyResize = () => {
      act(() => {
        for (const { callback, elements } of observers) {
          for (const target of elements) {
            callback([{ target } as unknown as ResizeObserverEntry], {} as ResizeObserver)
          }
        }
      })
    }

    const KEPT = 1
    const actualSize = (index: number) => (index === KEPT ? ITEM_HEIGHT * 2 : ITEM_HEIGHT)
    const { container } = render(
      <Virtuoso
        defaultItemHeight={ITEM_HEIGHT}
        itemSize={(el) => actualSize(Number(el.dataset.index))}
        keepMountedIndices={[KEPT]}
        skipAnimationFrameInResizeObserver
        totalCount={TOTAL_COUNT}
      />
    )
    const scroller = container.querySelector<HTMLElement>('[data-testid="virtuoso-scroller"]')!
    const list = container.querySelector<HTMLElement>('[data-testid="virtuoso-item-list"]')!
    const knownSize = () => Number(container.querySelector<HTMLElement>(`[data-index="${KEPT}"]`)!.dataset.knownSize)
    const scrollTo = (top: number) => {
      act(() => {
        scroller.scrollTop = top
        scroller.dispatchEvent(new Event('scroll'))
      })
    }

    // scroll away before the item is measured
    scrollTo(2000)
    notifyResize()
    expect(Array.from(list.children).map((el) => (el as HTMLElement).dataset.index)).toEqual(['1', '20', '21', '22'])
    expect(knownSize()).toBe(ITEM_HEIGHT)
    expect(list.style.paddingTop).toBe(`${20 * ITEM_HEIGHT}px`)

    scrollTo(0)
    notifyResize()
    expect(knownSize()).toBe(actualSize(KEPT))
  })
})
