---
'react-virtuoso': patch
---

Call `endReached` again when more items load and the end of the list is still in view. A list whose items have the same height and do not fill it used to call `endReached` once and then stop loading.
