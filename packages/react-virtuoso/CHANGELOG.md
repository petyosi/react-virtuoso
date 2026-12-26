# react-virtuoso

## 4.18.28

### Patch Changes

- [#1625](https://github.com/petyosi/react-virtuoso/pull/1625) [`e8dedb9`](https://github.com/petyosi/react-virtuoso/commit/e8dedb9b05fc2bc597bc399efec20a17baace2d5) Thanks [@inj-src](https://github.com/inj-src)! - Keep the list `gap` above the first item below the top items when the items have the same size. With `topItemCount`, that item used to slide under the last top item, and in `GroupedVirtuoso` the first item touched the sticky group header until the list scrolled a little.

## 4.18.27

### Patch Changes

- [#1621](https://github.com/petyosi/react-virtuoso/pull/1621) [`5025a61`](https://github.com/petyosi/react-virtuoso/commit/5025a61001fef351e12697f56c18205ee7e88f66) Thanks [@erictheswift](https://github.com/erictheswift)! - Stop the timers of a list, table or grid when it unmounts. Server renders, and renders that React discards in Strict Mode, no longer start them. A smooth `scrollToIndex` that starts within 150 ms of another one now reaches its item.

- [#1622](https://github.com/petyosi/react-virtuoso/pull/1622) [`9d824d3`](https://github.com/petyosi/react-virtuoso/commit/9d824d3503d1cae6709155071f23790d095de4d2) Thanks [@DimitrieVatra](https://github.com/DimitrieVatra)! - Keep a list from entering scroll seek mode while it scrolls to its `initialTopMostItemIndex`. The scroll velocity is now measured from the last position of the list, so the first scroll after the initial location is not measured from the top of the list.

## 4.18.26

### Patch Changes

- [#1605](https://github.com/petyosi/react-virtuoso/pull/1605) [`29cc1a9`](https://github.com/petyosi/react-virtuoso/commit/29cc1a9e6cccc4997b367cbe07ff794f0c0924d4) Thanks [@petyosi](https://github.com/petyosi)! - Measure lists and custom scroll parents, and schedule animation frames, in the list's own window. A list rendered through a React portal into a popup now renders, scrolls, reaches its initial item and follows output while its opener is in the background.

## 4.18.25

### Patch Changes

- [#1600](https://github.com/petyosi/react-virtuoso/pull/1600) [`e3e025b`](https://github.com/petyosi/react-virtuoso/commit/e3e025b5920d02c8ca4686510fa024ac20528d7e) Thanks [@pt8o](https://github.com/pt8o)! - Fix a crash, `Cannot read properties of null (reading 'scrollBy')`, when items are prepended while a custom `Scroller` re-renders. A `Scroller` that passes its ref through an inline callback, for example to merge refs, has that ref detached during the re-render. The prepend compensation then ran before React attached the ref again. The compensation is now held and applied once the ref is set, before the browser paints, so the list neither crashes nor jumps.

## 4.18.24

### Patch Changes

- [#1579](https://github.com/petyosi/react-virtuoso/pull/1579) [`7570571`](https://github.com/petyosi/react-virtuoso/commit/75705710bf78dd92d8f068355881c66d7a898513) Thanks [@charan-rathore](https://github.com/charan-rathore)! - Measure the current custom scroll parent in viewport updates queued before the parent changed, so an old resize cannot overwrite the current parent's offset and misalign a later scrollToIndex call.

## 4.18.23

### Patch Changes

- [#1572](https://github.com/petyosi/react-virtuoso/pull/1572) [`8a7ff06`](https://github.com/petyosi/react-virtuoso/commit/8a7ff06e9ad5646b10c243182b06013b745edf9a) Thanks [@yuxino](https://github.com/yuxino)! - Prevent a list from jumping back to the bottom when scrolling up after an item shrinks.

## 4.18.22

### Patch Changes

- [#1564](https://github.com/petyosi/react-virtuoso/pull/1564) [`0b7cd09`](https://github.com/petyosi/react-virtuoso/commit/0b7cd090fcbfd4c9a55e810831d91f54557a102e) Thanks [@KooYS](https://github.com/KooYS)! - Fix first-item offsets in lists with a gap so restoring state does not drift and index-zero scrolling respects explicit offsets and headers.

## 4.18.21

### Patch Changes

- [#1559](https://github.com/petyosi/react-virtuoso/pull/1559) [`b3a6f50`](https://github.com/petyosi/react-virtuoso/commit/b3a6f50b528028730f248f763133ce406a08daf7) Thanks [@Sam-Razavi](https://github.com/Sam-Razavi)! - Fixed lists using `customScrollParent` or `useWindowScroll` inside an element with CSS `zoom`. The rendered items drifted away from the scroll position, leaving blank space that grew as you scrolled, and `endReached` stopped firing. Sizes read with `getBoundingClientRect()` are now converted to the same pixels as `scrollTop`, for `Virtuoso`, `TableVirtuoso` and `VirtuosoGrid`.

## 4.18.20

### Patch Changes

- [#1553](https://github.com/petyosi/react-virtuoso/pull/1553) [`cc5d11e`](https://github.com/petyosi/react-virtuoso/commit/cc5d11e14c853c28872b8fe9c6bb704d0cc2b1fa) Thanks [@petyosi](https://github.com/petyosi)! - Fixed `initialTopMostItemIndex` and `scrollToIndex` having no effect inside `VirtuosoMockContext`. The scroller now reports the requested scroll position directly, so the list renders the target items in tests instead of staying empty or starting from the first item.

## 4.18.19

### Patch Changes

- [#1462](https://github.com/petyosi/react-virtuoso/pull/1462) [`12a40e9`](https://github.com/petyosi/react-virtuoso/commit/12a40e90930b778ada05b08a63d36045fd09f508) Thanks [@Luccas-carvalho](https://github.com/Luccas-carvalho)! - Clamp out-of-range `VirtuosoGrid` `scrollToIndex` targets to the last available item.

## 4.18.18

### Patch Changes

- [#1521](https://github.com/petyosi/react-virtuoso/pull/1521) [`c923e6d`](https://github.com/petyosi/react-virtuoso/commit/c923e6d7e51b2807f6c71fddee3e2e5a944a302f) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Fixed `GroupedVirtuoso` calling `computeItemKey` and `itemContent` with a non-existent item index when all groups are empty (e.g. `groupCounts={[0]}`) or when `initialTopMostItemIndex` is `LAST`. The initial size probe now stays within the existing items, and probes only the group headers when there are no items. When the empty groups later receive items, the size state is reset, so the list measures a group header and an item again instead of sizing every item as a header.

## 4.18.17

### Patch Changes

- [#1520](https://github.com/petyosi/react-virtuoso/pull/1520) [`e519b85`](https://github.com/petyosi/react-virtuoso/commit/e519b85996200758dc92119dc818456357dfdb62) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Fixed `endReached` receiving an index that includes the group headers in `GroupedVirtuoso` and `GroupedTableVirtuoso`. The callback now receives the index of the last real item - e.g. 499 instead of 522 for a list of 500 items with 23 groups. If your `endReached` handler subtracts the group count from the index as a workaround, remove that adjustment. `endReached` no longer fires when every group is empty.

## 4.18.16

### Patch Changes

- [#1512](https://github.com/petyosi/react-virtuoso/pull/1512) [`b7238f3`](https://github.com/petyosi/react-virtuoso/commit/b7238f3856ae51afcbf8045a7c61b8f1c42e9a0c) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Map `skipAnimationFrameInResizeObserver` through TableVirtuoso's urx optional props so the table resize observer consumes it instead of leaving the leftover prop on the scroller DOM.

## 4.18.15

### Patch Changes

- [#1461](https://github.com/petyosi/react-virtuoso/pull/1461) [`364c071`](https://github.com/petyosi/react-virtuoso/commit/364c071dc1e044b52d1cfbce65851440d39be77e) Thanks [@aehmt](https://github.com/aehmt)! - Fixed "Zero-sized element, this should not happen" error when `initialItemCount` exceeds the available `data`. The initial list state builder now clamps the item count to the data remaining after `initialTopMostItemIndex`, and renders no items when `data` is explicitly empty, preventing phantom items with `undefined` data from being rendered. `initialItemCount` also became a reactive input of the list state computation, so changing it after mount recomputes the list instead of leaving stale state until an unrelated update.

## 4.18.14

### Patch Changes

- [#1497](https://github.com/petyosi/react-virtuoso/pull/1497) [`ac8a5f4`](https://github.com/petyosi/react-virtuoso/commit/ac8a5f404bac665d70c07cb8b68566af55efb853) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Allow a custom `List` wrapper to render a `ul` instead of a `div`, keeping its forwarded `ref` typed to the chosen element. `Item` is unchanged.

## 4.18.13

### Patch Changes

- [#1493](https://github.com/petyosi/react-virtuoso/pull/1493) [`d3c437e`](https://github.com/petyosi/react-virtuoso/commit/d3c437eaf55946143dea4b70d4116fe1b44bdfe8) Thanks [@albertcalasanzs](https://github.com/albertcalasanzs)! - Fix the transcript blanking for a frame when an older page is prepended.

  The compensation for a prepend was a deviation that grows the content followed, one
  `requestAnimationFrame` later, by the scroll that cancels it. In between there is a painted frame in
  which the list is displaced by the whole page — and because prepends fire near `scrollTop` 0, that
  displacement is the entire viewport.

  The scroll now runs as soon as the renderer acknowledges, from a layout effect, that the deviation
  has reached the DOM: after the mutation, before paint. Both land in the same paint, and because the
  content has already grown the scroll can no longer be clamped to the old maximum. If nothing
  acknowledges by the next frame the previous deferred behaviour still applies, so the worst case is
  unchanged.

## 4.18.12

### Patch Changes

- [#1487](https://github.com/petyosi/react-virtuoso/pull/1487) [`d975e6c`](https://github.com/petyosi/react-virtuoso/commit/d975e6c4eab2d56b23948c8b958c1d9b5c508c0c) Thanks [@petyosi](https://github.com/petyosi)! - Measure window-scrolling lists before they enter the viewport so their estimated height is included in the document layout.

## 4.18.11

### Patch Changes

- [#1458](https://github.com/petyosi/react-virtuoso/pull/1458) [`0d5214a`](https://github.com/petyosi/react-virtuoso/commit/0d5214a21a0cc5c044ef57db3d53b62431ff4f2c) Thanks [@wanxiankai](https://github.com/wanxiankai)! - Handle horizontal list direction changes between LTR and RTL without remounting the list.

## 4.18.10

### Patch Changes

- [`fca20fa`](https://github.com/petyosi/react-virtuoso/commit/fca20fade0aea9f012f885bac97d5088be6a2ae3) Thanks [@petyosi](https://github.com/petyosi)! - Fix explicit `undefined` initial top-most item index values crashing when empty
  data updates to an object-form initial index.

## 4.18.9

### Patch Changes

- [#1444](https://github.com/petyosi/react-virtuoso/pull/1444) [`0c68e81`](https://github.com/petyosi/react-virtuoso/commit/0c68e81ff8b5314f23ab8e484908a9f6e13002ec) Thanks [@Luccas-carvalho](https://github.com/Luccas-carvalho)! - Harden scroll-target and initial-index handling:
  - Clamp the initial top-most item index to the available range, so an out-of-range `initialTopMostItemIndex` (for example after the data set shrinks) no longer starts the list at a blank or mid-list position.
  - Stop mutating the location object passed to `scrollToIndex`; `normalizeIndexLocation` now applies its defaults to a shallow copy.
  - Treat a default-positioned `initialTopMostItemIndex` of `{ index: 0 }` the same as `0`, avoiding a redundant initial scroll and a delayed `followOutput`.

## 4.18.8

### Patch Changes

- [#1442](https://github.com/petyosi/react-virtuoso/pull/1442) [`6b1467c`](https://github.com/petyosi/react-virtuoso/commit/6b1467cd808eadcb16fcc8bed8f80671c274f220) Thanks [@Luccas-carvalho](https://github.com/Luccas-carvalho)! - Clamp out-of-range scroll target indexes to the last available item.

## 4.18.7

### Patch Changes

- [#1399](https://github.com/petyosi/react-virtuoso/pull/1399) [`1fca093`](https://github.com/petyosi/react-virtuoso/commit/1fca093bc7bfbd2c8c65db968eb2d473713f63ea) Thanks [@petyosi](https://github.com/petyosi)! - Fix horizontal Virtuoso item positioning and scrolling in RTL layouts.

## 4.18.6

### Patch Changes

- [#1393](https://github.com/petyosi/react-virtuoso/pull/1393) [`fa9dd31`](https://github.com/petyosi/react-virtuoso/commit/fa9dd3194f7d276c311b97fd5d10677a53db6ed3) Thanks [@petyosi](https://github.com/petyosi)! - Fix `useWindowScroll` SSR layout collapse by rendering the window viewport in normal flow while preserving sticky top items.

## 4.18.5

### Patch Changes

- [#1388](https://github.com/petyosi/react-virtuoso/pull/1388) [`5871779`](https://github.com/petyosi/react-virtuoso/commit/5871779a7e5e422ed8980ce5ed231858ce06a8d9) Thanks [@petyosi](https://github.com/petyosi)! - Fix useSyncExternalStore detection for React 19+

  The version check used `startsWith('18')` which excluded React 19, causing it to fall back to the legacy useState+useLayoutEffect subscription path. This could cause tearing issues in concurrent rendering scenarios. Changed to `parseInt(React.version) >= 18` to correctly use useSyncExternalStore for React 18 and above.

## 4.18.4

### Patch Changes

- [#1375](https://github.com/petyosi/react-virtuoso/pull/1375) [`620b260`](https://github.com/petyosi/react-virtuoso/commit/620b260d9c3674e4fb5b812699774a0af6bd649d) Thanks [@marcospassos](https://github.com/marcospassos)! - Fix `atBottomStateChange` in `useWindowScroll` lists when the Virtuoso instance is rendered below other page content.

## 4.18.3

### Patch Changes

- [`161db63`](https://github.com/petyosi/react-virtuoso/commit/161db63a12bd7419dc339da075f3a78e6473a9a9) Thanks [@petyosi](https://github.com/petyosi)! - Use changeset publish for proper git tagging and GitHub release creation

## 4.18.2

### Patch Changes

- [#1361](https://github.com/petyosi/react-virtuoso/pull/1361) [`7b38166`](https://github.com/petyosi/react-virtuoso/commit/7b3816607c2b8fa3eb8818bea6e291c93a91112d) Thanks [@petyosi](https://github.com/petyosi)! - Replace ESLint and Prettier with oxlint and oxfmt for faster linting and formatting. Modernize TypeScript configuration with `verbatimModuleSyntax` and ES2022 build targets.

  Source code changes are non-behavioral: stricter equality checks (`===`/`!==` instead of truthiness), `??` instead of `||` for defaults, early returns instead of else blocks, self-closing JSX tags, and removal of unnecessary JSX fragments. `LogLevel` in react-virtuoso is changed from a TypeScript enum to a const object — the named exports (`LogLevel.DEBUG`, etc.) work identically, but enum reverse-mapping (`LogLevel[0]`) is no longer supported.

## 4.18.1

### Patch Changes

- [#1328](https://github.com/petyosi/react-virtuoso/pull/1328) [`2d2c1c5`](https://github.com/petyosi/react-virtuoso/commit/2d2c1c56d72ae0c05e54d8e393a42b96d9603175) Thanks [@petyosi](https://github.com/petyosi)! - Fix missing type for table

## 4.18.0

### Minor Changes

- [#1318](https://github.com/petyosi/react-virtuoso/pull/1318) [`8d47a4d`](https://github.com/petyosi/react-virtuoso/commit/8d47a4d8a7ecdd4caa36eb336b6921738d73f425) Thanks [@petyosi](https://github.com/petyosi)! - Updated API reference

## 4.17.0

### Minor Changes

- 58b9703: Add `minOverscanItemCount` prop to ensure a minimum number of items are rendered before/after the viewport, useful for tall or collapsible items where pixel-based overscan is insufficient.

## 4.16.1

### Patch Changes

- 497681b: provenance test

## 4.16.0

### Minor Changes

- 7e327d8: Added heightEstimates prop to provide per-item height estimates for more accurate initial scrollbar sizing with variable height items

## 4.15.0

### Minor Changes

- 34646ce: Support fixed size for groups in grouped virtuoso

## 4.14.1

### Patch Changes

- f4f307f: Fix bogus context attribute

## 4.14.0

### Minor Changes

- 0898bc7: Support `scrollIntoViewOnChange prop for Virtoso"

## 4.13.0

### Minor Changes

- 7ee973e: Support table grouping

## 4.12.8

### Patch Changes

- dbe93a0: Follow output works with fixedItemHeight set

## 4.12.7

### Patch Changes

- a04ba00: Fix for prepend items flickering

## 4.12.6

### Patch Changes

- bb0402e: Support window scrolling to iframe react portals

## 4.12.5

### Patch Changes

- b1d4519: Revert node requirements

## 4.12.4

### Patch Changes

- fdbf0c5: Updated to latest tooling
- fdbf0c5: correct TS types for custom component, context is always passed
