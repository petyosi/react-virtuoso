---
'react-virtuoso': patch
---

Fix a jump back down when scrolling up through a list with nested window-scrolling Virtuosos. The first measurement of a nested list no longer scrolls the window by the full height of the list.
