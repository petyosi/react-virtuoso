---
title: Keep Items Mounted
description: Keep chosen React Virtuoso items mounted when they scroll out of the viewport, so that a focused input retains its focus, value, and state.
sidebar:
  label: Keep Items Mounted
  order: 122
---

The list unmounts the items that scroll out of the viewport. If an item contains an input that the user is typing in, the input loses its focus and value.
Set `keepMountedIndices` to the indices of the items that should stay mounted. They retain their DOM node, focus, input value, and component state.

The example below keeps the item with the focused input mounted. Type something in an input, scroll away with the mouse wheel, and continue typing. The browser scrolls the list back to the input.

```tsx live
import { useState } from 'react'
import { Virtuoso } from 'react-virtuoso'

export default function App() {
  const [focusedIndex, setFocusedIndex] = useState(null)

  return (
    <Virtuoso
      style={{ height: '100%' }}
      totalCount={1000}
      keepMountedIndices={focusedIndex === null ? [] : [focusedIndex]}
      itemContent={(index) => (
        <div style={{ padding: '0.5rem' }}>
          <input
            placeholder={`Item ${index}`}
            onFocus={() => setFocusedIndex(index)}
            onBlur={(event) => {
              // the input is still the active element if the blur comes from switching to another window
              if (document.activeElement !== event.currentTarget) {
                setFocusedIndex(null)
              }
            }}
          />
        </div>
      )}
    />
  )
}
```

The value of the input above is lost once the input is blurred and the item scrolls away. To retain it, keep the index in the list for longer, or store the value outside of the item.

## How it works

- The indices are the ones that `itemContent` receives. If you set `firstItemIndex`, they start from it, and remain valid when you prepend items.
- Indices that are out of bounds are ignored.
- The listed items are mounted even if they have not been in the viewport yet. Each one adds to the rendering cost, so keep the list short.
- While out of the viewport, the items are transparent and absolutely positioned at their place in the list. They do not affect the position of the visible items.
- The items are not measured while they are out of the viewport. If their size changes, the list picks up the new size when they scroll back.
- `rangeChanged` and `itemsRendered` do not report the items that are out of the viewport.
- The listed items render their actual content instead of a [scroll seek placeholder](/scroll-seek-placeholders/).

Custom `Item` and `List` components should pass the `style` and `data-*` props they receive to their DOM elements. If you use `computeItemKey`, the key of an item should not change.

## Limitations

Only `Virtuoso` supports `keepMountedIndices`. `GroupedVirtuoso`, `TableVirtuoso`, `GroupedTableVirtuoso`, and `VirtuosoGrid` do not.
