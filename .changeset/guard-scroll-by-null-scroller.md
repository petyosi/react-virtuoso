---
'react-virtuoso': patch
---

Fix a crash, `Cannot read properties of null (reading 'scrollBy')`, when items are prepended while a custom `Scroller` re-renders. A `Scroller` that passes its ref through an inline callback, for example to merge refs, has that ref detached during the re-render. The prepend compensation then ran before React attached the ref again. The compensation is now held and applied once the ref is set, before the browser paints, so the list neither crashes nor jumps.
