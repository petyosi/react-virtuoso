import * as u from './urx'

import type { ScrollContainerState } from './interfaces'

export type ScrollerWindow = null | undefined | Window

// The list mounts while it renders, before the scroller's effects publish its window. Scheduling the
// first frame then would use the opener's requestAnimationFrame, which never fires while the opener is in the background.
export function withScrollerWindow(scrollerWindow: u.StatefulStream<ScrollerWindow>, callback: (target: null | Window) => void) {
  const known = u.getValue(scrollerWindow)
  if (known !== undefined) {
    callback(known)
    return
  }
  const unsubscribe = u.subscribe(scrollerWindow, (target) => {
    if (target !== undefined) {
      unsubscribe()
      callback(target)
    }
  })
}

export const domIOSystem = u.system(
  () => {
    const scrollContainerState = u.stream<ScrollContainerState>()
    const scrollTop = u.stream<number>()
    const deviation = u.statefulStream(0)
    // Published by the list renderer from a layout effect once a `deviation`
    // has actually reached the DOM. `upwardScrollFixSystem` waits for it before
    // scrolling, so the scroll never runs against the pre-deviation layout.
    const deviationCommitted = u.stream<number>()
    const smoothScrollTargetReached = u.stream<true>()
    const statefulScrollTop = u.statefulStream(0)
    const viewportHeight = u.stream<number>()
    const scrollHeight = u.stream<number>()
    const headerHeight = u.statefulStream(0)
    const fixedHeaderHeight = u.statefulStream(0)
    const fixedFooterHeight = u.statefulStream(0)
    const footerHeight = u.statefulStream(0)
    const scrollTo = u.stream<ScrollToOptions>()
    const scrollBy = u.stream<ScrollToOptions>()
    const scrollingInProgress = u.statefulStream(false)
    const horizontalDirection = u.statefulStream(false)
    const skipAnimationFrameInResizeObserver = u.statefulStream(false)
    // The window that owns the scroller, so that frames are scheduled where the list is rendered.
    // `undefined` until the scroller has mounted; `null` when the scroller element could not be resolved.
    const scrollerWindow = u.statefulStream<ScrollerWindow>(undefined)

    u.connect(
      u.pipe(
        scrollContainerState,
        u.map(({ scrollTop }) => scrollTop)
      ),
      scrollTop
    )

    u.connect(
      u.pipe(
        scrollContainerState,
        u.map(({ scrollHeight }) => scrollHeight)
      ),
      scrollHeight
    )

    u.connect(scrollTop, statefulScrollTop)

    return {
      deviation,
      deviationCommitted,
      fixedFooterHeight,
      fixedHeaderHeight,
      footerHeight,
      headerHeight,
      horizontalDirection,
      scrollBy,
      // input
      scrollContainerState,
      scrollHeight,
      scrollingInProgress,
      // signals
      scrollTo,

      scrollerWindow,
      scrollTop,
      skipAnimationFrameInResizeObserver,

      smoothScrollTargetReached,
      // state
      statefulScrollTop,
      viewportHeight,
    }
  },
  [],
  { singleton: true }
)
