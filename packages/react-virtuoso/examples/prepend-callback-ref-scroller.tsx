import * as React from 'react'
import { useState } from 'react'

import { Virtuoso } from '../src'

import type { Components } from '../src'

const itemContent = (index: number) => <div style={{ borderBottom: '1px solid #ccc', height: 50 }}>Item {index}</div>

// Merging the forwarded ref through an inline callback makes React detach the ref (set it to null) on every
// re-render, and attach it again only after the list's layout effects have run.
const Scroller: Components<unknown, { count: number }>['Scroller'] = React.forwardRef(function Scroller(
  { context: _context, ...props },
  ref
) {
  const localRef = React.useRef<HTMLDivElement | null>(null)
  return (
    <div
      {...props}
      ref={(el) => {
        localRef.current = el
        if (typeof ref === 'function') {
          ref(el)
        } else if (ref) {
          ref.current = el
        }
      }}
    />
  )
})

const components = { Scroller }

export function Example() {
  const [count, setCount] = useState(100)
  const [firstItemIndex, setFirstItemIndex] = useState(10000)
  const prepend = () => {
    setCount((val) => val + 20)
    setFirstItemIndex((val) => val - 20)
  }
  return (
    <div>
      <button data-testid="prepend" onClick={prepend}>
        Prepend 20 items
      </button>
      {/* The changing context re-renders the Scroller in the same commit as the prepend. */}
      <Virtuoso
        components={components}
        context={{ count }}
        firstItemIndex={firstItemIndex}
        itemContent={itemContent}
        style={{ height: 300 }}
        totalCount={count}
      />
    </div>
  )
}
