import { alignToBottomSystem } from './alignToBottomSystem'
import { contextSystem } from './contextSystem'
import { domIOSystem } from './domIOSystem'
import { followOutputSystem } from './followOutputSystem'
import { groupedListSystem } from './groupedListSystem'
import { initialItemCountSystem } from './initialItemCountSystem'
import { initialScrollTopSystem } from './initialScrollTopSystem'
import { initialTopMostItemIndexSystem } from './initialTopMostItemIndexSystem'
import { listStateSystem } from './listStateSystem'
import { loggerSystem } from './loggerSystem'
import { propsReadySystem } from './propsReadySystem'
import { scrollIntoViewSystem } from './scrollIntoViewSystem'
import { scrollSeekSystem } from './scrollSeekSystem'
import { scrollToIndexSystem } from './scrollToIndexSystem'
import { sizeRangeSystem } from './sizeRangeSystem'
import { sizeSystem } from './sizeSystem'
import { stateLoadSystem } from './stateLoadSystem'
import { topItemCountSystem } from './topItemCountSystem'
import { totalListHeightSystem } from './totalListHeightSystem'
import { upwardScrollFixSystem } from './upwardScrollFixSystem'
import * as u from './urx'
import { windowScrollerSystem } from './windowScrollerSystem'

const featureGroup1System = u.system(
  ([
    sizeRange,
    initialItemCount,
    propsReady,
    scrollSeek,
    totalListHeight,
    initialScrollTopSystem,
    alignToBottom,
    windowScroller,
    scrollIntoView,
    logger,
    context,
  ]) => {
    return {
      ...sizeRange,
      ...initialItemCount,
      ...propsReady,
      ...scrollSeek,
      ...totalListHeight,
      ...initialScrollTopSystem,
      ...alignToBottom,
      ...windowScroller,
      ...scrollIntoView,
      ...logger,
      ...context,
    }
  },
  u.tup(
    sizeRangeSystem,
    initialItemCountSystem,
    propsReadySystem,
    scrollSeekSystem,
    totalListHeightSystem,
    initialScrollTopSystem,
    alignToBottomSystem,
    windowScrollerSystem,
    scrollIntoViewSystem,
    loggerSystem,
    contextSystem
  )
)

export const listSystem = u.system(
  ([
    {
      data,
      defaultItemSize,
      firstItemIndex,
      fixedItemSize,
      fixedGroupSize,
      gap,
      groupIndices,
      heightEstimates,
      itemSize,
      sizeRanges,
      sizes,
      statefulTotalCount,
      totalCount,
      trackItemSizes,
    },
    { initialItemFinalLocationReached, initialTopMostItemIndex, scrolledToInitialItem },
    domIO,
    stateLoad,
    followOutput,
    listStateSystemOutput,
    { scrollToIndex },
    _,
    { topItemCount },
    { groupCounts },
    featureGroup1,
  ]) => {
    const { keepMountedIndices, keptIndices, listState, minOverscanItemCount, topItemsIndexes, rangeChanged, ...flags } =
      listStateSystemOutput
    u.connect(rangeChanged, featureGroup1.scrollSeekRangeChanged)
    u.subscribe(initialItemFinalLocationReached, (reached) => {
      const location = u.getValue(initialTopMostItemIndex)
      if (reached && typeof location === 'object' && location.behavior === 'smooth' && u.getValue(flags.isScrolling)) {
        // The smooth scroll timeout can fire mid-animation. Wait for idle so the last
        // velocity sample becomes the baseline without triggering scroll seek.
        u.handleNext(
          u.pipe(
            flags.isScrolling,
            u.filter((scrolling) => !scrolling)
          ),
          () => {
            u.publish(featureGroup1.scrollSeekInitialLocationReached, true)
          }
        )
      } else {
        u.publish(featureGroup1.scrollSeekInitialLocationReached, reached)
      }
    })
    u.connect(
      u.pipe(
        u.combineLatest(featureGroup1.windowViewportRect, domIO.headerHeight, domIO.fixedHeaderHeight),
        // Keep a measurement range active when a window-scrolling list starts below the viewport.
        // One content pixel beyond the headers is enough to render the probe item and estimate the full list height.
        u.map(([viewport, headerHeight, fixedHeaderHeight]) => Math.max(headerHeight + fixedHeaderHeight + 1, viewport.visibleHeight))
      ),
      domIO.viewportHeight
    )

    return {
      data,
      defaultItemHeight: defaultItemSize,
      firstItemIndex,
      fixedItemHeight: fixedItemSize,
      fixedGroupHeight: fixedGroupSize,
      gap,
      groupCounts,
      heightEstimates,
      initialItemFinalLocationReached,
      initialTopMostItemIndex,
      scrolledToInitialItem,
      sizeRanges,
      topItemCount,
      topItemsIndexes,
      // input
      totalCount,
      ...followOutput,

      groupIndices,
      itemSize,
      keepMountedIndices,
      keptIndices,
      listState,
      minOverscanItemCount,
      scrollToIndex,
      // output
      statefulTotalCount,
      trackItemSizes,

      // exported from stateFlagsSystem
      rangeChanged,
      ...flags,
      // the bag of IO from featureGroup1System
      ...featureGroup1,
      ...domIO,
      sizes,
      ...stateLoad,
    }
  },
  u.tup(
    sizeSystem,
    initialTopMostItemIndexSystem,
    domIOSystem,
    stateLoadSystem,
    followOutputSystem,
    listStateSystem,
    scrollToIndexSystem,
    upwardScrollFixSystem,
    topItemCountSystem,
    groupedListSystem,
    featureGroup1System
  )
)
