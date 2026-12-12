---
'react-virtuoso': patch
---

Allow a custom `TableBody` to render a `div` instead of a `tbody`, keeping its forwarded `ref` typed to the chosen element. Type it with `TableComponents<Data, Context, HTMLDivElement>['TableBody']`; `tbody` stays the default.
