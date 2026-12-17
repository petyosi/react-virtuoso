import React from 'react'

import { act, render, renderHook } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TableVirtuoso, Virtuoso, VirtuosoGrid, VirtuosoGridMockContext, VirtuosoMockContext } from '../src'
import useScrollTop from '../src/hooks/useScrollTop'
import useSize from '../src/hooks/useSize'

import type { VirtuosoHandle, VirtuosoProps } from '../src'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function mock(children: React.ReactNode) {
  return (
    <VirtuosoMockContext.Provider value={{ itemHeight: 24, viewportHeight: 240 }}>
      <VirtuosoGridMockContext.Provider value={{ itemHeight: 24, itemWidth: 240, viewportHeight: 240, viewportWidth: 240 }}>
        {children}
      </VirtuosoGridMockContext.Provider>
    </VirtuosoMockContext.Provider>
  )
}

const list = (props: VirtuosoProps<unknown, unknown> = {}) => mock(<Virtuoso totalCount={100} {...props} />)

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

function scroll(target: Element, scrollTop: number) {
  Object.defineProperties(target, {
    offsetHeight: { configurable: true, value: 240 },
    scrollHeight: { configurable: true, value: 2400 },
    scrollTop: { configurable: true, value: scrollTop, writable: true },
  })
  act(() => {
    target.dispatchEvent(new Event('scroll'))
  })
}

function scrollable() {
  const element = document.createElement('div')
  Object.defineProperties(element, { offsetHeight: { value: 240 }, scrollHeight: { value: 2400 } })
  element.scrollTo = vi.fn()
  return element
}

function stubResizeObserver() {
  const observed = new Map<Element, ResizeObserverCallback>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      callback: ResizeObserverCallback
      elements = new Set<Element>()
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
      }
      disconnect() {
        this.elements.forEach((element) => {
          this.unobserve(element)
        })
      }
      observe(element: Element) {
        this.elements.add(element)
        observed.set(element, this.callback)
      }
      unobserve(element: Element) {
        this.elements.delete(element)
        observed.delete(element)
      }
    }
  )
  return () => {
    act(() => {
      observed.forEach((callback, target) => {
        callback([{ target } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      })
    })
  }
}

function visible() {
  const element = document.createElement('div')
  Object.defineProperty(element, 'offsetParent', { value: document.body })
  return element
}

const scrollerOf = (container: HTMLElement) => container.querySelector('[data-virtuoso-scroller]')!

describe('timers after unmount', () => {
  it.each([
    ['Virtuoso', <Virtuoso key="list" totalCount={100} />],
    ['Virtuoso with alignToBottom', <Virtuoso key="align" alignToBottom totalCount={100} />],
    ['Virtuoso with useWindowScroll', <Virtuoso key="window" totalCount={100} useWindowScroll />],
    ['TableVirtuoso', <TableVirtuoso key="table" totalCount={100} />],
    ['VirtuosoGrid', <VirtuosoGrid key="grid" totalCount={100} />],
  ])('leaves none when %s unmounts right after it mounts', (_, component) => {
    render(mock(component)).unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the list unmounts while scrolling', async () => {
    const { container, unmount } = render(list())
    await wait(1000)
    expect(vi.getTimerCount()).toBe(0)
    scroll(scrollerOf(container), 120)
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the list unmounts after scrollBy', async () => {
    const ref = React.createRef<VirtuosoHandle>()
    const { container, unmount } = render(mock(<Virtuoso ref={ref} totalCount={100} />))
    await wait(1000)
    scrollerOf(container).scrollBy = vi.fn()
    act(() => {
      ref.current!.scrollBy({ top: 24 })
    })
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the list unmounts after scrollIntoViewOnChange', async () => {
    const scrollIntoViewOnChange = () => ({ index: 5 })
    const { rerender, unmount } = render(list({ scrollIntoViewOnChange }))
    await wait(1000)
    rerender(list({ scrollIntoViewOnChange, totalCount: 101 }))
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the list unmounts after scrollToIndex', async () => {
    const ref = React.createRef<VirtuosoHandle>()
    const { unmount } = render(mock(<Virtuoso ref={ref} totalCount={100} />))
    await wait(1000)
    act(() => {
      ref.current!.scrollToIndex(50)
    })
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the scroller unmounts during a smooth scroll', () => {
    const { result, unmount } = renderHook(() => useScrollTop(vi.fn(), vi.fn(), undefined, undefined, scrollable()))
    result.current.scrollerRef.current = scrollable()
    result.current.scrollToCallback({ behavior: 'smooth', top: 240 })
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none when the list unmounts after autoscrollToBottom', async () => {
    const ref = React.createRef<VirtuosoHandle>()
    const { unmount } = render(mock(<Virtuoso followOutput ref={ref} totalCount={100} />))
    await wait(1000)
    act(() => {
      ref.current!.autoscrollToBottom()
    })
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not start the timers of an initial scroll that was waiting for its frames on unmount', async () => {
    const { unmount } = render(list({ initialTopMostItemIndex: 50 }))
    await wait(20)
    unmount()
    await wait(100)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    ['Virtuoso', <Virtuoso key="list" totalCount={100} />],
    ['Virtuoso with customScrollParent', <Virtuoso customScrollParent={scrollable()} key="parent" totalCount={100} />],
    ['TableVirtuoso', <TableVirtuoso key="table" totalCount={100} />],
    ['VirtuosoGrid', <VirtuosoGrid key="grid" totalCount={100} />],
  ])('leaves none when %s unmounts before the frame that measures it', async (_, component) => {
    const resize = stubResizeObserver()
    const { unmount } = render(mock(component))
    await wait(1000)
    expect(vi.getTimerCount()).toBe(0)
    resize()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves none for the render that Strict Mode discards', () => {
    render(<React.StrictMode>{list()}</React.StrictMode>).unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts none during server rendering', () => {
    renderToString(<Virtuoso initialItemCount={5} totalCount={100} />)
    renderToString(<VirtuosoGrid initialItemCount={5} totalCount={100} />)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not start new ones for values published after unmount', () => {
    const ref = React.createRef<VirtuosoHandle>()
    const { unmount } = render(mock(<Virtuoso ref={ref} totalCount={100} />))
    const handle = ref.current!
    unmount()
    handle.scrollBy({ top: 24 })
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('timers while mounted', () => {
  function handlers() {
    return { atBottomStateChange: vi.fn(), atTopStateChange: vi.fn(), isScrolling: vi.fn(), startReached: vi.fn() }
  }

  it.each([
    ['', React.Fragment],
    [' in Strict Mode', React.StrictMode],
  ])('deliver the values that were pending on mount%s', async (_, Wrapper) => {
    const { atBottomStateChange, atTopStateChange, isScrolling, startReached } = handlers()
    render(<Wrapper>{list({ atBottomStateChange, atTopStateChange, isScrolling, startReached })}</Wrapper>)
    await wait(49)
    expect(atTopStateChange).not.toHaveBeenCalled()
    await wait(1)
    expect(atTopStateChange.mock.calls).toEqual([[true]])
    expect(atBottomStateChange.mock.calls).toEqual([[true]])
    await wait(149)
    expect(startReached).not.toHaveBeenCalled()
    await wait(1)
    expect(startReached.mock.calls).toEqual([[0]])
  })

  it('keep the deadline and use the latest callback when the list re-renders', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = render(list({ startReached: first }))
    await wait(150)
    rerender(list({ startReached: second }))
    await wait(50)
    expect(first).not.toHaveBeenCalled()
    expect(second.mock.calls).toEqual([[0]])
  })

  it('report the end of a scroll', async () => {
    const { isScrolling, atTopStateChange } = handlers()
    const { container } = render(list({ atTopStateChange, isScrolling }))
    await wait(1000)
    isScrolling.mockClear()
    atTopStateChange.mockClear()
    scroll(scrollerOf(container), 120)
    await wait(60)
    scroll(scrollerOf(container), 240)
    await wait(99)
    expect(isScrolling.mock.calls).toEqual([[true]])
    await wait(1)
    expect(isScrolling.mock.calls).toEqual([[true], [false]])
    expect(atTopStateChange.mock.calls).toEqual([[false]])
  })

  it('report the end of a scroll when the scroll parent changes before it', async () => {
    stubResizeObserver()
    const isScrolling = vi.fn()
    const parents = [document.createElement('div'), document.createElement('div')]
    const { rerender } = render(list({ customScrollParent: parents[0]!, isScrolling }))
    await wait(1000)
    scroll(parents[0]!, 120)
    scroll(parents[0]!, 144)
    expect(isScrolling).toHaveBeenLastCalledWith(true)
    rerender(list({ customScrollParent: parents[1]!, isScrolling }))
    await wait(1000)
    expect(isScrolling).toHaveBeenLastCalledWith(false)
  })

  it('reports an idle list immediately when shown again after a scroll', async () => {
    const isScrolling = vi.fn()
    const activity = (mode: 'hidden' | 'visible') => <React.Activity mode={mode}>{list({ isScrolling })}</React.Activity>
    const { container, rerender } = render(activity('visible'))
    await wait(1000)
    scroll(scrollerOf(container), 120)
    expect(isScrolling).toHaveBeenLastCalledWith(true)
    rerender(activity('hidden'))
    await wait(1000)
    isScrolling.mockClear()
    rerender(activity('visible'))
    expect(isScrolling.mock.calls).toEqual([[false]])
  })

  it('measure a resized element in the next frame when every render attaches its ref again', async () => {
    const resize = stubResizeObserver()
    const callback = vi.fn()
    const element = visible()
    const { result, rerender } = renderHook(() => useSize(callback, true, false))
    result.current(element)
    resize()
    result.current(null)
    rerender()
    result.current(element)
    await wait(16)
    expect(callback.mock.calls).toEqual([[element]])
  })

  it('measure a resized element after an effect replay that does not attach its ref again', async () => {
    const resize = stubResizeObserver()
    const callback = vi.fn()
    const element = visible()
    let attached = false
    renderHook(
      () => {
        const ref = useSize(callback, true, false)
        React.useLayoutEffect(() => {
          if (!attached) {
            attached = true
            ref(element)
            resize()
          }
        })
      },
      { reactStrictMode: true }
    )
    await wait(16)
    expect(callback.mock.calls).toEqual([[element]])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('finish a smooth scroll that was interrupted by hiding the list', async () => {
    const targetReached = vi.fn()
    const target = scrollable()
    let scrollToCallback: (location: ScrollToOptions) => void
    function Scroller() {
      const scroll = useScrollTop(vi.fn(), targetReached, undefined)
      scrollToCallback = scroll.scrollToCallback
      React.useLayoutEffect(() => {
        scroll.scrollerRef.current = target
      })
      return null
    }
    const activity = (mode: 'hidden' | 'visible') => (
      <React.Activity mode={mode}>
        <Scroller />
      </React.Activity>
    )
    const { rerender } = render(activity('visible'))
    scrollToCallback!({ behavior: 'smooth', top: 240 })
    await wait(500)
    rerender(activity('hidden'))
    await wait(2000)
    expect(targetReached).not.toHaveBeenCalled()
    rerender(activity('visible'))
    await wait(1000)
    expect(targetReached.mock.calls).toEqual([[true]])
  })

  it.each([true, false])('shows rows immediately after hiding during scroll seek (enabled on reveal: %s)', async (enabled) => {
    const config = {
      enter: (velocity: number) => Math.abs(velocity) > 200,
      exit: (velocity: number) => Math.abs(velocity) < 30,
    }
    const activity = (mode: 'hidden' | 'visible', seek = true) => (
      <React.Activity mode={mode}>
        {list({
          components: { ScrollSeekPlaceholder: () => <div>Placeholder</div> },
          scrollSeekConfiguration: seek && config,
        })}
      </React.Activity>
    )
    const { container, rerender } = render(activity('visible'))
    await wait(300)
    scroll(scrollerOf(container), 240)
    await wait(50)
    scroll(scrollerOf(container), 480)
    await wait(50)
    expect(container.textContent).toContain('Placeholder')

    rerender(activity('hidden'))
    await wait(500)
    rerender(activity('visible', enabled))
    expect(container.textContent).toContain('Item 20')
    await wait(200)
    expect(container.textContent).toContain('Item 20')
  })

  it('keeps the initial scrollIntoViewOnChange request through Strict Mode effect replay', async () => {
    const calculateViewLocation = vi.fn(() => null)
    render(
      <React.StrictMode>
        {mock(<Virtuoso data={[1, 2, 3]} fixedItemHeight={24} scrollIntoViewOnChange={() => ({ calculateViewLocation, index: 1 })} />)}
      </React.StrictMode>
    )
    await wait(100)
    expect(calculateViewLocation).toHaveBeenCalledTimes(1)
  })

  it('cancels a pending scrollIntoViewOnChange request when the new data needs no scroll', async () => {
    const calculateViewLocation = vi.fn(() => null)
    const activity = (mode: 'hidden' | 'visible', totalCount: number) => (
      <React.Activity mode={mode}>
        {list({
          fixedItemHeight: 24,
          scrollIntoViewOnChange: ({ totalCount }) => totalCount !== 102 && { calculateViewLocation, index: 80 },
          totalCount,
        })}
      </React.Activity>
    )
    const { rerender } = render(activity('visible', 100))
    await wait(300)
    rerender(activity('visible', 101))
    rerender(activity('hidden', 101))
    await wait(500)
    rerender(activity('visible', 102))
    await wait(100)
    expect(calculateViewLocation).not.toHaveBeenCalled()

    rerender(activity('visible', 103))
    await wait(100)
    expect(calculateViewLocation).toHaveBeenCalledTimes(1)
  })
})
