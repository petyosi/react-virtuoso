import React from 'react'

import { getCSSZoom, scaleForZoom } from '../utils/correctItemSize'
import { isRtl } from '../utils/horizontalScroll'
import { ownerWindow } from '../utils/ownerWindow'
import useIsomorphicLayoutEffect from './useIsomorphicLayoutEffect'
import { useSizeWithElRef } from './useSize'

import type { WindowViewportInfo } from '../interfaces'

export default function useWindowViewportRectRef(
  callback: (info: WindowViewportInfo) => void,
  customScrollParent: HTMLElement | undefined,
  skipAnimationFrame: boolean,
  horizontalDirection = false
) {
  const viewportInfo = React.useRef<null | WindowViewportInfo>(null)
  // A queued resize may still hold the callback from before a parent or axis change.
  const layout = React.useRef({ customScrollParent, horizontalDirection })

  useIsomorphicLayoutEffect(() => {
    layout.current = { customScrollParent, horizontalDirection }
  }, [customScrollParent, horizontalDirection])

  const calculateInfo = React.useCallback(
    (element: HTMLElement | null) => {
      if (!element?.offsetParent) {
        return
      }
      // Rects are scaled by CSS zoom, scroll positions are not. The sizes are reported in the list's pixels,
      // offsetTop in the scroll container's pixels.
      const rect = element.getBoundingClientRect()
      const listZoom = getCSSZoom(element)
      const { customScrollParent, horizontalDirection } = layout.current
      const theWindow = customScrollParent ? ownerWindow(customScrollParent) : element.ownerDocument.defaultView
      if (!theWindow) {
        return
      }
      const parentRect = customScrollParent?.getBoundingClientRect()
      const scrollerZoom = getCSSZoom(customScrollParent)

      // The list system uses height and top for both axes. Measure from the
      // inline start in horizontal mode, including a right-origin RTL scroller.
      let delta: number, scroll: number, viewportSize: number
      if (horizontalDirection) {
        const rtl = isRtl(customScrollParent ?? theWindow)
        delta = rtl ? (parentRect?.right ?? theWindow.innerWidth) - rect.right : rect.left - (parentRect?.left ?? 0)
        const left = customScrollParent?.scrollLeft ?? theWindow.scrollX
        scroll = rtl ? -left : left
        viewportSize = parentRect?.width ?? theWindow.innerWidth
      } else {
        delta = rect.top - (parentRect?.top ?? 0)
        scroll = customScrollParent?.scrollTop ?? theWindow.scrollY
        viewportSize = parentRect?.height ?? theWindow.innerHeight
      }

      viewportInfo.current = {
        listHeight: scaleForZoom(horizontalDirection ? rect.width : rect.height, 1 / listZoom),
        offsetTop: scaleForZoom(delta, 1 / scrollerZoom) + scroll,
        visibleHeight: scaleForZoom(viewportSize - Math.max(0, delta), 1 / listZoom),
        visibleWidth: scaleForZoom(rect.width, 1 / listZoom),
        zoomRatio: scrollerZoom / listZoom,
      }

      callback(viewportInfo.current)
    },
    // A new identity on parent or axis change makes useSize measure again.
    // oxlint-disable-next-line exhaustive-deps
    [callback, customScrollParent, horizontalDirection]
  )

  const { callbackRef, ref } = useSizeWithElRef(calculateInfo, true, skipAnimationFrame)

  const scrollAndResizeEventHandler = React.useCallback(() => {
    calculateInfo(ref.current)
  }, [calculateInfo, ref])

  React.useEffect(() => {
    if (customScrollParent) {
      customScrollParent.addEventListener('scroll', scrollAndResizeEventHandler)
      const theWindow = ownerWindow(customScrollParent)
      let frame = 0
      const observer = new theWindow.ResizeObserver(() => {
        frame = theWindow.requestAnimationFrame(scrollAndResizeEventHandler)
      })
      observer.observe(customScrollParent)
      return () => {
        customScrollParent.removeEventListener('scroll', scrollAndResizeEventHandler)
        observer.disconnect()
        theWindow.cancelAnimationFrame(frame)
      }
    }

    const theElementWindow = ref.current?.ownerDocument.defaultView

    theElementWindow?.addEventListener('scroll', scrollAndResizeEventHandler)
    theElementWindow?.addEventListener('resize', scrollAndResizeEventHandler)
    return () => {
      theElementWindow?.removeEventListener('scroll', scrollAndResizeEventHandler)
      theElementWindow?.removeEventListener('resize', scrollAndResizeEventHandler)
    }
  }, [scrollAndResizeEventHandler, customScrollParent, ref])

  return callbackRef
}
