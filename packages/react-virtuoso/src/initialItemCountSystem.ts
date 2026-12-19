import { initialTopMostItemIndexSystem } from './initialTopMostItemIndexSystem'
import { buildListStateFromItemCount, listStateSystem } from './listStateSystem'
import { propsReadySystem } from './propsReadySystem'
import { sizeSystem } from './sizeSystem'
import * as u from './urx'

export const initialItemCountSystem = u.system(
  ([{ data, firstItemIndex, gap, sizes, totalCount }, { initialTopMostItemIndex }, { initialItemCount, listState }, { didMount }]) => {
    // undefined until the total count is set - unlike statefulTotalCount, which starts at 0
    const knownTotalCount = u.statefulStreamFromEmitter<number | undefined>(totalCount, undefined)

    u.connect(
      u.pipe(
        didMount,
        u.withLatestFrom(initialItemCount),
        u.filter(([, count]) => count !== 0),
        u.withLatestFrom(initialTopMostItemIndex, sizes, firstItemIndex, gap, data, knownTotalCount),
        u.map(([[, count], initialTopMostItemIndexValue, sizes, firstItemIndex, gap, data, totalCount]) => {
          return buildListStateFromItemCount(count, initialTopMostItemIndexValue, sizes, firstItemIndex, gap, data, totalCount)
        })
      ),
      listState
    )
    return {}
  },
  u.tup(sizeSystem, initialTopMostItemIndexSystem, listStateSystem, propsReadySystem),
  { singleton: true }
)
