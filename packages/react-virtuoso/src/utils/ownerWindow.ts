export type OwnerWindow = typeof globalThis & Window

// A list rendered through a portal into another window (window.open) must observe and schedule frames
// with that window's APIs. The opener's are throttled while it is in the background.
export function ownerWindow(element: Element): OwnerWindow {
  return (element.ownerDocument.defaultView ?? window) as OwnerWindow
}

export function requestFrame(target: null | undefined | Window, callback: FrameRequestCallback) {
  return target ? target.requestAnimationFrame(callback) : requestAnimationFrame(callback)
}

export function windowOf(target: Element | Window): null | Window {
  return 'self' in target ? target : target.ownerDocument.defaultView
}
