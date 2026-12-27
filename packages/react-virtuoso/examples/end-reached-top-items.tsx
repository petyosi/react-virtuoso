import { useState } from 'react'

import { Virtuoso } from '../src'

function generateItems(length: number) {
  return Array.from({ length }, (_, index) => `Item ${index}`)
}

const itemContent = (index: number, data: string) => {
  return <div style={{ height: index < 3 ? 50 : 400 }}>{data}</div>
}

// The second page is taller than the first one and fills the list. The top item is measured
// separately from the other items, and must not trigger endReached before they are measured.
export function Example() {
  const [data, setData] = useState(() => generateItems(3))
  const [reachedIndices, setReachedIndices] = useState<number[]>([])

  const loadMore = (index: number) => {
    setReachedIndices((indices) => [...indices, index])
    setTimeout(() => {
      setData(generateItems(6))
    }, 20)
  }

  return (
    <div>
      <div data-testid="end-reached-indices">{reachedIndices.join(',')}</div>
      <Virtuoso data={data} endReached={loadMore} itemContent={itemContent} style={{ height: 800 }} topItemCount={1} />
    </div>
  )
}
