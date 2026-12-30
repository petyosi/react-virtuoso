---
'react-virtuoso': patch
---

Include the height of the `Header` when `VirtuosoGrid` scrolls to an item. `scrollToIndex` and `initialTopMostItemIndex` used to stop short of the item by the height of the header.
