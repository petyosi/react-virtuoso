---
'@virtuoso.dev/reactive-engine-core': patch
---

Fix a lost value when a subscriber published to a stream that was already emitting. The nested publication replaced the value in the outer cycle, so nodes downstream of the stream processed the nested value twice and never received the outer one. A stream that you publish directly, or that is computed from such a stream, now keeps its own value in each cycle. Cells, and streams computed only from cells, still use the nested value. Child engines receive each value once.
