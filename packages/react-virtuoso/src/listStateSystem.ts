import { empty, findMaxKeyValue, rangesWithin } from './AATree'
import { rangeComparator, tupleComparator } from './comparators'
import { groupedListSystem } from './groupedListSystem'
import { getInitialTopMostItemIndexNumber, initialTopMostItemIndexSystem } from './initialTopMostItemIndexSystem'
import { propsReadySystem } from './propsReadySystem'
import { recalcSystem } from './recalcSystem'
import { scrollToIndexSystem } from './scrollToIndexSystem'
import { BOTTOM, TOP, sizeRangeSystem } from './sizeRangeSystem'
import { hasGroups, offsetOf, originalIndexFromItemIndex, rangesWithinOffsets, sizeSystem } from './sizeSystem'
import { stateFlagsSystem } from './stateFlagsSystem'
import * as u from './urx'

import type { Range } from './AATree'
import type { InitialTopMostItemIndexLocation } from './initialTopMostItemIndexSystem'
import type { Item, ListItem, ListRange } from './interfaces'
import type { Data, SizeState } from './sizeSystem'

export type ListItems = ListItem<unknown>[]
export interface ListState {
  bottom: number
  firstItemIndex: number
  items: ListItems
  /**
   * The `keepMountedIndices` items outside of `items`. They are separate, because the first and the last of `items`
   * determine the list spacing, the rendered range, and the start / end reached events.
   */
  keptItems: ListItems
  offsetBottom: number
  offsetTop: number
  top: number
  topItems: ListItems
  topListHeight: number
  totalCount: number
}

export type MinOverscanItemCount = number | { bottom: number; top: number }

function probeItemSet(index: number, sizes: SizeState, data: Data, totalCount: number) {
  if (hasGroups(sizes)) {
    // totalCount includes the group headers
    const itemCount = totalCount - sizes.groupIndices.length

    // all groups are empty - one header avoids the two-range group/item probe protocol
    if (itemCount <= 0) {
      return [{ index: sizes.groupIndices[0]!, offset: 0, size: 0 }]
    }

    const itemIndex = originalIndexFromItemIndex(Math.min(index, itemCount - 1), sizes)
    const groupIndex = findMaxKeyValue(sizes.groupOffsetTree, itemIndex)[0]

    return [
      { index: groupIndex, offset: 0, size: 0 },
      { data: data?.[0], index: itemIndex, offset: 0, size: 0 },
    ]
  }
  return [{ data: data?.[0], index, offset: 0, size: 0 }]
}

const EMPTY_LIST_STATE: ListState = {
  bottom: 0,
  firstItemIndex: 0,
  items: [] as ListItems,
  keptItems: [] as ListItems,
  offsetBottom: 0,
  offsetTop: 0,
  top: 0,
  topItems: [] as ListItems,
  topListHeight: 0,
  totalCount: 0,
}

function buildListState(
  items: Item<any>[],
  topItems: Item<any>[],
  totalCount: number,
  gap: number,
  sizes: SizeState,
  firstItemIndex: number
): ListState {
  const { lastIndex, lastOffset, lastSize } = sizes
  let offsetTop = 0
  let bottom = 0

  if (items.length > 0) {
    offsetTop = items[0]!.offset
    const lastItem = items[items.length - 1]!
    bottom = lastItem.offset + lastItem.size
  }

  const itemCount = totalCount - lastIndex
  const total = lastOffset + itemCount * lastSize + (itemCount - 1) * gap
  const top = offsetTop
  const offsetBottom = total - bottom

  return {
    bottom,
    firstItemIndex,
    items: transposeItems(items, sizes, firstItemIndex),
    keptItems: [],
    offsetBottom,
    offsetTop,
    top,
    topItems: transposeItems(topItems, sizes, firstItemIndex),
    topListHeight: topItems.reduce((height, item) => item.size + height, 0),
    totalCount,
  }
}

export function buildListStateFromItemCount(
  itemCount: number,
  initialTopMostItemIndex: InitialTopMostItemIndexLocation,
  sizes: SizeState,
  firstItemIndex: number,
  gap: number,
  data: readonly unknown[] | undefined
) {
  let includedGroupsCount = 0
  if (sizes.groupIndices.length > 0) {
    for (const index of sizes.groupIndices) {
      if (index - includedGroupsCount >= itemCount) {
        break
      }
      includedGroupsCount++
    }
  }

  const unadjustedCount = itemCount + includedGroupsCount
  const hasData = data !== undefined
  const dataLength = data?.length ?? 0
  const initialTopMostItemIndexNumber = getInitialTopMostItemIndexNumber(initialTopMostItemIndex, hasData ? dataLength : unadjustedCount)
  // when the data prop is set, items are read from it starting at initialTopMostItemIndexNumber,
  // so the count cannot exceed the items remaining after it - an explicitly empty data renders no items
  const adjustedCount = hasData ? Math.max(0, Math.min(unadjustedCount, dataLength - initialTopMostItemIndexNumber)) : unadjustedCount

  const items = Array.from({ length: adjustedCount }).map((_, index) => ({
    data: data?.[index + initialTopMostItemIndexNumber],
    index: index + initialTopMostItemIndexNumber,
    offset: 0,
    size: 0,
  }))
  return buildListState(items, [], adjustedCount, gap, sizes, firstItemIndex)
}

function transposeItems(items: Item<any>[], sizes: SizeState, firstItemIndex: number): ListItems {
  if (items.length === 0) {
    return []
  }

  if (!hasGroups(sizes)) {
    return items.map((item) => ({ ...item, index: item.index + firstItemIndex, originalIndex: item.index }))
  }

  const startIndex = items[0]!.index
  const endIndex = items[items.length - 1]!.index

  const transposedItems = [] as ListItems
  const groupRanges = rangesWithin(sizes.groupOffsetTree, startIndex, endIndex)
  let currentRange: Range<number> | undefined = undefined
  let currentGroupIndex = 0

  for (const item of items) {
    if (!currentRange || currentRange.end < item.index) {
      currentRange = groupRanges.shift()!
      currentGroupIndex = sizes.groupIndices.indexOf(currentRange.start)
    }

    let transposedItem: { groupIndex: number; index: number } | { index: number; type: 'group' }

    if (item.index === currentRange.start) {
      transposedItem = {
        index: currentGroupIndex,
        type: 'group' as const,
      }
    } else {
      transposedItem = {
        groupIndex: currentGroupIndex,
        index: item.index - (currentGroupIndex + 1) + firstItemIndex,
      }
    }

    transposedItems.push({
      ...transposedItem,
      data: item.data,
      offset: item.offset,
      originalIndex: item.index,
      size: item.size,
    })
  }

  return transposedItems
}

function normalizeIndices(indices: readonly number[] | undefined): readonly number[] {
  return [...new Set(indices)].filter((index) => Number.isInteger(index)).sort((a, b) => a - b)
}

function indicesComparator(prev: readonly number[] | undefined, next: readonly number[]) {
  return prev !== undefined && prev.length === next.length && prev.every((index, i) => index === next[i])
}

export function buildKeptItems(
  keptIndices: readonly number[],
  items: ListItems,
  minStartIndex: number,
  totalCount: number,
  gap: number,
  sizes: SizeState,
  firstItemIndex: number,
  data: Data
): ListItems {
  // before the first measurement there is no offset to put the items at
  if (keptIndices.length === 0 || hasGroups(sizes) || empty(sizes.sizeTree)) {
    return []
  }

  const renderedIndices = new Set(items.map((item) => item.index))
  const keptItems: ListItems = []
  for (const index of keptIndices) {
    const originalIndex = index - firstItemIndex
    if (originalIndex >= minStartIndex && originalIndex < totalCount && !renderedIndices.has(index)) {
      keptItems.push({
        data: data?.[originalIndex],
        index,
        offset: offsetOf(originalIndex, sizes.offsetTree, gap),
        originalIndex,
        size: findMaxKeyValue(sizes.sizeTree, originalIndex)[1]!,
      })
    }
  }
  return keptItems
}

function getMinOverscanItemCount(value: MinOverscanItemCount | undefined, end: typeof TOP | typeof BOTTOM) {
  if (value === undefined) {
    return 0
  }
  return typeof value === 'number' ? value : (value[end] ?? 0)
}

export const listStateSystem = u.system(
  ([
    { data, firstItemIndex, gap, sizes, totalCount },
    groupedListSystem,
    { listBoundary, topListHeight: rangeTopListHeight, visibleRange },
    { initialTopMostItemIndex, scrolledToInitialItem },
    { topListHeight },
    stateFlags,
    { didMount },
    { recalcInProgress },
  ]) => {
    const topItemsIndexes = u.statefulStream<number[]>([])
    const initialItemCount = u.statefulStream(0)
    // the initial items wait for their sizes only before anything is measured - a later size reset probes instead
    const sizesMeasured = u.statefulStreamFromEmitter(
      u.pipe(
        sizes,
        u.filter(({ sizeTree }) => !empty(sizeTree)),
        u.mapTo(true)
      ),
      false
    )
    const itemsRendered = u.stream<ListItems>()
    const minOverscanItemCount = u.statefulStream<MinOverscanItemCount>(0)
    const keepMountedIndices = u.statefulStream<readonly number[] | undefined>([])
    // the prop is usually an inline array, so a new reference with the same indices should not cause a re-render
    const keptIndices = u.statefulStreamFromEmitter(
      u.pipe(keepMountedIndices, u.map(normalizeIndices), u.distinctUntilChanged(indicesComparator)),
      [] as readonly number[]
    )

    u.connect(groupedListSystem.topItemsIndexes, topItemsIndexes)

    const listState = u.statefulStreamFromEmitter(
      u.pipe(
        u.combineLatest(
          didMount,
          recalcInProgress,
          u.duc(visibleRange, tupleComparator),
          u.duc(totalCount),
          u.duc(sizes),
          u.duc(initialTopMostItemIndex),
          scrolledToInitialItem,
          u.duc(topItemsIndexes),
          u.duc(firstItemIndex),
          u.duc(gap),
          u.duc(minOverscanItemCount),
          data,
          u.duc(initialItemCount),
          keptIndices
        ),
        u.filter(([mount, recalcInProgress, , totalCount, , , , , , , , data]) => {
          // When data length changes, it is synced to totalCount, both of which trigger a recalc separately.
          // Recalc should be skipped then, as the calculation expects both data and totalCount to be in sync.
          const dataChangeInProgress = data !== undefined && data.length !== totalCount
          return mount && !recalcInProgress && !dataChangeInProgress
        }),
        u.map(
          ([
            ,
            ,
            [startOffset, endOffset],
            totalCount,
            sizes,
            initialTopMostItemIndex,
            scrolledToInitialItem,
            topItemsIndexes,
            firstItemIndex,
            gap,
            minOverscanItemCountValue,
            data,
            initialItemCountValue,
            keptIndicesValue,
          ]) => {
            const sizesValue = sizes
            const { offsetTree, sizeTree } = sizesValue

            if (totalCount === 0) {
              return { ...EMPTY_LIST_STATE, totalCount }
            }

            const minStartIndex = topItemsIndexes.length > 0 ? topItemsIndexes[topItemsIndexes.length - 1]! + 1 : 0

            const withKeptItems = (state: ListState): ListState => ({
              ...state,
              firstItemIndex,
              keptItems: buildKeptItems(keptIndicesValue, state.items, minStartIndex, totalCount, gap, sizesValue, firstItemIndex, data),
            })

            // no container measruements yet
            if (startOffset === 0 && endOffset === 0) {
              if (initialItemCountValue === 0) {
                return withKeptItems({ ...EMPTY_LIST_STATE, totalCount })
              }
              return withKeptItems(
                buildListStateFromItemCount(initialItemCountValue, initialTopMostItemIndex, sizes, firstItemIndex, gap, data)
              )
            }

            if (empty(sizeTree)) {
              if (initialItemCountValue > 0 && !u.getValue(sizesMeasured)) {
                return null
              }
              const state = buildListState(
                probeItemSet(getInitialTopMostItemIndexNumber(initialTopMostItemIndex, totalCount), sizesValue, data, totalCount),
                [],
                totalCount,
                gap,
                sizesValue,
                firstItemIndex
              )
              return state
            }

            const topItems = [] as Item<any>[]

            if (topItemsIndexes.length > 0) {
              const startIndex = topItemsIndexes[0]!
              const endIndex = topItemsIndexes[topItemsIndexes.length - 1]!
              let offset = 0
              for (const range of rangesWithin(sizeTree, startIndex, endIndex)) {
                const size = range.value
                const rangeStartIndex = Math.max(range.start, startIndex)
                const rangeEndIndex = Math.min(range.end, endIndex)
                for (let i = rangeStartIndex; i <= rangeEndIndex; i++) {
                  topItems.push({ data: data?.[i], index: i, offset, size })
                  offset += size
                }
              }
            }

            // If the list hasn't scrolled to the initial item because the initial item was set,
            // render empty list.
            //
            // This is a condition to be evaluated after the probe check cycle, do not merge
            // with the totalCount check above
            if (!scrolledToInitialItem) {
              return withKeptItems(buildListState([], topItems, totalCount, gap, sizesValue, firstItemIndex))
            }

            const offsetPointRanges = rangesWithinOffsets(offsetTree, startOffset, endOffset, minStartIndex)
            if (offsetPointRanges.length === 0) {
              return null
            }

            const maxIndex = totalCount - 1

            const items = u.tap([] as Item<any>[], (result) => {
              for (const range of offsetPointRanges) {
                const point = range.value
                let offset = point.offset
                let rangeStartIndex = range.start
                const size = point.size

                if (point.offset < startOffset) {
                  rangeStartIndex += Math.floor((startOffset - point.offset + gap) / (size + gap))
                  const itemCount = rangeStartIndex - range.start
                  offset += itemCount * size + itemCount * gap
                }

                if (rangeStartIndex < minStartIndex) {
                  offset += (minStartIndex - rangeStartIndex) * size
                  rangeStartIndex = minStartIndex
                }

                const endIndex = Math.min(range.end, maxIndex)

                for (let i = rangeStartIndex; i <= endIndex; i++) {
                  if (offset >= endOffset) {
                    break
                  }

                  result.push({ data: data?.[i], index: i, offset, size })
                  offset += size + gap
                }
              }
            })

            // Extend items by minOverscanItemCount at the top and bottom
            const topOverscanCount = getMinOverscanItemCount(minOverscanItemCountValue, TOP)
            const bottomOverscanCount = getMinOverscanItemCount(minOverscanItemCountValue, BOTTOM)

            if (items.length > 0 && (topOverscanCount > 0 || bottomOverscanCount > 0)) {
              const firstItem = items[0]!
              const lastItem = items[items.length - 1]!

              // Prepend items before the first rendered item
              if (topOverscanCount > 0 && firstItem.index > minStartIndex) {
                const prependCount = Math.min(topOverscanCount, firstItem.index - minStartIndex)
                const prependItems: Item<any>[] = []
                let offset = firstItem.offset
                for (let i = firstItem.index - 1; i >= firstItem.index - prependCount; i--) {
                  const ranges = rangesWithin(sizeTree, i, i)
                  const size = ranges[0]?.value ?? firstItem.size
                  offset -= size + gap
                  prependItems.unshift({ data: data?.[i], index: i, offset, size })
                }
                items.unshift(...prependItems)
              }

              // Append items after the last rendered item
              if (bottomOverscanCount > 0 && lastItem.index < maxIndex) {
                const appendCount = Math.min(bottomOverscanCount, maxIndex - lastItem.index)
                let offset = lastItem.offset + lastItem.size + gap
                for (let i = lastItem.index + 1; i <= lastItem.index + appendCount; i++) {
                  const ranges = rangesWithin(sizeTree, i, i)
                  const size = ranges[0]?.value ?? lastItem.size
                  items.push({ data: data?.[i], index: i, offset, size })
                  offset += size + gap
                }
              }
            }

            return withKeptItems(buildListState(items, topItems, totalCount, gap, sizesValue, firstItemIndex))
          }
        ),
        //@ts-expect-error filter needs to be fixed
        u.filter((value) => value !== null),
        u.distinctUntilChanged()
      ),
      EMPTY_LIST_STATE
    )

    u.connect(
      u.pipe(
        data,
        u.filter(u.isDefined),
        u.map((data) => data?.length)
      ),
      totalCount
    )

    u.connect(
      u.pipe(
        listState,
        u.map((value) => value.topListHeight)
      ),
      topListHeight
    )
    u.connect(topListHeight, rangeTopListHeight)

    u.connect(
      u.pipe(
        listState,
        u.map((state) => [state.top, state.bottom])
      ),
      listBoundary
    )

    u.connect(
      u.pipe(
        listState,
        u.map((state) => state.items)
      ),
      itemsRendered
    )

    const endReached = u.streamFromEmitter(
      u.pipe(
        listState,
        u.filter(({ items }) => items.length > 0),
        u.withLatestFrom(totalCount, data),
        u.filter(([{ items }, totalCount]) => items[items.length - 1]!.originalIndex === totalCount - 1),
        u.map(([{ items }, totalCount, data]) => {
          // the internal index counts the group headers - the callback expects the last item index
          const lastItem = items[items.length - 1]!
          const groupCount = lastItem.type === 'group' ? lastItem.index + 1 : (lastItem.groupIndex ?? -1) + 1
          return [totalCount - 1 - groupCount, data] as [number, unknown[]]
        }),
        u.distinctUntilChanged(tupleComparator),
        // when every group is empty, only headers render and there is no item index to report.
        // Filter after the distinct check, so that the same index fires again once an item returns.
        u.filter(([index]) => index >= 0),
        u.map(([count]) => count)
      )
    )

    const startReached = u.streamFromEmitter(
      u.pipe(
        listState,
        u.throttleTime(200),
        u.filter(({ items, topItems }) => {
          return items.length > 0 && items[0]!.originalIndex === topItems.length
        }),
        u.map(({ items }) => items[0]!.index),
        u.distinctUntilChanged()
      )
    )

    const rangeChanged = u.streamFromEmitter(
      u.pipe(
        listState,
        u.filter(({ items }) => items.length > 0),
        // oxlint-disable-next-line array-callback-return -- callback always returns after trimming group sentinels
        u.map(({ items }) => {
          let startIndex = 0
          let endIndex = items.length - 1

          while (items[startIndex]!.type === 'group' && startIndex < endIndex) {
            startIndex++
          }

          while (items[endIndex]!.type === 'group' && endIndex > startIndex) {
            endIndex--
          }

          const range: ListRange = {
            endIndex: items[endIndex]!.index,
            startIndex: items[startIndex]!.index,
          }

          return range
        }),
        u.distinctUntilChanged(rangeComparator)
      )
    )

    return {
      endReached,
      initialItemCount,
      itemsRendered,
      keepMountedIndices,
      keptIndices,
      listState,
      minOverscanItemCount,
      rangeChanged,
      startReached,
      topItemsIndexes,
      ...stateFlags,
    }
  },
  u.tup(
    sizeSystem,
    groupedListSystem,
    sizeRangeSystem,
    initialTopMostItemIndexSystem,
    scrollToIndexSystem,
    stateFlagsSystem,
    propsReadySystem,
    recalcSystem
  ),
  { singleton: true }
)
