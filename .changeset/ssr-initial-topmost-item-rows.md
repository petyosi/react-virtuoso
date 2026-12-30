---
'react-virtuoso': patch
---

Render the correct rows in the server markup when `initialItemCount` and `initialTopMostItemIndex` are used with `totalCount` and no `data`. Before, the start index was limited to the initial item count, so a list that starts at item 50 rendered rows 2, 3 and 4, and an empty list rendered rows.
