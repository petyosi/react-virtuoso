import { useState } from 'react'
import type { ComponentProps } from 'react'

import { GroupedTableVirtuoso, GroupedVirtuoso } from '../src'

const groupCounts = Array.from({ length: 20 }, () => 3)
const groupHeight = (index: number) => (index % 2 === 0 ? 30 : 50)

const components = { Table: (props: ComponentProps<'table'>) => <table {...props} style={{ borderSpacing: 0 }} /> }

export function Example() {
  const [top, setTop] = useState(150)
  return (
    <>
      <button onClick={() => setTop((value) => (value === 0 ? 150 : 0))}>Toggle viewport increase</button>
      <GroupedVirtuoso
        groupCounts={groupCounts}
        initialItemCount={60}
        increaseViewportBy={{ top, bottom: 0 }}
        groupContent={(index) => <div style={{ height: groupHeight(index), background: 'gray' }}>Group {index}</div>}
        itemContent={(index) => <div style={{ height: 20 }}>Item {index}</div>}
        style={{ height: 300 }}
      />
      <GroupedTableVirtuoso
        groupCounts={groupCounts}
        initialItemCount={60}
        increaseViewportBy={{ top, bottom: 0 }}
        components={components}
        groupContent={(index) => <td style={{ padding: 0, height: groupHeight(index), background: 'gray' }}>Group {index}</td>}
        itemContent={(index) => <td style={{ padding: 0, height: 20 }}>Item {index}</td>}
        style={{ height: 300 }}
      />
    </>
  )
}

export function WindowScroll() {
  return (
    <>
      <div style={{ height: 80 }}>Content above the list</div>
      <GroupedVirtuoso
        useWindowScroll
        initialItemCount={60}
        groupCounts={groupCounts}
        increaseViewportBy={{ top: 150, bottom: 0 }}
        groupContent={(index) => <div style={{ height: groupHeight(index), background: 'gray' }}>Group {index}</div>}
        itemContent={(index) => <div style={{ height: 20 }}>Item {index}</div>}
      />
    </>
  )
}
