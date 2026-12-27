import * as React from 'react'

import { GroupedVirtuoso, Virtuoso } from '../src'

const components = { Header: () => <div style={{ background: 'orange', height: 120 }}>Header</div> }
const itemContent = (index: number) => <div style={{ background: 'white', height: 30 }}>Item {index}</div>

const Above = () => <div style={{ background: 'silver', height: 50 }}>Content above the list</div>

const groupProps = {
  components,
  groupContent: (index: number) => <div style={{ background: 'skyblue', height: 40 }}>Group {index}</div>,
  groupCounts: Array.from({ length: 10 }, () => 10),
  itemContent,
}

export const WindowGroups = () => (
  <>
    <Above />
    <GroupedVirtuoso {...groupProps} useWindowScroll />
  </>
)

export const WindowGroupsWithoutHeader = () => <GroupedVirtuoso {...groupProps} components={{}} useWindowScroll />

export function WindowGroupsHeaderToggle() {
  const [withHeader, setWithHeader] = React.useState(true)

  return (
    <>
      <Above />
      <button onClick={() => setWithHeader(!withHeader)} style={{ position: 'fixed', right: 0, zIndex: 2 }}>
        Toggle the header
      </button>
      <style>{'header { padding-bottom: 20px }'}</style>
      <GroupedVirtuoso {...groupProps} components={withHeader ? components : {}} headerFooterTag="header" useWindowScroll />
    </>
  )
}

export const WindowTopItems = () => (
  <>
    <Above />
    <Virtuoso components={components} itemContent={itemContent} topItemCount={2} totalCount={100} useWindowScroll />
  </>
)

export function CustomScrollParentGroups() {
  const [parent, setParent] = React.useState<HTMLDivElement | null>(null)

  return (
    <div data-testid="scroll-parent" ref={setParent} style={{ height: 500, overflowY: 'auto' }}>
      <Above />
      {parent && <GroupedVirtuoso {...groupProps} customScrollParent={parent} />}
    </div>
  )
}
