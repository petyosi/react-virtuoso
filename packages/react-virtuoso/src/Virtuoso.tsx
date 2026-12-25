import React from 'react'

import useChangedListContentsSizes from './hooks/useChangedChildSizes'
import useIsomorphicLayoutEffect from './hooks/useIsomorphicLayoutEffect'
import useScrollTop from './hooks/useScrollTop'
import useSize from './hooks/useSize'
import useWindowViewportRectRef from './hooks/useWindowViewportRect'
import { listSystem } from './listSystem'
import { systemToComponent } from './react-urx'
import * as u from './urx'
import { VirtuosoMockContext } from './utils/context'
import { correctItemSize } from './utils/correctItemSize'
import { windowOf } from './utils/ownerWindow'
import { positionStickyCssValue } from './utils/positionStickyCssValue'

import type { GroupedVirtuosoHandle, GroupedVirtuosoProps, VirtuosoHandle, VirtuosoProps } from './component-interfaces/Virtuoso'
import type { Components, ComputeItemKey, ContextProp, GroupContent, GroupItemContent, ItemContent, ListRootProps } from './interfaces'

export function identity<T>(value: T) {
  return value
}

const listComponentPropsSystem = /*#__PURE__*/ u.system(() => {
  const itemContent = u.statefulStream<GroupItemContent<any, any> | ItemContent<any, any>>((index: number) => `Item ${index}`)
  const groupContent = u.statefulStream<GroupContent<any>>((index: number) => `Group ${index}`)
  const components = u.statefulStream<Components<any>>({})
  const computeItemKey = u.statefulStream<ComputeItemKey<any, any>>(identity)
  const HeaderFooterTag = u.statefulStream('div')
  const scrollerRef = u.statefulStream<(ref: HTMLElement | null | Window) => void>(u.noop)

  const distinctProp = <K extends keyof Components<any>>(propName: K, defaultValue: 'div' | Components<any>[K] | null = null) => {
    return u.statefulStreamFromEmitter(
      u.pipe(
        components,
        u.map((components) => components[propName]),
        u.distinctUntilChanged()
      ),
      defaultValue
    )
  }

  return {
    components,
    computeItemKey,
    EmptyPlaceholder: distinctProp('EmptyPlaceholder'),
    FooterComponent: distinctProp('Footer'),
    GroupComponent: distinctProp('Group', 'div'),
    groupContent,
    HeaderComponent: distinctProp('Header'),
    HeaderFooterTag,
    ItemComponent: distinctProp('Item', 'div'),
    itemContent,
    ListComponent: distinctProp('List', 'div'),
    ScrollerComponent: distinctProp('Scroller', 'div'),
    scrollerRef,
    ScrollSeekPlaceholder: distinctProp('ScrollSeekPlaceholder'),
    TopItemListComponent: distinctProp('TopItemList'),
  }
})

const combinedSystem = /*#__PURE__*/ u.system(
  ([listSystem, propsSystem]) => {
    return { ...listSystem, ...propsSystem }
  },
  u.tup(listSystem, listComponentPropsSystem)
)

const DefaultScrollSeekPlaceholder = ({ height }: { height: number }) => <div style={{ height }} />

const GROUP_STYLE = { overflowAnchor: 'none', position: positionStickyCssValue(), zIndex: 1 } as const
const ITEM_STYLE = { overflowAnchor: 'none' } as const
const HORIZONTAL_ITEM_STYLE = { ...ITEM_STYLE, display: 'inline-block', height: '100%' } as const

// The known size of an item that is not measured may be smaller than its actual size, so the item can overlap the visible ones.
// Unlike `visibility: hidden` and `display: none`, `opacity: 0` does not blur a focused element.
const KEPT_ITEM_STYLE = { opacity: 0, pointerEvents: 'none', position: 'absolute' } as const

function keptItemStyle(offset: number, horizontalDirection: boolean): React.CSSProperties {
  return horizontalDirection
    ? { ...HORIZONTAL_ITEM_STYLE, ...KEPT_ITEM_STYLE, insetInlineStart: offset, top: 0 }
    : { ...ITEM_STYLE, ...KEPT_ITEM_STYLE, left: 0, right: 0, top: offset }
}

const Items = /*#__PURE__*/ React.memo(function VirtuosoItems({ showTopList = false }: { showTopList?: boolean }) {
  const listState = useEmitterValue('listState')

  const sizeRanges = usePublisher('sizeRanges')
  const useWindowScroll = useEmitterValue('useWindowScroll')
  const customScrollParent = useEmitterValue('customScrollParent')
  const windowScrollContainerStateCallback = usePublisher('windowScrollContainerState')
  const _scrollContainerStateCallback = usePublisher('scrollContainerState')
  const scrollContainerStateCallback =
    customScrollParent || useWindowScroll ? windowScrollContainerStateCallback : _scrollContainerStateCallback
  const itemContent = useEmitterValue('itemContent')
  const context = useEmitterValue('context')
  const groupContent = useEmitterValue('groupContent')
  const trackItemSizes = useEmitterValue('trackItemSizes')
  const itemSize = useEmitterValue('itemSize')
  const log = useEmitterValue('log')
  const listGap = usePublisher('gap')
  const horizontalDirection = useEmitterValue('horizontalDirection')

  const { callbackRef } = useChangedListContentsSizes(
    sizeRanges,
    itemSize,
    trackItemSizes,
    showTopList ? u.noop : scrollContainerStateCallback,
    log,
    listGap,
    customScrollParent,
    horizontalDirection,
    useEmitterValue('skipAnimationFrameInResizeObserver')
  )

  const [deviation, setDeviation] = React.useState(0)
  useEmitter('deviation', (value) => {
    if (deviation !== value) {
      setDeviation(value)
    }
  })

  // The margin below is what grows the scrollable content for a prepend, and it
  // is applied by React. This runs once that commit is in the DOM and before
  // paint, which is the point at which `upwardScrollFixSystem` can safely
  // scroll to cancel it without being clamped.
  const deviationCommitted = usePublisher('deviationCommitted')
  useIsomorphicLayoutEffect(() => {
    deviationCommitted(deviation)
  }, [deviation, deviationCommitted])

  const EmptyPlaceholder = useEmitterValue('EmptyPlaceholder')
  const ScrollSeekPlaceholder = useEmitterValue('ScrollSeekPlaceholder') ?? DefaultScrollSeekPlaceholder
  const ListComponent = useEmitterValue('ListComponent')!
  const ItemComponent = useEmitterValue('ItemComponent')!
  const GroupComponent = useEmitterValue('GroupComponent')!
  const computeItemKey = useEmitterValue('computeItemKey')
  const isSeeking = useEmitterValue('isSeeking')
  const keptIndices = useEmitterValue('keptIndices')
  const hasGroups = useEmitterValue('groupIndices').length > 0
  const alignToBottom = useEmitterValue('alignToBottom')
  const initialItemFinalLocationReached = useEmitterValue('initialItemFinalLocationReached')

  const containerStyle: React.CSSProperties = showTopList
    ? {}
    : {
        boxSizing: 'border-box',
        ...(horizontalDirection
          ? {
              display: 'inline-block',
              height: '100%',
              marginInlineStart: deviation === 0 ? (alignToBottom ? 'auto' : 0) : deviation,
              paddingInlineEnd: listState.offsetBottom,
              paddingInlineStart: listState.offsetTop,
              whiteSpace: 'nowrap',
            }
          : {
              marginTop: deviation === 0 ? (alignToBottom ? 'auto' : 0) : deviation,
              paddingBottom: listState.offsetBottom,
              paddingTop: listState.offsetTop,
            }),
        ...(initialItemFinalLocationReached ? {} : { visibility: 'hidden' }),
        // the offsets of the kept items are relative to the list
        ...(listState.keptItems.length > 0 ? { position: 'relative' } : {}),
      }

  if (!showTopList && listState.totalCount === 0 && EmptyPlaceholder !== null && EmptyPlaceholder !== undefined) {
    return <EmptyPlaceholder {...contextPropIfNotDomElement(EmptyPlaceholder, context)} />
  }

  const keptItems = new Set(showTopList ? [] : listState.keptItems)
  let items = showTopList ? listState.topItems : listState.items
  if (keptItems.size > 0) {
    // Ordered by index, so that React does not move the DOM node of an item that leaves or enters the range. Moving it blurs its input.
    items = [...items, ...keptItems].sort((a, b) => a.index - b.index)
  }

  return (
    <ListComponent
      {...contextPropIfNotDomElement(ListComponent, context)}
      data-testid={showTopList ? 'virtuoso-top-item-list' : 'virtuoso-item-list'}
      ref={callbackRef}
      style={containerStyle}
    >
      {items.map((item) => {
        const index = item.originalIndex!
        const isKept = keptItems.has(item)
        const key = computeItemKey(index + listState.firstItemIndex, item.data, context)

        if (isSeeking && (hasGroups || !keptIndices.includes(item.index))) {
          return (
            <ScrollSeekPlaceholder
              {...contextPropIfNotDomElement(ScrollSeekPlaceholder, context)}
              height={item.size}
              index={item.index}
              key={key}
              type={item.type || 'item'}
              {...(item.type === 'group' ? {} : { groupIndex: item.groupIndex })}
            />
          )
        }

        if (item.type === 'group') {
          return (
            <GroupComponent
              {...contextPropIfNotDomElement(GroupComponent, context)}
              data-index={index}
              data-item-index={item.index}
              data-known-size={item.size}
              key={key}
              style={GROUP_STYLE}
            >
              {groupContent(item.index, context)}
            </GroupComponent>
          )
        }

        return (
          <ItemComponent
            {...contextPropIfNotDomElement(ItemComponent, context)}
            {...itemPropIfNotDomElement(ItemComponent, item.data)}
            data-index={index}
            data-item-group-index={item.groupIndex}
            data-item-index={item.index}
            data-kept-mounted={isKept ? true : undefined}
            data-known-size={item.size}
            key={key}
            style={isKept ? keptItemStyle(item.offset, horizontalDirection) : horizontalDirection ? HORIZONTAL_ITEM_STYLE : ITEM_STYLE}
          >
            {hasGroups
              ? (itemContent as GroupItemContent<any, any>)(item.index, item.groupIndex!, item.data, context)
              : (itemContent as ItemContent<any, any>)(item.index, item.data, context)}
          </ItemComponent>
        )
      })}
    </ListComponent>
  )
})

const scrollerStyle: React.CSSProperties = {
  height: '100%',
  outline: 'none',
  overflowY: 'auto',
  position: 'relative',
  WebkitOverflowScrolling: 'touch',
}

const horizontalScrollerStyle: React.CSSProperties = {
  outline: 'none',
  overflowX: 'auto',
  position: 'relative',
}

export const viewportStyle: (alignToBottom: boolean) => React.CSSProperties = (alignToBottom) => ({
  height: '100%',
  position: 'absolute',
  top: 0,
  width: '100%',
  ...(alignToBottom ? { display: 'flex', flexDirection: 'column' } : undefined),
})

export const windowViewportStyle = (alignToBottom: boolean, useWindowScroll: boolean, topOffset = 0): React.CSSProperties => ({
  ...viewportStyle(alignToBottom),
  position: useWindowScroll ? 'relative' : 'absolute',
  top: useWindowScroll ? -topOffset : 0,
})

const topItemListStyle: React.CSSProperties = {
  position: positionStickyCssValue(),
  top: 0,
  width: '100%',
  zIndex: 1,
}

export function contextPropIfNotDomElement<C>(element: unknown, context: C): ContextProp<C> {
  if (typeof element === 'string') {
    // @ts-expect-error lie the type system, we don't want to return anything for dom elements
    return undefined
  }
  return { context }
}

export function itemPropIfNotDomElement(element: unknown, item: unknown) {
  return { item: typeof element === 'string' ? undefined : item }
}

const Header: React.FC = /*#__PURE__*/ React.memo(function VirtuosoHeader() {
  const Header = useEmitterValue('HeaderComponent')
  const headerHeight = usePublisher('headerHeight')
  const HeaderFooterTag = useEmitterValue('HeaderFooterTag') as any
  const ref = useSize(
    React.useMemo(
      () => (el) => {
        headerHeight(correctItemSize(el, 'height'))
      },
      [headerHeight]
    ),
    true,
    useEmitterValue('skipAnimationFrameInResizeObserver')
  )
  const context = useEmitterValue('context')
  return Header !== null && Header !== undefined ? (
    <HeaderFooterTag ref={ref}>
      <Header {...contextPropIfNotDomElement(Header, context)} />
    </HeaderFooterTag>
  ) : null
})

const Footer: React.FC = /*#__PURE__*/ React.memo(function VirtuosoFooter() {
  const Footer = useEmitterValue('FooterComponent')
  const footerHeight = usePublisher('footerHeight')
  const HeaderFooterTag = useEmitterValue('HeaderFooterTag') as any
  const ref = useSize(
    React.useMemo(
      () => (el) => {
        footerHeight(correctItemSize(el, 'height'))
      },
      [footerHeight]
    ),
    true,
    useEmitterValue('skipAnimationFrameInResizeObserver')
  )
  const context = useEmitterValue('context')
  return Footer !== null && Footer !== undefined ? (
    <HeaderFooterTag ref={ref}>
      <Footer {...contextPropIfNotDomElement(Footer, context)} />
    </HeaderFooterTag>
  ) : null
})

interface Hooks {
  useEmitter: typeof useEmitter
  useEmitterValue: typeof useEmitterValue
  usePublisher: typeof usePublisher
}

export function buildScroller({ useEmitter, useEmitterValue, usePublisher }: Hooks) {
  const Scroller: Components['Scroller'] = React.memo(function VirtuosoScroller({ children, style, context, ...props }) {
    const scrollContainerStateCallback = usePublisher('scrollContainerState')
    const ScrollerComponent = useEmitterValue('ScrollerComponent')!
    const smoothScrollTargetReached = usePublisher('smoothScrollTargetReached')
    const scrollerRefCallback = useEmitterValue('scrollerRef')
    const horizontalDirection = useEmitterValue('horizontalDirection') || false

    const { scrollByCallback, scrollerRef, scrollToCallback } = useScrollTop(
      scrollContainerStateCallback,
      smoothScrollTargetReached,
      ScrollerComponent,
      scrollerRefCallback,
      undefined,
      horizontalDirection
    )

    const ctx = React.useContext(VirtuosoMockContext)
    // a ref instead of useEmitterValue, so that the scroller does not re-render on every list height change outside of tests
    const totalListHeightRef = React.useRef(0)
    const setTotalListHeight = React.useCallback((value: number) => {
      totalListHeightRef.current = value
    }, [])
    useEmitter('totalListHeight', setTotalListHeight)
    // there is no layout to scroll in a mocked environment, so report the requested position as the new scroll state
    const mockScrollToCallback = React.useCallback(
      (location: ScrollToOptions) => {
        if (!ctx || location.top === undefined) {
          return
        }
        const scrollHeight = Math.max(totalListHeightRef.current, ctx.viewportHeight)
        const scrollTop = Math.ceil(Math.max(Math.min(scrollHeight - ctx.viewportHeight, location.top), 0))
        scrollContainerStateCallback({ scrollHeight, scrollTop, viewportHeight: ctx.viewportHeight })
        if (location.behavior === 'smooth') {
          smoothScrollTargetReached(true)
        }
      },
      [ctx, scrollContainerStateCallback, smoothScrollTargetReached]
    )

    const publishScrollerWindow = usePublisher('scrollerWindow')
    useIsomorphicLayoutEffect(() => {
      if (scrollerRef.current) {
        publishScrollerWindow(windowOf(scrollerRef.current))
      }
      return () => {
        publishScrollerWindow(undefined)
      }
    }, [publishScrollerWindow, scrollerRef, ScrollerComponent])
    // A custom Scroller may assign the forwarded ref from its own passive effect, after the layout effect above.
    React.useEffect(() => {
      publishScrollerWindow(scrollerRef.current ? windowOf(scrollerRef.current) : null)
    }, [publishScrollerWindow, scrollerRef, ScrollerComponent])

    useEmitter('scrollTo', ctx ? mockScrollToCallback : scrollToCallback)
    useEmitter('scrollBy', scrollByCallback)
    const defaultStyle = horizontalDirection ? horizontalScrollerStyle : scrollerStyle
    return (
      <ScrollerComponent
        data-testid="virtuoso-scroller"
        data-virtuoso-scroller={true}
        ref={scrollerRef as React.RefObject<HTMLDivElement | null>}
        style={{ ...defaultStyle, ...style }}
        tabIndex={0}
        {...props}
        {...contextPropIfNotDomElement(ScrollerComponent, context)}
      >
        {children}
      </ScrollerComponent>
    )
  })
  return Scroller
}

export function buildWindowScroller({ useEmitter, useEmitterValue, usePublisher }: Hooks) {
  const Scroller: Components['Scroller'] = React.memo(function VirtuosoWindowScroller({ children, style, context, ...props }) {
    const scrollContainerStateCallback = usePublisher('windowScrollContainerState')
    const ScrollerComponent = useEmitterValue('ScrollerComponent')!
    const smoothScrollTargetReached = usePublisher('smoothScrollTargetReached')
    const totalListHeight = useEmitterValue('totalListHeight')
    const deviation = useEmitterValue('deviation')
    const customScrollParent = useEmitterValue('customScrollParent')
    const scrollerElRef = React.useRef<HTMLDivElement | null>(null)
    const scrollerRefCallback = useEmitterValue('scrollerRef')
    const resolveScrollTarget = React.useCallback(
      () => customScrollParent ?? scrollerElRef.current?.ownerDocument.defaultView ?? null,
      [customScrollParent]
    )
    const { scrollByCallback, scrollerRef, scrollToCallback } = useScrollTop(
      scrollContainerStateCallback,
      smoothScrollTargetReached,
      ScrollerComponent,
      scrollerRefCallback,
      customScrollParent,
      undefined,
      resolveScrollTarget
    )

    const publishScrollerWindow = usePublisher('scrollerWindow')
    useIsomorphicLayoutEffect(() => {
      scrollerRef.current = resolveScrollTarget()
      if (scrollerRef.current) {
        publishScrollerWindow(windowOf(scrollerRef.current))
      }
      return () => {
        scrollerRef.current = null
        publishScrollerWindow(undefined)
      }
    }, [scrollerRef, resolveScrollTarget, publishScrollerWindow])
    // A custom Scroller may assign the forwarded ref from its own passive effect, after the layout effect above.
    React.useEffect(() => {
      publishScrollerWindow(scrollerRef.current ? windowOf(scrollerRef.current) : null)
    }, [scrollerRef, resolveScrollTarget, publishScrollerWindow])

    useEmitter('windowScrollTo', scrollToCallback)
    useEmitter('windowScrollBy', scrollByCallback)
    return (
      <ScrollerComponent
        ref={scrollerElRef}
        data-virtuoso-scroller={true}
        style={{ position: 'relative', ...style, ...(totalListHeight === 0 ? undefined : { height: totalListHeight + deviation }) }}
        {...props}
        {...contextPropIfNotDomElement(ScrollerComponent, context)}
      >
        {children}
      </ScrollerComponent>
    )
  })
  return Scroller
}

const Viewport: React.FC<React.PropsWithChildren> = ({ children }) => {
  const ctx = React.useContext(VirtuosoMockContext)
  const viewportHeight = usePublisher('viewportHeight')
  const fixedItemHeight = usePublisher('fixedItemHeight')
  const alignToBottom = useEmitterValue('alignToBottom')

  const horizontalDirection = useEmitterValue('horizontalDirection')
  const viewportSizeCallbackMemo = React.useMemo(
    () => u.compose(viewportHeight, (el: HTMLElement) => correctItemSize(el, horizontalDirection ? 'width' : 'height')),
    [viewportHeight, horizontalDirection]
  )
  const viewportRef = useSize(viewportSizeCallbackMemo, true, useEmitterValue('skipAnimationFrameInResizeObserver'))

  React.useEffect(() => {
    if (ctx) {
      viewportHeight(ctx.viewportHeight)
      fixedItemHeight(ctx.itemHeight)
    }
  }, [ctx, viewportHeight, fixedItemHeight])

  return (
    <div data-viewport-type="element" ref={viewportRef} style={viewportStyle(alignToBottom)}>
      {children}
    </div>
  )
}

const WindowViewport: React.FC<React.PropsWithChildren> = ({ children }) => {
  const ctx = React.useContext(VirtuosoMockContext)
  const windowViewportRect = usePublisher('windowViewportRect')
  const fixedItemHeight = usePublisher('fixedItemHeight')
  const customScrollParent = useEmitterValue('customScrollParent')
  const useWindowScroll = useEmitterValue('useWindowScroll')
  const topListHeight = useEmitterValue('topListHeight')
  const viewportRef = useWindowViewportRectRef(
    windowViewportRect,
    customScrollParent,
    useEmitterValue('skipAnimationFrameInResizeObserver')
  )
  const alignToBottom = useEmitterValue('alignToBottom')

  React.useEffect(() => {
    if (ctx) {
      fixedItemHeight(ctx.itemHeight)
      windowViewportRect({ listHeight: 0, offsetTop: 0, visibleHeight: ctx.viewportHeight, visibleWidth: 100 })
    }
  }, [ctx, windowViewportRect, fixedItemHeight])

  return (
    <div data-viewport-type="window" ref={viewportRef} style={windowViewportStyle(alignToBottom, useWindowScroll, topListHeight)}>
      {children}
    </div>
  )
}

const TopItemListContainer: React.FC<React.PropsWithChildren> = ({ children }) => {
  const TopItemList = useEmitterValue('TopItemListComponent') ?? 'div'
  const headerHeight = useEmitterValue('headerHeight')
  const style = { ...topItemListStyle, marginTop: `${headerHeight}px` }
  const context = useEmitterValue('context')
  return (
    <TopItemList style={style} {...contextPropIfNotDomElement(TopItemList, context)}>
      {children}
    </TopItemList>
  )
}

const ListRoot: React.FC<ListRootProps> = /*#__PURE__*/ React.memo(function VirtuosoRoot(props) {
  const useWindowScroll = useEmitterValue('useWindowScroll')
  const showTopList = useEmitterValue('topItemsIndexes').length > 0
  const customScrollParent = useEmitterValue('customScrollParent')
  const context = useEmitterValue('context')
  const TheScroller = customScrollParent || useWindowScroll ? WindowScroller : Scroller
  const TheViewport = customScrollParent || useWindowScroll ? WindowViewport : Viewport
  return (
    <TheScroller {...props} context={context}>
      {showTopList && (
        <TopItemListContainer>
          <Items showTopList={true} />
        </TopItemListContainer>
      )}
      <TheViewport>
        <Header />
        <Items />
        <Footer />
      </TheViewport>
    </TheScroller>
  )
})

export const {
  Component: List,
  useEmitter,
  useEmitterValue,
  usePublisher,
} = /*#__PURE__*/ systemToComponent(
  combinedSystem,
  {
    optional: {
      restoreStateFrom: 'restoreStateFrom',
      context: 'context',
      followOutput: 'followOutput',
      scrollIntoViewOnChange: 'scrollIntoViewOnChange',
      itemContent: 'itemContent',
      groupContent: 'groupContent',
      overscan: 'overscan',
      increaseViewportBy: 'increaseViewportBy',
      minOverscanItemCount: 'minOverscanItemCount',
      keepMountedIndices: 'keepMountedIndices',
      totalCount: 'totalCount',
      groupCounts: 'groupCounts',
      topItemCount: 'topItemCount',
      firstItemIndex: 'firstItemIndex',
      initialTopMostItemIndex: 'initialTopMostItemIndex',
      components: 'components',
      atBottomThreshold: 'atBottomThreshold',
      atTopThreshold: 'atTopThreshold',
      computeItemKey: 'computeItemKey',
      defaultItemHeight: 'defaultItemHeight',
      fixedGroupHeight: 'fixedGroupHeight', // Must be set above 'fixedItemHeight'
      fixedItemHeight: 'fixedItemHeight',
      heightEstimates: 'heightEstimates',
      itemSize: 'itemSize',
      scrollSeekConfiguration: 'scrollSeekConfiguration',
      headerFooterTag: 'HeaderFooterTag',
      data: 'data',
      initialItemCount: 'initialItemCount',
      initialScrollTop: 'initialScrollTop',
      alignToBottom: 'alignToBottom',
      useWindowScroll: 'useWindowScroll',
      customScrollParent: 'customScrollParent',
      scrollerRef: 'scrollerRef',
      logLevel: 'logLevel',
      horizontalDirection: 'horizontalDirection',
      skipAnimationFrameInResizeObserver: 'skipAnimationFrameInResizeObserver',
    },
    methods: {
      scrollToIndex: 'scrollToIndex',
      scrollIntoView: 'scrollIntoView',
      scrollTo: 'scrollTo',
      scrollBy: 'scrollBy',
      autoscrollToBottom: 'autoscrollToBottom',
      getState: 'getState',
    },
    events: {
      isScrolling: 'isScrolling',
      endReached: 'endReached',
      startReached: 'startReached',
      rangeChanged: 'rangeChanged',
      atBottomStateChange: 'atBottomStateChange',
      atTopStateChange: 'atTopStateChange',
      totalListHeightChanged: 'totalListHeightChanged',
      itemsRendered: 'itemsRendered',
      groupIndices: 'groupIndices',
    },
  },
  ListRoot
)

const Scroller = /*#__PURE__*/ buildScroller({ useEmitter, useEmitterValue, usePublisher })
const WindowScroller = /*#__PURE__*/ buildWindowScroller({ useEmitter, useEmitterValue, usePublisher })

/**
 * A virtualized list component for efficiently rendering large datasets.
 * Automatically measures and handles variable-sized items without configuration.
 *
 * @typeParam ItemData - The type of data items in the list
 * @typeParam Context - The type of additional context passed to callbacks
 *
 * @param props - {@link VirtuosoProps}
 *
 * @function
 * @group Virtuoso
 *
 * @example
 * ```tsx
 * <Virtuoso
 *   totalCount={1000}
 *   itemContent={(index) => <div>Item {index}</div>}
 * />
 * ```
 *
 * @see {@link VirtuosoProps} for available props
 * @see {@link VirtuosoHandle} for imperative methods
 */
export const Virtuoso = List as <ItemData = any, Context = any>(
  props: VirtuosoProps<ItemData, Context> & { ref?: React.Ref<VirtuosoHandle> }
) => React.ReactElement

/**
 * A virtualized list component for rendering grouped data with sticky group headers.
 * Extends Virtuoso with support for collapsible groups and group-level navigation.
 *
 * @typeParam ItemData - The type of data items in the list
 * @typeParam Context - The type of additional context passed to callbacks
 *
 * @param props - {@link GroupedVirtuosoProps}
 *
 * @function
 * @group GroupedVirtuoso
 *
 * @example
 * ```tsx
 * <GroupedVirtuoso
 *   groupCounts={[10, 20, 15]}
 *   groupContent={(index) => <div>Group {index}</div>}
 *   itemContent={(index, groupIndex) => <div>Item {index} in group {groupIndex}</div>}
 * />
 * ```
 *
 * @see {@link GroupedVirtuosoProps} for available props
 * @see {@link GroupedVirtuosoHandle} for imperative methods
 */
export const GroupedVirtuoso = List as <ItemData = any, Context = any>(
  props: GroupedVirtuosoProps<ItemData, Context> & { ref?: React.Ref<GroupedVirtuosoHandle> }
) => React.ReactElement
