import { useRef } from 'react'

import { VirtuosoGrid } from '../src'

import type { VirtuosoGridHandle } from '../src'

export function Example() {
  const ref = useRef<VirtuosoGridHandle>(null)

  return (
    <>
      <style>{`
        .grid-list { display: flex; flex-wrap: wrap; }
        .grid-item { box-sizing: border-box; height: 100px; width: 25%; }
      `}</style>
      <button data-testid="scroll-to-60" onClick={() => ref.current!.scrollToIndex({ align: 'start', index: 60 })} type="button">
        Scroll to item 60
      </button>
      <VirtuosoGrid
        components={{ Header: () => <div style={{ height: 150 }}>Header</div> }}
        initialTopMostItemIndex={40}
        itemClassName="grid-item"
        itemContent={(index) => <>Item {index}</>}
        listClassName="grid-list"
        ref={ref}
        style={{ height: 500 }}
        totalCount={200}
      />
    </>
  )
}
