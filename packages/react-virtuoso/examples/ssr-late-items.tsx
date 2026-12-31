import * as React from 'react'

import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { Virtuoso } from '../src'

const itemContent = (index: number) => <div style={{ height: 24 }}>Item {index}</div>

function List({ totalCount }: { totalCount: number }) {
  return (
    <Virtuoso
      initialItemCount={3}
      itemContent={itemContent}
      skipAnimationFrameInResizeObserver
      style={{ height: 240 }}
      totalCount={totalCount}
    />
  )
}

// hydrates an empty server-rendered list, the items come in afterwards
export function Example() {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const rootRef = React.useRef<null | ReturnType<typeof hydrateRoot>>(null)

  React.useEffect(() => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<List totalCount={0} />)
    hostRef.current!.append(container)
    const root = hydrateRoot(container, <List totalCount={0} />)
    rootRef.current = root
    return () => {
      container.remove()
      setTimeout(() => {
        root.unmount()
      })
    }
  }, [])

  return (
    <div>
      <button data-testid="load-items" onClick={() => rootRef.current?.render(<List totalCount={100} />)}>
        Load items
      </button>
      <div ref={hostRef} />
    </div>
  )
}
