---
'react-virtuoso': patch
---

Skip the prepend scroll compensation when the scroller element is not attached. Since prepend compensation runs in a layout effect, `scrollBy` could run before the scroller ref was set and throw `Cannot read properties of null (reading 'scrollBy')`. `scrollBy` now returns early in that case, like `scrollTo` already does.
