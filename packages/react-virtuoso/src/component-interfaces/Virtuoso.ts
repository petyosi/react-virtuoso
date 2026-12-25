import type {
  Components,
  ComputeItemKey,
  FlatIndexLocationWithAlign,
  FlatScrollIntoViewLocation,
  FollowOutput,
  GroupContent,
  GroupItemContent,
  IndexLocationWithAlign,
  ItemContent,
  ListItem,
  ListRange,
  ListRootProps,
  ScrollIntoViewLocation,
  ScrollSeekConfiguration,
  SizeFunction,
  StateCallback,
  StateSnapshot,
} from '../interfaces'
import type { LogLevel } from '../loggerSystem'

/**
 * Exposes the GroupedVirtuoso component methods for imperative control.
 * Access via ref on the GroupedVirtuoso component.
 *
 * @see {@link GroupedVirtuoso} for the component
 * @see {@link GroupedVirtuosoProps} for available props
 * @group GroupedVirtuoso
 */
export interface GroupedVirtuosoHandle {
  /**
   * Scrolls to the bottom of the list if follow output is active. Useful when images load in the list.
   */
  autoscrollToBottom(): void
  /**
   * Obtains the internal size state of the component, so that it can be restored later. This does not include the data items.
   * @param stateCb - Callback that receives the state snapshot
   */
  getState(stateCb: StateCallback): void
  /**
   * Scrolls the component by the specified amount.
   * @param location - The scroll offset options
   */
  scrollBy(location: ScrollToOptions): void
  /**
   * Scrolls the specified item into view if it's not already visible.
   * @param location - The item index or scroll location options
   */
  scrollIntoView(location: number | ScrollIntoViewLocation): void
  /**
   * Scrolls the component to the specified position.
   * @param location - The scroll position options
   */
  scrollTo(location: ScrollToOptions): void
  /**
   * Scrolls the component to the specified item index.
   * @param location - The item index or location with alignment options
   */
  scrollToIndex(location: IndexLocationWithAlign | number): void
}

/**
 * The props for the GroupedVirtuoso component.
 *
 * @typeParam Data - The type of data items in the list
 * @typeParam Context - The type of additional context passed to callbacks
 *
 * @see {@link GroupedVirtuoso} for the component
 * @see {@link GroupedVirtuosoHandle} for imperative methods
 * @group GroupedVirtuoso
 */
export interface GroupedVirtuosoProps<Data, Context> extends Omit<
  VirtuosoProps<Data, Context>,
  'itemContent' | 'keepMountedIndices' | 'totalCount'
> {
  /**
   * Use when implementing inverse infinite scrolling, decrease the value this property
   * in combination with a change in `groupCounts` to prepend groups items to the top of the list.
   * Both new groups and extending the top group is supported.
   *
   * The delta of the firstItemIndex should equal the amount of new items introduced, without the group themselves.
   * As an example, if you prepend 2 groups with 20 and 30 items each, the firstItemIndex should be decreased with 50.
   *
   * You can also prepend more items to the first group, for example:
   * `{ groupCounts: [20, 30], firstItemIndex: 1000 }` can become `{ groupCounts: [10, 30, 30], firstItemIndex: 980 }`
   *
   * Warning: the firstItemIndex should **be a positive number**, based on the total amount of items to be displayed.
   */
  firstItemIndex?: number

  /**
   * Specifies how each each group header gets rendered. The callback receives the zero-based index of the group.
   */
  groupContent?: GroupContent<Context>

  /**
   * Specifies the amount of items in each group (and, actually, how many groups are there).
   * For example, passing [20, 30] will display 2 groups with 20 and 30 items each.
   */
  groupCounts?: number[]

  /**
   * Specifies how each each item gets rendered.
   */
  itemContent?: GroupItemContent<Data, Context>
}

/**
 * Exposes the Virtuoso component methods for imperative control.
 * Access via ref on the Virtuoso component.
 *
 * @see {@link Virtuoso} for the component
 * @see {@link VirtuosoProps} for available props
 * @group Virtuoso
 */
export interface VirtuosoHandle {
  /**
   * Use this with combination with follow output if you have images loading in the list. Listen to the image loading and call the method.
   */
  autoscrollToBottom(): void
  /**
   * Obtains the internal size state of the component, so that it can be restored later. This does not include the data items.
   * @param stateCb - Callback that receives the state snapshot
   */
  getState(stateCb: StateCallback): void
  /**
   * Scrolls the component with the specified amount. See [ScrollToOptions (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/ScrollToOptions)
   * @param location - The scroll offset options
   */
  scrollBy(location: ScrollToOptions): void
  /**
   * Scrolls the item into view if necessary. See [the website example](http://virtuoso.dev/keyboard-navigation/) for an implementation.
   * @param location - The scroll into view location options
   */
  scrollIntoView(location: FlatScrollIntoViewLocation): void
  /**
   * Scrolls the component to the specified location. See [ScrollToOptions (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/ScrollToOptions)
   * @param location - The scroll position options
   */
  scrollTo(location: ScrollToOptions): void

  /**
   * Scrolls the component to the specified item index. See {@link IndexLocationWithAlign} for more options.
   * @param location - The item index or location with alignment options
   */
  scrollToIndex(location: FlatIndexLocationWithAlign | number): void
}

/**
 * The props for the Virtuoso component.
 *
 * @typeParam Data - The type of data items in the list
 * @typeParam Context - The type of additional context passed to callbacks
 *
 * @see {@link Virtuoso} for the component
 * @see {@link VirtuosoHandle} for imperative methods
 * @group Virtuoso
 */
export interface VirtuosoProps<Data, Context> extends ListRootProps {
  /**
   * Setting `alignToBottom` to `true` aligns the items to the bottom of the list if the list is shorter than the viewport.
   * Use `followOutput` property to keep the list aligned when new items are appended.
   */
  alignToBottom?: boolean

  /**
   * Called with true / false when the list has reached the bottom / gets scrolled up.
   * Can be used to load newer items, like `tail -f`.
   */
  atBottomStateChange?: (atBottom: boolean) => void

  /**
   * *The property accepts pixel values.*
   *
   * By default `4`. Redefine to change how much away from the bottom the scroller can be before the list is not considered not at bottom.
   */
  atBottomThreshold?: number

  /**
   * Called with `true` / `false` when the list has reached the top / gets scrolled down.
   */
  atTopStateChange?: (atTop: boolean) => void

  /**
   * *The property accepts pixel values.*
   *
   * By default `0`. Redefine to change how much away from the top the scroller can be before the list is not considered not at top.
   */
  atTopThreshold?: number

  /**
   * Use the `components` property for advanced customization of the elements rendered by the list.
   */
  components?: Components<Data, Context, any>

  /**
   * If specified, the component will use the function to generate the `key` property for each list item.
   */
  computeItemKey?: ComputeItemKey<Data, Context>

  /**
   * Additional context available in the custom components and content callbacks
   */
  context?: Context

  /**
   * Pass a reference to a scrollable parent element, so that the list won't wrap in its own.
   */
  customScrollParent?: HTMLElement

  /**
   * The data items to be rendered. If data is set, the total count will be inferred from the length of the array.
   */
  data?: readonly Data[]

  /**
   * By default, the component assumes the default item height from the first rendered item (rendering it as a "probe").
   *
   * If the first item turns out to be an outlier (very short or tall), the rest of the rendering will be slower,
   * as multiple passes of rendering should happen for the list to fill the viewport.
   *
   * Setting `defaultItemHeight` causes the component to skip the "probe" rendering and use the property
   * value as default height instead.
   */
  defaultItemHeight?: number

  /**
   * Gets called when the user scrolls to the end of the list.
   * Receives the last item index as an argument. Can be used to implement endless scrolling.
   */
  endReached?: (index: number) => void

  /**
   * Use when you have items with widely varying heights and can estimate each item's height upfront.
   *
   * Pass an array of estimated heights for each item (by index). This helps the component calculate
   * a more accurate initial total height for the list, reducing layout shifts during initial scrolling.
   *
   * The estimates don't need to be exact - they're used to build the initial size tree before actual
   * measurements are taken. Once items are rendered and measured, their real heights replace the estimates.
   *
   * @example
   * ```tsx
   * <Virtuoso
   *   totalCount={100}
   *   heightEstimates={[40, 200, 60, 2000, 40, /* ... for all items * /]}
   *   itemContent={index => <Item index={index} />}
   * />
   * ```
   */
  heightEstimates?: number[]

  /**
   * Use when implementing inverse infinite scrolling - decrease the value this property
   * in combination with  `data` or `totalCount` to prepend items to the top of the list.
   *
   * Warning: the firstItemIndex should **be a positive number**, based on the total amount of items to be displayed.
   */
  firstItemIndex?: number

  /**
   * Can be used to improve performance if the rendered items are of known size.
   * Setting it causes the component to skip item measurements.
   */
  fixedItemHeight?: number

  /**
   * Can be used to improve performance if the rendered group header items are of known size.
   * Setting it causes the component to skip measuring group headers.
   * The value is in pixels. This value has no effect if {@link fixedItemHeight} is not set.
   */
  fixedGroupHeight?: number

  /**
   * If set to `true`, the list automatically scrolls to bottom if the total count is changed.
   * Set to `"smooth"` for an animated scrolling.
   *
   * By default, `followOutput` scrolls down only if the list is already at the bottom.
   * To implement an arbitrary logic behind that, pass a function:
   *
   * ```tsx
   * <Virtuoso
   *  followOutput={(isAtBottom: boolean) => {
   *    if (expression) {
   *      return 'smooth' // can be 'auto' or false to avoid scrolling
   *    } else {
   *      return false
   *    }
   *  }} />
   * ```
   */
  followOutput?: FollowOutput

  /**
   * Implement this callback if you want to adjust the list position when the list total count changes.
   * Return a `ScrollIntoViewLocation` object to scroll to a specific item, or falsey value to avoid scrolling.
   * Use the context contents if you need to implement custom logic based on the current state of the list.
   */
  scrollIntoViewOnChange?: (params: {
    context: Context
    totalCount: number
    scrollingInProgress: boolean
  }) => ScrollIntoViewLocation | null | undefined | false

  /**
   * Set to customize the wrapper tag for the header and footer components (default is `div`).
   */
  headerFooterTag?: string

  /**
   * When set, turns the scroller into a horizontal list. The items are positioned with `inline-block`.
   */
  horizontalDirection?: boolean

  /**
   *
   * *The property accepts pixel values.*
   *
   * Set the increaseViewportBy property to artificially increase the viewport size, causing items to be rendered before outside of the viewport.
   * The property causes the component to render more items than the necessary, but can help with slow loading content.
   * Using `{ top?: number, bottom?: number }` lets you set the increase for each end separately.
   *
   */
  increaseViewportBy?: number | { bottom: number; top: number }

  /**
   * Set the minimum number of items to render before and after the visible viewport boundaries.
   * This is useful when rendering items with dynamic or very tall content, where the pixel-based
   * `increaseViewportBy` may not be sufficient to prevent empty areas during rapid resizing or scrolling.
   * Using `{ top?: number, bottom?: number }` lets you set the count for each end separately.
   */
  minOverscanItemCount?: number | { bottom: number; top: number }

  /**
   * Use for server-side rendering - if set, the list will render the specified amount of items
   * regardless of the container / item size.
   */
  initialItemCount?: number

  /**
   * Set this value to offset the initial location of the list.
   * Warning: using this property will still run a render cycle at the scrollTop: 0 list window.
   * If possible, avoid using it and stick to `initialTopMostItemIndex` instead.
   */
  initialScrollTop?: number

  /**
   * Set to a value between 0 and totalCount - 1 to make the list start scrolled to that item.
   * Pass in an object to achieve additional effects similar to `scrollToIndex`.
   */
  initialTopMostItemIndex?: IndexLocationWithAlign | number | undefined

  /**
   * Called when the list starts/stops scrolling.
   */
  isScrolling?: (isScrolling: boolean) => void

  /**
   * Set the callback to specify the contents of the item.
   */
  itemContent?: ItemContent<Data, Context>

  /**
   * Allows customizing the height/width calculation of `Item` elements.
   *
   * The default implementation reads `el.getBoundingClientRect().height` and `el.getBoundingClientRect().width`,
   * divided by the CSS `zoom` of the item's parent.
   */
  itemSize?: SizeFunction

  /**
   * Called with the new set of items each time the list items are rendered due to scrolling.
   */
  itemsRendered?: (items: ListItem<Data>[]) => void

  /**
   * Keeps the items with the given indices mounted when they scroll out of the viewport, so that they retain
   * their DOM node, focus, input value, and component state. Use it for an item with a focused input, for example.
   *
   * The indices are the ones that `itemContent` receives, so they start from `firstItemIndex` if it is set, and remain
   * valid when items are prepended. Indices that are out of bounds are ignored. The listed items are also mounted if they have
   * not been in the viewport yet. Pass an empty array to release the items.
   *
   * While out of the viewport, the items are transparent and absolutely positioned at their place in the list, so they don't
   * affect the position of the visible items. They are not measured until they scroll back, and are not reported in
   * `rangeChanged` and `itemsRendered`. They also render their actual content instead of a scroll seek placeholder.
   *
   * Custom `Item` and `List` components should pass the `style` and `data-*` props they receive to their DOM elements.
   * If you use `computeItemKey`, the key of an item should not change.
   *
   * Supported only in `Virtuoso`. `GroupedVirtuoso`, `TableVirtuoso`, `GroupedTableVirtuoso`, and `VirtuosoGrid` do not support it.
   *
   * @example
   * ```tsx
   * const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
   *
   * <Virtuoso
   *   totalCount={1000}
   *   keepMountedIndices={focusedIndex === null ? [] : [focusedIndex]}
   *   itemContent={(index) => (
   *     <input
   *       onFocus={() => setFocusedIndex(index)}
   *       onBlur={(event) => {
   *         // the input is still the active element if the blur comes from switching to another window
   *         if (document.activeElement !== event.currentTarget) {
   *           setFocusedIndex(null)
   *         }
   *       }}
   *     />
   *   )}
   * />
   * ```
   */
  keepMountedIndices?: readonly number[] | undefined

  /**
   * set to LogLevel.DEBUG to enable various diagnostics in the console, the most useful being the item measurement reports.
   *
   * Ensure that you have "all levels" enabled in the browser console too see the messages.
   */
  logLevel?: LogLevel

  /**
   * *The property accepts pixel values.*
   *
   * Set the overscan property to make the component "chunk" the rendering of new items on scroll.
   * The property causes the component to render more items than the necessary, but reduces the re-renders on scroll.
   * Setting `{ main: number, reverse: number }` lets you extend the list in both the main and the reverse scrollable directions.
   * See the `increaseViewportBy` property for a similar behavior (equivalent to the `overscan` in react-window).
   *
   */
  overscan?: number | { main: number; reverse: number }

  /**
   * Called with the new set of items each time the list items are rendered due to scrolling.
   */
  rangeChanged?: (range: ListRange) => void

  /**
   * pass a state obtained from the getState() method to restore the list state - this includes the previously measured item sizes and the scroll location.
   * Notice that you should still pass the same data and totalCount properties as before, so that the list can match the data with the stored measurements.
   * This is useful when you want to keep the list state when the component is unmounted and remounted, for example when navigating to a different page.
   */
  restoreStateFrom?: StateSnapshot

  /**
   * Provides access to the root DOM element
   */
  scrollerRef?: (ref: HTMLElement | null | Window) => any

  /**
   * Use to display placeholders if the user scrolls fast through the list.
   *
   * Set `components.ScrollSeekPlaceholder` to change the placeholder content.
   */
  scrollSeekConfiguration?: false | ScrollSeekConfiguration

  /**
   * When set, the resize observer used to measure the items will not use `requestAnimationFrame` to report the size changes.
   * Setting this to true will improve performance and reduce flickering, but will cause benign errors to be reported in the console if the size of the items changes while they are being measured.
   * See https://github.com/petyosi/react-virtuoso/issues/1049 for more information.
   */
  skipAnimationFrameInResizeObserver?: boolean

  /**
   * Called when the user scrolls to the start of the list.
   */
  startReached?: (index: number) => void

  /**
   * Set the amount of items to remain fixed at the top of the list.
   *
   * For a header that scrolls away when scrolling, check the `components.Header` property.
   */
  topItemCount?: number

  /**
   * The total amount of items to be rendered.
   */
  totalCount?: number

  /**
   * Called when the total list height is changed due to new items or viewport resize.
   */
  totalListHeightChanged?: (height: number) => void

  /**
   * Uses the document scroller rather than wrapping the list in its own.
   */
  useWindowScroll?: boolean
}
