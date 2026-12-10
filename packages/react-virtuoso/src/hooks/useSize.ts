import React from 'react'

export type CallbackRefParam = HTMLElement | null

export default function useSize(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  return useSizeWithElRef(callback, enabled, skipAnimationFrame).callbackRef
}

export function useSizeWithElRef(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  const ref = React.useRef<CallbackRefParam>(null)

  const getObserver = React.useMemo(() => {
    const createObserver = (ownerWindow: Window & typeof globalThis) =>
      new ownerWindow.ResizeObserver(([entry]) => {
        const element = entry!.target as HTMLElement
        const measure = () => {
          if (element.offsetParent !== null) {
            callback(element)
          }
        }
        if (skipAnimationFrame) {
          measure()
        } else {
          ownerWindow.requestAnimationFrame(measure)
        }
      })

    const byWindow = new WeakMap<Window, ResizeObserver>()
    const get = (ownerWindow: Window & typeof globalThis) => {
      let observer = byWindow.get(ownerWindow)
      if (!observer && ownerWindow.ResizeObserver !== undefined) {
        observer = createObserver(ownerWindow)
        byWindow.set(ownerWindow, observer)
      }
      return observer
    }

    // Preserve observer delivery order for lists in the rendering window.
    if (typeof window !== 'undefined') {
      get(window)
    }
    return get
  }, [callback, skipAnimationFrame])

  let observer: ResizeObserver | undefined
  const callbackRef = (element: CallbackRefParam) => {
    if (ref.current) {
      observer?.unobserve(ref.current)
    }
    ref.current = enabled ? element : null
    if (enabled && element) {
      observer = getObserver(element.ownerDocument.defaultView ?? window)
      observer?.observe(element)
    }
  }

  return { callbackRef, ref }
}
