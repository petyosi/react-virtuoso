---
'react-virtuoso': patch
---

Keep a list from entering scroll seek mode while it scrolls to its `initialTopMostItemIndex`. The scroll velocity is now measured from the last position of the list, so the first scroll after the initial location is not measured from the top of the list.
