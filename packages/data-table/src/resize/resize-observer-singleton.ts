import { useCallback, useRef } from 'react'

import { e, map, Resource, Stream } from '@virtuoso.dev/reactive-engine-core'
import { useCellValue } from '@virtuoso.dev/reactive-engine-react'

const rootResizeObserverSignal$ = Stream<ResizeObserverEntry[]>()

type OwnerWindow = typeof globalThis & Window

/**
 * Routes each element to a ResizeObserver from the element's own window. A table rendered through a portal
 * into another window (window.open) is not measured while the opener is in the background if it uses the
 * opener's observer.
 */
export interface WindowResizeObserver {
  observe(target: Element, options?: ResizeObserverOptions): void
  unobserve(target: Element): void
}

export const resizeObserverSingleton$ = Resource((engine): WindowResizeObserver | null => {
  if (typeof ResizeObserver === 'undefined') {
    return null
  }
  const byWindow = new WeakMap<Window, ResizeObserver>()
  const observerFor = (target: Element) => {
    const theWindow = (target.ownerDocument.defaultView ?? window) as OwnerWindow
    let observer = byWindow.get(theWindow)
    if (!observer && theWindow.ResizeObserver !== undefined) {
      observer = new theWindow.ResizeObserver((entries) => {
        engine.pub(rootResizeObserverSignal$, entries)
      })
      byWindow.set(theWindow, observer)
    }
    return observer
  }
  // Created up front so that the delivery order in the rendering window stays the same.
  observerFor(document.documentElement)
  return {
    observe: (target, options) => observerFor(target)?.observe(target, options),
    unobserve: (target) => observerFor(target)?.unobserve(target),
  }
})

export function createResizeObserverSignal(filterFn: (entry: ResizeObserverEntry) => boolean) {
  const signal$ = Stream<ResizeObserverEntry[]>()
  e.link(
    e.pipe(
      rootResizeObserverSignal$,
      map((entries) => {
        return entries.filter(filterFn)
      })
    ),
    signal$
  )
  return signal$
}

export function useResizeObserver(box: ResizeObserverBoxOptions = 'border-box') {
  const observer = useCellValue(resizeObserverSingleton$)
  const elRef = useRef<HTMLElement | null>(null)

  return useCallback(
    (el: HTMLElement | null) => {
      if (el) {
        elRef.current = el
        observer?.observe(el, { box })
      } else if (elRef.current) {
        observer?.unobserve(elRef.current)
        elRef.current = null
      }
    },
    [observer, box]
  )
}
