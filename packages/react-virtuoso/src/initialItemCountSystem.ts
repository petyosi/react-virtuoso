import { initialTopMostItemIndexSystem } from './initialTopMostItemIndexSystem'
import { buildKeptItems, buildListStateFromItemCount, listStateSystem } from './listStateSystem'
import { propsReadySystem } from './propsReadySystem'
import { sizeSystem } from './sizeSystem'
import * as u from './urx'

export const initialItemCountSystem = u.system(
  ([
    { data, firstItemIndex, gap, sizes, totalCount },
    { initialTopMostItemIndex },
    { initialItemCount, keptIndices, listState, topItemsIndexes },
    { didMount },
  ]) => {
    // the initial items render even if `totalCount` is not set
    const knownTotalCount = u.statefulStreamFromEmitter(totalCount, 0)

    u.connect(
      u.pipe(
        didMount,
        u.withLatestFrom(initialItemCount),
        u.filter(([, count]) => count !== 0),
        u.withLatestFrom(initialTopMostItemIndex, sizes, firstItemIndex, gap, data),
        u.withLatestFrom(keptIndices, topItemsIndexes, knownTotalCount),
        u.map(([[[, count], initialTopMostItemIndexValue, sizes, firstItemIndex, gap, data], keptIndices, topItemsIndexes, totalCount]) => {
          const state = buildListStateFromItemCount(count, initialTopMostItemIndexValue, sizes, firstItemIndex, gap, data)
          const minStartIndex = topItemsIndexes.length > 0 ? topItemsIndexes[topItemsIndexes.length - 1]! + 1 : 0
          return {
            ...state,
            keptItems: buildKeptItems(keptIndices, state.items, minStartIndex, totalCount, gap, sizes, firstItemIndex, data),
          }
        })
      ),
      listState
    )
    return {}
  },
  u.tup(sizeSystem, initialTopMostItemIndexSystem, listStateSystem, propsReadySystem),
  { singleton: true }
)
