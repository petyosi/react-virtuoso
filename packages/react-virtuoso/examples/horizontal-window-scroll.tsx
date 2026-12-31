import * as React from 'react'

import { Virtuoso } from '../src'

import type { VirtuosoHandle } from '../src'

const components = {
  Footer: () => (
    <div id="footer" style={{ width: 120 }}>
      End of list
    </div>
  ),
  Header: () => (
    <div id="header" style={{ width: 80 }}>
      Start
    </div>
  ),
}

export function Example() {
  const ref = React.useRef<VirtuosoHandle>(null)
  const [parent, setParent] = React.useState<HTMLDivElement | null>(null)
  const params = new URLSearchParams(window.location.search)
  const custom = params.get('scroll') === 'custom'
  const internal = params.get('scroll') === 'internal'

  return (
    <>
      <div style={{ position: 'fixed', top: 0, zIndex: 1 }}>
        <button id="middle" onClick={() => ref.current!.scrollToIndex({ align: 'start', index: 40 })}>
          Item 40
        </button>
        <button id="last" onClick={() => ref.current!.scrollToIndex({ align: 'end', index: 99 })}>
          Last item
        </button>
      </div>
      <div id="parent" ref={setParent} style={{ marginTop: 48, ...(custom ? { overflow: 'auto', width: 400 } : {}) }}>
        <div style={{ paddingInlineStart: 60 }}>
          {parent && (
            <Virtuoso
              components={components}
              {...(custom ? { customScrollParent: parent } : {})}
              horizontalDirection
              itemContent={(index) => <div style={{ width: 100 }}>Item {index}</div>}
              ref={ref}
              style={{ height: 80, width: internal ? 400 : undefined }}
              totalCount={100}
              useWindowScroll={!custom && !internal}
            />
          )}
        </div>
      </div>
    </>
  )
}
