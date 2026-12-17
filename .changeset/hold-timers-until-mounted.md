---
'react-virtuoso': patch
---

Stop the timers of a list, table or grid when it unmounts. Server renders, and renders that React discards in Strict Mode, no longer start them. A smooth `scrollToIndex` that starts within 150 ms of another one now reaches its item.
