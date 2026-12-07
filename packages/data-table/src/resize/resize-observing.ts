import { e } from '@virtuoso.dev/reactive-engine-core'

import { columnEntries$ } from '../columns/Column'
import { presentation$ } from '../core/presentation'
import {
  customScrollParent$,
  customScrollParentWrapper$,
  computeOffsetTopInScrollParent,
  externalScrollerScrollTop$,
  externalScrollerViewportHeight$,
  offsetTopInExternalScroller$,
  scrollableFooterHeight$,
  scrollableHeaderHeight$,
  scrollerElement$,
  scrollHeight$,
  scrollTop$,
  scrollWidth$,
  stickyFooterHeight$,
  stickyHeaderHeight$,
  viewportHeight$,
  viewportWidth$,
} from '../scroll/dom'
import { accumulateSizeRange } from './accumulate-size-range'
import { createResizeObserverSignal } from './resize-observer-singleton'
import { ranges$, sizeState$ } from './sizes'

import type { SizeRange } from '../interfaces'

export const HEADER_ROLE = 'header'
export const STICKY_HEADER_ROLE = 'sticky-header'
export const FOOTER_ROLE = 'footer'
export const STICKY_FOOTER_ROLE = 'sticky-footer'
export const TABLE_BODY_ROLE = 'table-body'
export const WINDOW_SCROLL_WRAPPER_ROLE = 'window-scroll-wrapper'
export const ROW_ROLE = 'row'

export const dataTableStructureEntries$ = createResizeObserverSignal(() => true)

function readBorderBoxBlockSize(entry: ResizeObserverEntry, element: HTMLElement) {
  const borderBoxSize = entry.borderBoxSize as ResizeObserverSize | ResizeObserverSize[] | undefined
  const size = Array.isArray(borderBoxSize) ? borderBoxSize[0] : borderBoxSize
  return size?.blockSize ?? element.getBoundingClientRect().height
}

/**
 * A hidden ancestor reports every element at zero size. Skipping those entries keeps the last real
 * sizes, so the table renders the same rows when the ancestor shows again. An element without layout,
 * as in jsdom, also has no client rects, so a zero size is required too.
 */
function isHiddenEntry(entry: ResizeObserverEntry, element: HTMLElement) {
  return entry.contentRect.width === 0 && entry.contentRect.height === 0 && element.getClientRects().length === 0
}

e.singletonSub(dataTableStructureEntries$, (entries) => {
  const { length } = entries

  const results: SizeRange[] = []
  const columnEntries: ResizeObserverEntry[] = []

  const scrollerElement = e.getValue(scrollerElement$)
  const customScrollParent = e.getValue(customScrollParent$)
  const customScrollParentWrapper = e.getValue(customScrollParentWrapper$)

  let pubPayload: Record<symbol, unknown> = {
    [scrollHeight$]: scrollerElement?.scrollHeight,
    [scrollWidth$]: scrollerElement?.scrollWidth,
  }

  for (let i = 0; i < length; i++) {
    const entry = entries[i]!
    const element = entry.target as HTMLDivElement
    if (!element.isConnected || isHiddenEntry(entry, element)) {
      continue
    }
    const elementRole = element.dataset.tableElementRole

    if (elementRole === HEADER_ROLE) {
      pubPayload = {
        ...pubPayload,
        [scrollableHeaderHeight$]: readBorderBoxBlockSize(entry, element),
      }
      continue
    }
    if (elementRole === STICKY_HEADER_ROLE) {
      pubPayload = {
        ...pubPayload,
        [stickyHeaderHeight$]: readBorderBoxBlockSize(entry, element),
      }
      continue
    }
    if (elementRole === FOOTER_ROLE) {
      pubPayload = {
        ...pubPayload,
        [scrollableFooterHeight$]: readBorderBoxBlockSize(entry, element),
      }
      continue
    }
    if (elementRole === STICKY_FOOTER_ROLE) {
      pubPayload = {
        ...pubPayload,
        [stickyFooterHeight$]: readBorderBoxBlockSize(entry, element),
      }
      continue
    }
    if (elementRole === WINDOW_SCROLL_WRAPPER_ROLE) {
      const theElementWindow = element.ownerDocument.defaultView
      if (theElementWindow !== null) {
        pubPayload = {
          ...pubPayload,
          [scrollHeight$]: entry.contentRect.height,
          [externalScrollerScrollTop$]: theElementWindow.scrollY,
          [externalScrollerViewportHeight$]: theElementWindow.innerHeight,
          [offsetTopInExternalScroller$]: element.getBoundingClientRect().top + theElementWindow.scrollY,
          [viewportWidth$]: element.clientWidth,
        }
      }
      continue
    }

    if (element === customScrollParent) {
      const parent = customScrollParent
      const wrapper = customScrollParentWrapper
      if (parent && wrapper) {
        pubPayload = {
          ...pubPayload,
          [scrollHeight$]: wrapper.getBoundingClientRect().height,
          [externalScrollerScrollTop$]: parent.scrollTop,
          [externalScrollerViewportHeight$]: parent.clientHeight,
          [offsetTopInExternalScroller$]: computeOffsetTopInScrollParent(wrapper, parent),
          [viewportWidth$]: wrapper.clientWidth,
        }
      }
      continue
    }

    if (element === scrollerElement) {
      pubPayload = {
        ...pubPayload,
        [scrollTop$]: element.scrollTop,
        [scrollHeight$]: element.scrollHeight,
        [scrollWidth$]: element.scrollWidth,
        [viewportHeight$]: entry.contentRect.height,
        [viewportWidth$]: element.clientWidth,
      }
      continue
    }

    if (element.dataset.columnKey !== undefined) {
      columnEntries.push(entry)
    }

    if (elementRole === ROW_ROLE && e.getValue(presentation$) === 'table') {
      accumulateSizeRange(results, element, readBorderBoxBlockSize(entry, element), e.getValue(sizeState$).sizeTree)
    }
  }

  if (columnEntries.length > 0) {
    pubPayload = {
      ...pubPayload,
      [columnEntries$]: columnEntries,
    }
  }

  if (results.length > 0) {
    pubPayload = {
      ...pubPayload,
      [ranges$]: results,
    }
  }

  e.pubIn(pubPayload)
})
