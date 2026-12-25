import React from 'react'

import { LogLevel } from '../loggerSystem'
import { getLogicalScrollLeft } from '../utils/horizontalScroll'
import { useSizeWithElRef } from './useSize'

import type { ScrollContainerState, SizeFunction, SizeRange } from '../interfaces'
import type { Log } from '../loggerSystem'
export default function useChangedListContentsSizes(
  callback: (ranges: SizeRange[]) => void,
  itemSize: SizeFunction,
  enabled: boolean,
  scrollContainerStateCallback: (state: ScrollContainerState) => void,
  log: Log,
  gap: ((gap: number) => void) | undefined,
  customScrollParent: HTMLElement | undefined,
  horizontalDirection: boolean,
  skipAnimationFrame: boolean
) {
  const memoedCallback = React.useCallback(
    (el: HTMLElement) => {
      const ranges = getChangedChildSizes(el.children, itemSize, horizontalDirection ? 'offsetWidth' : 'offsetHeight', log)
      let scrollableElement = el.parentElement!

      while (scrollableElement.dataset.virtuosoScroller === undefined) {
        scrollableElement = scrollableElement.parentElement!
      }

      const windowScrolling = (scrollableElement.lastElementChild as HTMLDivElement | null)?.dataset.viewportType === 'window'
      let theWindow!: Window
      if (windowScrolling) {
        theWindow = scrollableElement.ownerDocument.defaultView!
      }

      const scrollHeight = customScrollParent
        ? horizontalDirection
          ? customScrollParent.scrollWidth
          : customScrollParent.scrollHeight
        : windowScrolling
          ? horizontalDirection
            ? theWindow.document.documentElement.scrollWidth
            : theWindow.document.documentElement.scrollHeight
          : horizontalDirection
            ? scrollableElement.scrollWidth
            : scrollableElement.scrollHeight

      const viewportHeight = customScrollParent
        ? horizontalDirection
          ? customScrollParent.offsetWidth
          : customScrollParent.offsetHeight
        : windowScrolling
          ? horizontalDirection
            ? theWindow.innerWidth
            : theWindow.innerHeight
          : horizontalDirection
            ? scrollableElement.offsetWidth
            : scrollableElement.offsetHeight

      const scrollTop = customScrollParent
        ? horizontalDirection
          ? getLogicalScrollLeft(customScrollParent, customScrollParent.scrollLeft)
          : customScrollParent.scrollTop
        : windowScrolling
          ? horizontalDirection
            ? getLogicalScrollLeft(theWindow, theWindow.scrollX || theWindow.document.documentElement.scrollLeft)
            : theWindow.scrollY || theWindow.document.documentElement.scrollTop
          : horizontalDirection
            ? getLogicalScrollLeft(scrollableElement, scrollableElement.scrollLeft)
            : scrollableElement.scrollTop

      scrollContainerStateCallback({
        scrollHeight,
        scrollTop: Math.max(scrollTop, 0),
        viewportHeight,
      })

      gap?.(
        horizontalDirection
          ? resolveGapValue('column-gap', getComputedStyle(el).columnGap, log)
          : resolveGapValue('row-gap', getComputedStyle(el).rowGap, log)
      )

      if (ranges !== null) {
        callback(ranges)
      }
    },
    [callback, itemSize, log, gap, customScrollParent, scrollContainerStateCallback, horizontalDirection]
  )

  return useSizeWithElRef(memoedCallback, enabled, skipAnimationFrame)
}

function getChangedChildSizes(children: HTMLCollection, itemSize: SizeFunction, field: 'offsetHeight' | 'offsetWidth', log: Log) {
  const length = children.length

  if (length === 0) {
    return null
  }

  const results: SizeRange[] = []

  for (let i = 0; i < length; i++) {
    const child = children.item(i) as HTMLElement

    if (child.dataset.index === undefined) {
      continue
    }

    // Kept items are out of the flow, so their size does not affect the layout. Reporting it would shift the visible items.
    if (child.dataset.keptMounted !== undefined) {
      continue
    }

    const index = parseInt(child.dataset.index, 10)
    const knownSize = parseFloat(child.dataset.knownSize!)
    const size = itemSize(child, field)

    if (size === 0) {
      log('Zero-sized element, this should not happen', { child }, LogLevel.ERROR)
    }

    if (size === knownSize) {
      continue
    }

    const lastResult = results[results.length - 1]
    if (results.length === 0 || lastResult!.size !== size || lastResult!.endIndex !== index - 1) {
      results.push({ endIndex: index, size, startIndex: index })
    } else {
      results[results.length - 1]!.endIndex++
    }
  }

  return results
}

function resolveGapValue(property: string, value: string | undefined, log: Log) {
  if (value !== 'normal' && value?.endsWith('px') !== true) {
    log(`${property} was not resolved to pixel value correctly`, value, LogLevel.WARN)
  }
  if (value === 'normal') {
    return 0
  }
  return parseInt(value ?? '0', 10)
}
