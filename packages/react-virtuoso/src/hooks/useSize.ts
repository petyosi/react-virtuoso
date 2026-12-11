import React from 'react'

import { ownerWindow } from '../utils/ownerWindow'

import type { OwnerWindow } from '../utils/ownerWindow'

export type CallbackRefParam = HTMLElement | null

export default function useSize(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  return useSizeWithElRef(callback, enabled, skipAnimationFrame).callbackRef
}

export function useSizeWithElRef(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  const ref = React.useRef<CallbackRefParam>(null)

  const getObserver = React.useMemo(() => {
    const byWindow = new WeakMap<Window, ResizeObserver>()
    const get = (theWindow: OwnerWindow) => {
      let observer = byWindow.get(theWindow)
      if (!observer && theWindow.ResizeObserver !== undefined) {
        observer = new theWindow.ResizeObserver(([entry]) => {
          const element = entry!.target as HTMLElement
          const measure = () => {
            if (element.offsetParent !== null) {
              callback(element)
            }
          }
          if (skipAnimationFrame) {
            measure()
          } else {
            theWindow.requestAnimationFrame(measure)
          }
        })
        byWindow.set(theWindow, observer)
      }
      return observer
    }

    // ResizeObserver delivers to observers in creation order. Creating the rendering window's observer here,
    // in hook order, keeps that order for regular lists. Observers for other windows are created when
    // their element attaches, so a list in a popup gets the attach order instead.
    if (typeof window !== 'undefined') {
      get(window)
    }
    return (element: HTMLElement) => get(ownerWindow(element))
  }, [callback, skipAnimationFrame])

  const callbackRef = (element: CallbackRefParam) => {
    if (ref.current) {
      getObserver(ref.current)?.unobserve(ref.current)
    }
    ref.current = enabled ? element : null
    if (ref.current) {
      getObserver(ref.current)?.observe(ref.current)
    }
  }

  return { callbackRef, ref }
}
