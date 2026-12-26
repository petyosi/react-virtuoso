import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Virtuoso, VirtuosoMockContext } from '../src'
import { scrollSeekSystem } from '../src/scrollSeekSystem'
import { getValue, init, publish } from '../src/urx'

import type { ScrollSeekConfiguration } from '../src/interfaces'

describe('scroll seek configuration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  const configuration: ScrollSeekConfiguration = {
    enter: (velocity) => Math.abs(velocity) > 200,
    exit: (velocity) => Math.abs(velocity) < 30,
  }

  const list = (scrollSeekConfiguration: false | ScrollSeekConfiguration) => (
    <VirtuosoMockContext.Provider value={{ itemHeight: 24, viewportHeight: 240 }}>
      <Virtuoso
        components={{ ScrollSeekPlaceholder: () => <div>Placeholder</div> }}
        scrollSeekConfiguration={scrollSeekConfiguration}
        totalCount={100}
      />
    </VirtuosoMockContext.Provider>
  )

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

  it('restores rows when seeking is disabled and can seek again', async () => {
    const { container, rerender } = render(list(configuration))
    const scroller = container.querySelector('[data-virtuoso-scroller]')!
    await wait(300)
    scroll(scroller, 240)
    await wait(50)
    scroll(scroller, 480)
    await wait(50)
    expect(container.textContent).toContain('Placeholder')

    rerender(list(false))
    expect(container.textContent).not.toContain('Placeholder')
    expect(container.textContent).toContain('Item 20')
    await wait(300)

    rerender(list(configuration))
    scroll(scroller, 960)
    await wait(50)
    scroll(scroller, 1440)
    await wait(50)
    expect(container.textContent).toContain('Placeholder')
    await wait(300)
    expect(container.textContent).not.toContain('Placeholder')
    expect(container.textContent).toContain('Item 60')
  })
  it('resets seeking when the internal configuration becomes undefined', () => {
    const { isSeeking, scrollSeekConfiguration, scrollSeekRangeChanged, scrollVelocity } = init(scrollSeekSystem)
    publish(scrollSeekConfiguration, configuration)
    publish(scrollSeekRangeChanged, { startIndex: 20, endIndex: 29 })
    publish(scrollVelocity, 240)
    expect(getValue(isSeeking)).toBe(true)

    publish(scrollSeekConfiguration, undefined)
    expect(getValue(isSeeking)).toBe(false)

    publish(scrollSeekConfiguration, configuration)
    publish(scrollVelocity, 240)
    expect(getValue(isSeeking)).toBe(true)
    publish(scrollVelocity, 0)
    expect(getValue(isSeeking)).toBe(false)
  })
})
