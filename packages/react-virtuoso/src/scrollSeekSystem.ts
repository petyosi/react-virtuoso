import { stateFlagsSystem } from './stateFlagsSystem'
import * as u from './urx'

import type { ListRange, ScrollSeekConfiguration } from './interfaces'

export const scrollSeekSystem = u.system(
  ([{ scrollVelocity }]) => {
    const isSeeking = u.statefulStream(false)
    const rangeChanged = u.stream<ListRange>()
    const scrollSeekConfiguration = u.statefulStream<false | ScrollSeekConfiguration | undefined>(false)
    // false while the list scrolls to its initial location, which is not a fast scroll
    const initialLocationReached = u.statefulStream(true)

    u.connect(
      u.pipe(
        u.merge(
          u.pipe(
            scrollVelocity,
            u.withLatestFrom(scrollSeekConfiguration, isSeeking, rangeChanged, initialLocationReached),
            u.filter(([_, config, , , initialLocationReached]) => config !== false && config !== undefined && initialLocationReached),
            u.map(([speed, config, isSeeking, range]) => {
              const { enter, exit } = config as ScrollSeekConfiguration
              if (isSeeking) {
                if (exit(speed, range)) {
                  return false
                }
              } else {
                if (enter(speed, range)) {
                  return true
                }
              }
              return isSeeking
            })
          ),
          u.pipe(
            scrollSeekConfiguration,
            u.filter((config) => config === false || config === undefined),
            u.mapTo(false)
          )
        ),
        u.distinctUntilChanged()
      ),
      isSeeking
    )

    u.subscribe(
      u.pipe(u.combineLatest(isSeeking, scrollVelocity, rangeChanged), u.withLatestFrom(scrollSeekConfiguration)),
      ([[isSeeking, velocity, range], config]) => {
        if (isSeeking && config !== false && config !== undefined && config.change) {
          config.change(velocity, range)
        }
      }
    )

    return {
      isSeeking,
      scrollSeekConfiguration,
      scrollSeekInitialLocationReached: initialLocationReached,
      scrollSeekRangeChanged: rangeChanged,
      scrollVelocity,
    }
  },
  u.tup(stateFlagsSystem),
  { singleton: true }
)
