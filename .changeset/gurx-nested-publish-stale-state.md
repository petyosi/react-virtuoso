---
'@virtuoso.dev/gurx': patch
---

Fix derived nodes that kept a stale value after a subscriber published during a cycle. When the outer cycle later computed a `combine`, `combineCells`, or `withLatestFrom` node, it could read the value from before the nested publication and overwrite the correct result. A running cycle now uses the values that a nested cycle gives to cells, and to signals computed from cells. A signal that you publish directly, or that is computed from such a signal, keeps its own value in each cycle.
