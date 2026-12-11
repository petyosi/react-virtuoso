import { domIOSystem, withScrollerWindow } from './domIOSystem'
import { listStateSystem } from './listStateSystem'
import { propsReadySystem } from './propsReadySystem'
import * as u from './urx'
import { requestFrame } from './utils/ownerWindow'

export const initialScrollTopSystem = u.system(
  ([{ didMount }, { scrollerWindow, scrollTo }, { listState }]) => {
    const initialScrollTop = u.statefulStream(0)

    u.subscribe(
      u.pipe(
        didMount,
        u.withLatestFrom(initialScrollTop),
        u.filter(([, offset]) => offset !== 0),
        u.map(([, offset]) => ({ top: offset }))
      ),
      (location) => {
        u.handleNext(
          u.pipe(
            listState,
            u.skip(1),
            u.filter((state) => state.items.length > 1)
          ),
          () => {
            withScrollerWindow(scrollerWindow, (target) => {
              requestFrame(target, () => {
                u.publish(scrollTo, location)
              })
            })
          }
        )
      }
    )

    return {
      initialScrollTop,
    }
  },
  u.tup(propsReadySystem, domIOSystem, listStateSystem),
  { singleton: true }
)
