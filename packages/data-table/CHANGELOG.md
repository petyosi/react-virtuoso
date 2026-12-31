# @virtuoso.dev/data-table

## 0.6.9

### Patch Changes

- [#1644](https://github.com/petyosi/react-virtuoso/pull/1644) [`4ae7415`](https://github.com/petyosi/react-virtuoso/commit/4ae741579f5aba097b6f0cfefd896c9577fd1226) Thanks [@petyosi](https://github.com/petyosi)! - Keep group headers mounted after initial measurement and when they switch between inline and sticky positioning while still rendered.

## 0.6.8

### Patch Changes

- Updated dependencies [[`650589e`](https://github.com/petyosi/react-virtuoso/commit/650589ef1ca837453dfebb32d6a95680c4233d0d)]:
  - @virtuoso.dev/reactive-engine-core@0.3.1
  - @virtuoso.dev/reactive-engine-react@1.0.0

## 0.6.7

### Patch Changes

- [#1605](https://github.com/petyosi/react-virtuoso/pull/1605) [`29cc1a9`](https://github.com/petyosi/react-virtuoso/commit/29cc1a9e6cccc4997b367cbe07ff794f0c0924d4) Thanks [@petyosi](https://github.com/petyosi)! - Observe sizes, and run smooth scroll frames, in the window that owns the table or masonry. A component rendered through a React portal into a popup now renders while its opener is in the background.

## 0.6.6

### Patch Changes

- [#1596](https://github.com/petyosi/react-virtuoso/pull/1596) [`364d573`](https://github.com/petyosi/react-virtuoso/commit/364d573d781c0226872b1f3ff975ac0555e85336) Thanks [@petyosi](https://github.com/petyosi)! - Store the measured height of a row that first renders at the estimated height of the unmeasured rows. Before, the table skipped that measurement, and a later measurement of the row above could move an older, smaller height onto the row. The next row then overlapped it until the data changed.

## 0.6.5

### Patch Changes

- Updated dependencies [[`9e0bdf8`](https://github.com/petyosi/react-virtuoso/commit/9e0bdf8efbc0b47c5842afc2feb344ddaae3160b)]:
  - @virtuoso.dev/reactive-engine-core@0.3.0
  - @virtuoso.dev/reactive-engine-react@1.0.0

## 0.6.4

### Patch Changes

- [#1580](https://github.com/petyosi/react-virtuoso/pull/1580) [`273c87a`](https://github.com/petyosi/react-virtuoso/commit/273c87af3e87a7831a09dc200c97cd2b302376b1) Thanks [@petyosi](https://github.com/petyosi)! - Render the right columns when a table with `useWindowScroll` or `customScrollParent` scrolls sideways inside its own root.

## 0.6.3

### Patch Changes

- [#1569](https://github.com/petyosi/react-virtuoso/pull/1569) [`c057a21`](https://github.com/petyosi/react-virtuoso/commit/c057a21a326ac07c5b73056025ff7924a99e8b51) Thanks [@petyosi](https://github.com/petyosi)! - Render rows again in environments without layout, such as jsdom tests. The 0.6.2 hidden-ancestor guard skipped every resize entry when an element had no client rects, which jsdom reports for every element, so tables in jsdom tests rendered no rows. The guard now also requires the entry to report a zero size.

## 0.6.2

### Patch Changes

- [#1565](https://github.com/petyosi/react-virtuoso/pull/1565) [`0a691e0`](https://github.com/petyosi/react-virtuoso/commit/0a691e02d33d000b7d43c280ce18652611d1d858) Thanks [@petyosi](https://github.com/petyosi)! - Keep the rows of a data table whose ancestor is hidden with `display: none`. The table no longer records zero sizes while hidden, so it renders its rows again when the ancestor shows, and development builds no longer throw a zero-size error.

## 0.6.1

### Patch Changes

- Updated dependencies [[`fcb22cb`](https://github.com/petyosi/react-virtuoso/commit/fcb22cb8d07b0000c2b887e9cac9354c931c9256)]:
  - @virtuoso.dev/reactive-engine-core@0.2.1
  - @virtuoso.dev/reactive-engine-react@1.0.0

## 0.6.0

### Minor Changes

- [#1513](https://github.com/petyosi/react-virtuoso/pull/1513) [`e1735dc`](https://github.com/petyosi/react-virtuoso/commit/e1735dcfe028790d58f7dc64d3ba9b88ae7e8b68) Thanks [@petyosi](https://github.com/petyosi)! - Keep the measured column header at its natural width when a consumer style stretches it with flex-grow or a percentage width. The header's measured width is the column's base width, so a stretched header used to record its grown width as the base, and grow columns never gave the extra width back when the table narrowed. Consumers can set fixed and minimum base widths on the intrinsic header surface.

  Add `containerProps` to `ColumnHeader` for styles, event handlers, and accessibility attributes that must cover the full rendered column width without changing its intrinsic measurement.

## 0.5.1

### Patch Changes

- Updated dependencies [[`22ac6c5`](https://github.com/petyosi/react-virtuoso/commit/22ac6c5e69314e4113046a7da4bcadde2a082b25)]:
  - @virtuoso.dev/reactive-engine-core@0.2.0
  - @virtuoso.dev/reactive-engine-react@1.0.0

## 0.5.0

### Minor Changes

- [#1501](https://github.com/petyosi/react-virtuoso/pull/1501) [`64e187e`](https://github.com/petyosi/react-virtuoso/commit/64e187e3d65b3e8d4a3882832be41cbdd427b189) Thanks [@petyosi](https://github.com/petyosi)! - Add controlled table/card presentation with custom card content and operation headers. Cards use automatically measured uniform CSS layouts, with measurements separate from table rows. Preserve the model and its operations across switches, and support existing scrolling and loading APIs. Grouped data remains table-only.

## 0.4.0

### Minor Changes

- [#1491](https://github.com/petyosi/react-virtuoso/pull/1491) [`bbf108f`](https://github.com/petyosi/react-virtuoso/commit/bbf108fad247b8190109492bfce5728d24ec021c) Thanks [@deshiknaves](https://github.com/deshiknaves)! - Add `model.updateData(data)` for applying a same-shape data snapshot (same length, same rows and stable row keys at the same indices) without resetting the known row-size tree, so mounted cells keep their DOM nodes and local state (focused inputs, popovers, etc.) across the update. `setData()` is unchanged and still resets the size tree.

## 0.3.5

### Patch Changes

- [#1484](https://github.com/petyosi/react-virtuoso/pull/1484) [`7800931`](https://github.com/petyosi/react-virtuoso/commit/78009318353b4cffe314ccc785925b03853c0c5a) Thanks [@Guflly](https://github.com/Guflly)! - Keep grouped row measurements accurate after local model data updates.

## 0.3.4

### Patch Changes

- Updated dependencies [[`744eb1e`](https://github.com/petyosi/react-virtuoso/commit/744eb1e1015bc8dcb9da6c5a71bb6abdf4d86147), [`e6cef21`](https://github.com/petyosi/react-virtuoso/commit/e6cef21e45bbe37d2cc83f69fe0c0f8c6ae4cdf8)]:
  - @virtuoso.dev/reactive-engine-core@0.1.2
  - @virtuoso.dev/reactive-engine-react@0.3.2

## 0.3.3

### Patch Changes

- Updated dependencies [[`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1), [`a563e58`](https://github.com/petyosi/react-virtuoso/commit/a563e581ce6df68b52da897bb4e46600436e8de1)]:
  - @virtuoso.dev/reactive-engine-core@0.1.1
  - @virtuoso.dev/reactive-engine-react@0.3.1

## 0.3.2

### Patch Changes

- Updated dependencies [[`6305890`](https://github.com/petyosi/react-virtuoso/commit/6305890d8b2432990d67d64635f938f22ff0f301), [`6305890`](https://github.com/petyosi/react-virtuoso/commit/6305890d8b2432990d67d64635f938f22ff0f301)]:
  - @virtuoso.dev/reactive-engine-react@0.3.0
  - @virtuoso.dev/reactive-engine-core@0.1.0

## 0.3.1

### Patch Changes

- [`c6bcd5a`](https://github.com/petyosi/react-virtuoso/commit/c6bcd5ad6e6ba2c6db6aaa1af85542efb629172f) Thanks [@petyosi](https://github.com/petyosi)! - Apply `className` only to the internal scroller in default scroll mode, preventing duplicate wrapper styling on the layout root.

## 0.3.0

### Minor Changes

- [#1448](https://github.com/petyosi/react-virtuoso/pull/1448) [`b019057`](https://github.com/petyosi/react-virtuoso/commit/b01905744d0d4525c892df60deb284300dc8ffc3) Thanks [@petyosi](https://github.com/petyosi)! - Add column-level `grow` sizing so selected columns can absorb leftover table width by ratio while compact columns keep their base widths. Header end slots now align to the rendered edge of grown columns, which keeps sortable header buttons visually anchored at the column boundary.

  The data-table docs, shadcn registry wrapper, and data-table skill guidance now also cover wrapper-owned styling surfaces, flex-height table layouts, explicit headers for display-only columns, and model-owned sort/filter/search state.

## 0.2.0

### Minor Changes

- [#1440](https://github.com/petyosi/react-virtuoso/pull/1440) [`ad7f2b0`](https://github.com/petyosi/react-virtuoso/commit/ad7f2b0d03567d7dd98433a67223bc36b8c7443c) Thanks [@petyosi](https://github.com/petyosi)! - Add id-based data table columns for display-only and computed values, keep
  table-only props off DOM elements, and avoid disposing reactive engines during
  React 18 StrictMode's development-only effect replay.

### Patch Changes

- Updated dependencies [[`ad7f2b0`](https://github.com/petyosi/react-virtuoso/commit/ad7f2b0d03567d7dd98433a67223bc36b8c7443c)]:
  - @virtuoso.dev/reactive-engine-react@0.2.4

## 0.1.4

### Patch Changes

- Updated dependencies [[`5f90dfd`](https://github.com/petyosi/react-virtuoso/commit/5f90dfd83a4acb5b1f0d30ff19190c98d1591443)]:
  - @virtuoso.dev/reactive-engine-core@0.0.8
  - @virtuoso.dev/reactive-engine-react@0.2.3

## 0.1.3

### Patch Changes

- [`4782bf1`](https://github.com/petyosi/react-virtuoso/commit/4782bf19f8c000d0f1f46bcad69c6b1375644d33) Thanks [@petyosi](https://github.com/petyosi)! - Refresh external scroll measurements while scrolling so tables stay aligned when content before them changes height.

- [`de57c35`](https://github.com/petyosi/react-virtuoso/commit/de57c354a685e584ff21d267c7b9a9beed10cb13) Thanks [@petyosi](https://github.com/petyosi)! - Fix custom scroll parent height estimation when a table starts below the external viewport.

  Extend reactive engine `combine` typings for larger tuples used by data table internals.

- Updated dependencies [[`de57c35`](https://github.com/petyosi/react-virtuoso/commit/de57c354a685e584ff21d267c7b9a9beed10cb13)]:
  - @virtuoso.dev/reactive-engine-core@0.0.7
  - @virtuoso.dev/reactive-engine-react@0.2.2

## 0.1.2

### Patch Changes

- [`23cde5a`](https://github.com/petyosi/react-virtuoso/commit/23cde5aa1bce42b337cc914abb035d69852d80c6) Thanks [@petyosi](https://github.com/petyosi)! - Fix sticky table headers when `customScrollParent` or `useWindowScroll` is used with wrappers that apply horizontal overflow styles.

## 0.1.1

### Patch Changes

- [`06f253a`](https://github.com/petyosi/react-virtuoso/commit/06f253a9c69fd145165534f79fe5fad721e7ed6d) Thanks [@petyosi](https://github.com/petyosi)! - Fix Data Table scroll behavior in sticky-column, external-scroller, and window-scroll layouts.
  - Match sticky column hover transitions with the rest of the row in the shadcn wrapper.
  - Avoid rendering the internal scrollbar overlay when `customScrollParent` or `useWindowScroll` owns scrolling.
  - Restore row virtualization for `useWindowScroll` by measuring against the window viewport instead of the table wrapper height.

## 0.1.0

### Minor Changes

- [#1412](https://github.com/petyosi/react-virtuoso/pull/1412) [`94338de`](https://github.com/petyosi/react-virtuoso/commit/94338dec93fba3f52532b8f7af3958856eee2bcc) Thanks [@petyosi](https://github.com/petyosi)! - Release `@virtuoso.dev/data-table` 0.1.0 as the first stable version. The package provides row and column virtualization, grouped rows, sticky columns, remote loading, column resize/reorder/visibility, dynamic columns, and state persistence.

  Bump `@virtuoso.dev/reactive-engine-core` and `@virtuoso.dev/reactive-engine-react` for SSR support required by the data table: synchronous engine creation in `EngineProvider` and an `isDisposed` flag on `Engine`.

### Patch Changes

- Updated dependencies [[`94338de`](https://github.com/petyosi/react-virtuoso/commit/94338dec93fba3f52532b8f7af3958856eee2bcc)]:
  - @virtuoso.dev/reactive-engine-core@0.0.6
  - @virtuoso.dev/reactive-engine-react@0.2.2
