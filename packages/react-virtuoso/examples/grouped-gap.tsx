import * as React from 'react'

import { GroupedVirtuoso } from '../src'

import type { Components } from '../src'

const components = {
  List: React.forwardRef(({ children, style, ...props }, ref) => (
    <div ref={ref} style={{ ...style, display: 'flex', flexDirection: 'column', gap: 20 }} {...props}>
      {children}
    </div>
  )),
} satisfies Components

export function Example() {
  return (
    <GroupedVirtuoso
      components={components}
      groupContent={(index) => <div style={{ backgroundColor: 'gray', height: 30 }}>Group {index}</div>}
      groupCounts={Array.from({ length: 20 }).fill(10) as number[]}
      itemContent={(index) => <div style={{ height: 30 }}>Item {index}</div>}
      style={{ height: 300 }}
    />
  )
}
