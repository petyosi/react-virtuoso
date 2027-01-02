---
'@virtuoso.dev/reactive-engine-storage': patch
---

Escape `;`, `%`, control characters, and leading or trailing whitespace in cookie values, so a cell whose value contains a semicolon is restored from its cookie.
