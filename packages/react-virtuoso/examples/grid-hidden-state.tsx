import * as React from 'react'

import styled from '@emotion/styled'

import { VirtuosoGrid } from '../src'

import type { GridComponents, GridStateSnapshot } from '../src'

const ItemContainer = styled.div`
  box-sizing: border-box;
  padding: 5px;
  width: 25%;
  background: #f5f5f5;
  display: flex;
  flex: none;
  align-content: stretch;
`

const ItemWrapper = styled.div`
  flex: 1;
  text-align: center;
  height: 30px;
  padding: 20px;
  background: white;
`

const ListContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
` as NonNullable<GridComponents['List']>

// The grid is remounted inside a hidden tab (display: none) and shown afterwards.
export function Example() {
  const state = React.useRef<GridStateSnapshot | null>(null)
  const [key, setKey] = React.useState(0)
  const [hidden, setHidden] = React.useState(false)

  return (
    <>
      <button
        id="reload-hidden"
        onClick={() => {
          setHidden(true)
          setKey((value) => value + 1)
        }}
      >
        Reload hidden
      </button>
      <button
        id="show"
        onClick={() => {
          setHidden(false)
        }}
      >
        Show
      </button>
      <div style={{ display: hidden ? 'none' : 'block' }}>
        <VirtuosoGrid
          components={{
            Item: ItemContainer,
            List: ListContainer,
          }}
          itemContent={(index) => <ItemWrapper>Item {index}</ItemWrapper>}
          key={key}
          restoreStateFrom={state.current}
          stateChanged={(snapshot) => {
            state.current = snapshot
          }}
          style={{ height: 300, width: 1200 }}
          totalCount={1000}
        />
      </div>
    </>
  )
}
