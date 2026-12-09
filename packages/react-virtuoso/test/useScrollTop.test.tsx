import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import useScrollTop from '../src/hooks/useScrollTop'

function setup(horizontalDirection?: boolean) {
  const scroller = document.createElement('div')
  const scrollBy = vi.fn()
  scroller.scrollBy = scrollBy
  const { rerender, result } = renderHook(() => useScrollTop(vi.fn(), vi.fn(), undefined, undefined, scroller, horizontalDirection))
  return { rerender, result, scrollBy, scroller }
}

describe('useScrollTop scrollByCallback', () => {
  it('does nothing while the scroller ref is not set', () => {
    const { result } = setup()
    expect(() => result.current.scrollByCallback({ top: 100 })).not.toThrow()
  })

  it('does nothing in a horizontal list while the scroller ref is not set', () => {
    const { result } = setup(true)
    expect(() => result.current.scrollByCallback({ top: 100 })).not.toThrow()
  })

  it('applies the held offsets on the next commit after the ref is set', () => {
    const { rerender, result, scrollBy, scroller } = setup()
    result.current.scrollByCallback({ top: 100 })
    result.current.scrollByCallback({ top: 50 })
    expect(scrollBy).not.toHaveBeenCalled()

    result.current.scrollerRef.current = scroller
    rerender()
    expect(scrollBy).toHaveBeenCalledTimes(1)
    expect(scrollBy).toHaveBeenCalledWith({ top: 150 })

    rerender()
    expect(scrollBy).toHaveBeenCalledTimes(1)
  })

  it('applies a held offset horizontally in a horizontal list', () => {
    const { rerender, result, scrollBy, scroller } = setup(true)
    result.current.scrollByCallback({ top: 100 })
    result.current.scrollerRef.current = scroller
    rerender()
    expect(scrollBy).toHaveBeenCalledWith({ left: 100 })
  })

  it('scrolls the scroller by the given offset once the ref is set', () => {
    const { result, scrollBy, scroller } = setup()
    result.current.scrollerRef.current = scroller
    result.current.scrollByCallback({ top: 100 })
    expect(scrollBy).toHaveBeenCalledWith({ top: 100 })
  })
})
