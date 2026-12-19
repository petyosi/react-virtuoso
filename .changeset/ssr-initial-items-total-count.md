---
'react-virtuoso': patch
---

Fix `Virtuoso` rendering the wrong initial items on the server when `initialItemCount` and `initialTopMostItemIndex` are used with `totalCount` instead of `data`. The initial items now start at `initialTopMostItemIndex`, and no items are rendered past `totalCount`.
