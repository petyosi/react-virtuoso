import { useState } from 'react'

import { Virtuoso } from '../src'

const PAGE_SIZE = 3
const TOTAL = 30

function generateItems(length: number) {
  return Array.from({ length }, (_, index) => `Item ${index}`)
}

const itemContent = (_: number, data: string) => {
  return <div style={{ height: 50 }}>{data}</div>
}

// Regression coverage for https://github.com/petyosi/react-virtuoso/issues/1059 --
// a page of items does not fill the list, so there is nothing to scroll.
export function Example() {
  const [data, setData] = useState(() => generateItems(PAGE_SIZE))
  const [reachedIndices, setReachedIndices] = useState<number[]>([])

  const loadMore = (index: number) => {
    setReachedIndices((indices) => [...indices, index])
    setTimeout(() => {
      setData((prevData) => (prevData.length < TOTAL ? generateItems(prevData.length + PAGE_SIZE) : prevData))
    }, 20)
  }

  return (
    <div>
      <div data-testid="end-reached-indices">{reachedIndices.join(',')}</div>
      <Virtuoso data={data} endReached={loadMore} itemContent={itemContent} style={{ height: 500 }} />
    </div>
  )
}
