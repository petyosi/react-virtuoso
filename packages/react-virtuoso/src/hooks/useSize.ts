import React from 'react'

import { ownerWindow } from '../utils/ownerWindow'
import useIsomorphicLayoutEffect from './useIsomorphicLayoutEffect'

import type { OwnerWindow } from '../utils/ownerWindow'

export type CallbackRefParam = HTMLElement | null

interface QueuedMeasurement {
  frame: number
  measure: () => void
  theWindow: Window
}

function cancelFrame(queued: null | QueuedMeasurement) {
  queued?.theWindow.cancelAnimationFrame(queued.frame)
}

function queueMeasurement(queued: React.RefObject<null | QueuedMeasurement>, theWindow: Window, measure: () => void) {
  cancelFrame(queued.current)
  const frame = theWindow.requestAnimationFrame(() => {
    queued.current = null
    measure()
  })
  queued.current = { frame, measure, theWindow }
}

export default function useSize(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  return useSizeWithElRef(callback, enabled, skipAnimationFrame).callbackRef
}

export function useSizeWithElRef(callback: (e: HTMLElement) => void, enabled: boolean, skipAnimationFrame: boolean) {
  const ref = React.useRef<CallbackRefParam>(null)
  const queued = React.useRef<null | QueuedMeasurement>(null)

  // Every render attaches the ref again, so a frame must outlive a detached ref. Only the cleanup cancels it.
  useIsomorphicLayoutEffect(() => {
    // Strict Mode in React 18 replays effects without attaching refs, so nothing else would measure the element.
    if (queued.current) {
      queueMeasurement(queued, queued.current.theWindow, queued.current.measure)
    }
    return () => {
      cancelFrame(queued.current)
    }
  }, [])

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
            queueMeasurement(queued, theWindow, measure)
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
