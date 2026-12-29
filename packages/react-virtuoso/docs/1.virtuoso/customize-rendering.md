---
title: Customize Rendering
description: Replace React Virtuoso's default DOM elements with custom components for full control over list rendering and styling.
position: 501
sidebar:
  label: Customize Rendering
---

The React Virtuoso component renders as several nested `DIV` elements. The default values in the `component` prop entries are `div`.

```txt
components.Scroller (div)
  |-viewport (div)
    |-header(div* headerFooterTag)
      |-components.Header
    |-components.List (div)
      |-components.Group (div+)
        |-groupItemContent
      |-components.Item (div+)
        |-itemContent
      |-components.EmptyPlaceholder
    |-footer(div*, headerFooterTag)
      |-components.Footer
    |-components.List (Top Items) (div)
      |-components.Item (div+)
        |-itemContent
      |-components.Group (div+)
        |-groupItemContent

```

Pass a custom component to the specified key in `components` to change rendering.
Notice that the `List` component must accept and pass its `ref` to the actual DOM element.
The example below adds borders to each customizable element.

:::note[Do not inline the components definitions in the prop]
If you pass the components inline and combine that with `useState`, each re-render will pass a new instance component, causing unnecessary unmounting and remounting.
Don't do

```tsx
<Virtuoso components={{ Header: () => <div></div> }} />
```

Move the components outside. If you need to capture a certain state in them, use the `context` prop.
:::

## Example with @emotion/styled

```tsx
import styled from '@emotion/styled'
import React from 'react'
import { Virtuoso } from 'react-virtuoso'

const Item = styled.div`
  border: 2px solid red;
`
const ListEl = styled.div`
  border: 1px solid blue;
`
const Header = () => 'Header'
const Footer = () => 'Footer'

const List = React.forwardRef((props, ref) => {
  return <ListEl {...props} ref={ref} />
})

export default function App() {
  return (
    <Virtuoso style={{ height: '100%' }} components={{ Item, List, Header, Footer }} totalCount={30} itemContent={(idx) => `Item ${idx}`} />
  )
}
```

## TypeScript Interfaces

The types for each component are available in the `Components` interface. The example below annotates the `Scroller` custom component:

```tsx
import { Components } from 'react-virtuoso'

const Scroller: Components['Scroller'] = React.forwardRef(({ style, children }, ref) => {
  return (
    <div style={style} ref={ref}>
      {children}
    </div>
  )
})
```

## Keep a loading placeholder at the row's current height

When a refresh replaces a tall row with a shorter skeleton, the rows below it move up. A custom `Item` can pass Virtuoso's current size to the skeleton as a CSS variable. Before a row is measured, `data-known-size` can be an estimate or zero; the example falls back to 24 pixels when no usable size is available.

```tsx
import { Virtuoso, type Components } from 'react-virtuoso'

type Row = { loading: boolean; text: string }

const components: Components<Row> = {
  Item: ({ context: _context, item, ...props }) => {
    if (!item.loading) return <div {...props} />
    const size = props['data-known-size']
    const style = { ...props.style, '--skeleton-height': Number.isFinite(size) && size > 0 ? `${size}px` : '24px' }
    return <div {...props} style={style} />
  },
}

function Results({ rows }: { rows: Row[] }) {
  return (
    <Virtuoso
      style={{ height: 400 }}
      components={components}
      data={rows}
      itemContent={(_, row) =>
        row.loading ? <div aria-hidden="true" style={{ height: 'var(--skeleton-height)', background: '#eee' }} /> : row.text
      }
    />
  )
}
```

Only the skeleton sets a height. When the refreshed text appears, Virtuoso measures its natural height, whether it grew or shrank.
