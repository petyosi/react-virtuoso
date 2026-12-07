---
'@virtuoso.dev/data-table': patch
---

Store the measured height of a row that first renders at the estimated height of the unmeasured rows. Before, the table skipped that measurement, and a later measurement of the row above could move an older, smaller height onto the row. The next row then overlapped it until the data changed.
