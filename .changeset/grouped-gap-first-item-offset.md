---
'react-virtuoso': patch
---

Keep the list `gap` above the first item below the top items when the items have the same size. With `topItemCount`, that item used to slide under the last top item, and in `GroupedVirtuoso` the first item touched the sticky group header until the list scrolled a little.
