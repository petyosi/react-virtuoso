import * as React from 'react'

import { Virtuoso } from '../src'

/**
 * Type in an input, scroll away with the mouse wheel, and continue typing.
 * The item with the focused input stays mounted, and the browser scrolls back to it.
 */
export function Example() {
  const [focusedIndex, setFocusedIndex] = React.useState<null | number>(null)

  return (
    <Virtuoso
      itemContent={(index) => (
        <div style={{ height: 40 }}>
          <input
            aria-label={`Input ${index}`}
            onBlur={(event) => {
              // the input is still the active element if the blur comes from switching to another window
              if (document.activeElement !== event.currentTarget) {
                setFocusedIndex(null)
              }
            }}
            onFocus={() => {
              setFocusedIndex(index)
            }}
          />
        </div>
      )}
      keepMountedIndices={focusedIndex === null ? [] : [focusedIndex]}
      style={{ height: 300 }}
      totalCount={1000}
    />
  )
}
