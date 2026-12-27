---
'react-virtuoso': patch
---

Fix the position of the `Header` in lists with groups or `topItemCount` that use `useWindowScroll` or `customScrollParent`. The first sticky item no longer covers it, and there is no blank space above the list.
