import { requestFrame } from './ownerWindow'

export function skipFrames(frameCount: number, callback: () => void, target: null | undefined | Window = null) {
  if (frameCount === 0) {
    callback()
  } else {
    requestFrame(target, () => {
      skipFrames(frameCount - 1, callback, target)
    })
  }
}
