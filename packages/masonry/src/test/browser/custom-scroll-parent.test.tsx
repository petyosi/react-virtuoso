import { act, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import { VirtuosoMasonry } from '../../VirtuosoMasonry'

import type { VirtuosoMasonryProps } from '../../VirtuosoMasonry'
import type { Root } from 'react-dom/client'

const ITEM_HEIGHT = 50
const HEADER_HEIGHT = 100
const PARENT_HEIGHT = 300
const COLUMN_COUNT = 2

const ItemContent: VirtuosoMasonryProps<number, unknown>['ItemContent'] = ({ data }) => <div style={{ height: ITEM_HEIGHT }}>{data}</div>

interface ScrollParentProps {
  header?: ReactNode
  scrollerStyle?: CSSProperties
  useScrollParent?: boolean
}

const Header = ({ height = HEADER_HEIGHT }: { height?: number }) => <div style={{ height }}>Header</div>

const ScrollParent = ({ header = <Header />, scrollerStyle, useScrollParent = true }: ScrollParentProps) => {
  const [scrollParent, setScrollParent] = useState<HTMLDivElement | null>(null)
  return (
    <div data-testid="scroll-parent" ref={setScrollParent} style={{ height: PARENT_HEIGHT, overflowY: 'auto' }}>
      {header}
      <VirtuosoMasonry
        columnCount={COLUMN_COUNT}
        customScrollParent={useScrollParent ? scrollParent : null}
        data={Array.from({ length: 200 }, (_, index) => index)}
        ItemContent={ItemContent}
        style={scrollerStyle}
      />
    </div>
  )
}

let container: HTMLDivElement | null = null
let root: null | Root = null

afterEach(() => {
  act(() => root?.unmount())
  root = null
  container?.remove()
  container = null
  vi.unstubAllGlobals()
})

function render(node: ReactNode) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => {
    root!.render(node)
  })
  const element = container
  return {
    renderedIndexes: () => [...element.querySelectorAll<HTMLElement>('[data-index]')].map((item) => Number(item.textContent)),
    scroller: element.querySelector<HTMLElement>('[data-testid=virtuoso-scroller]')!,
    scrollParent: element.querySelector<HTMLElement>('[data-testid=scroll-parent]')!,
  }
}

test('renders the items in view of a custom scroll parent', async () => {
  const { renderedIndexes, scroller, scrollParent } = render(<ScrollParent />)

  await expect
    .poll(() => {
      scrollParent.scrollTop = HEADER_HEIGHT + 1900
      return Math.min(...renderedIndexes())
    })
    .toBeGreaterThan(30)
  // Only the items in view of the parent are rendered, not every item above them
  expect(renderedIndexes().length).toBeGreaterThan(0)
  expect(renderedIndexes().length).toBeLessThan(20)
  // The parent scrolls, the masonry's own element does not
  expect(getComputedStyle(scroller).overflowY).toBe('visible')
  expect(scroller.scrollTop).toBe(0)
})

test('measures its own scroller again when the custom scroll parent is removed', async () => {
  let setUseScrollParent: (value: boolean) => void = () => {}
  const Switchable = () => {
    const [useScrollParent, setValue] = useState(true)
    setUseScrollParent = setValue
    return <ScrollParent scrollerStyle={{ height: PARENT_HEIGHT }} useScrollParent={useScrollParent} />
  }
  const { renderedIndexes, scrollParent } = render(<Switchable />)

  await expect
    .poll(() => {
      scrollParent.scrollTop = 1000
      return Math.min(...renderedIndexes())
    })
    .toBeGreaterThan(20)

  act(() => {
    setUseScrollParent(false)
  })

  // The masonry's own scroller is at the top, so it renders the same items as one that never had a scroll parent
  const lastVisibleItem = (PARENT_HEIGHT / ITEM_HEIGHT) * COLUMN_COUNT - 1
  await expect.poll(() => [Math.min(...renderedIndexes()), Math.max(...renderedIndexes())]).toEqual([0, lastVisibleItem])
})

const nextFrame = async () => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve()
    })
  })
}

function renderWithHeader() {
  let updateHeader: (value: ReactNode) => void = () => {}
  const ChangingHeader = () => {
    const [header, setHeader] = useState<ReactNode>(<Header key="first" />)
    updateHeader = setHeader
    return <ScrollParent header={header} />
  }
  return {
    ...render(<ChangingHeader />),
    setHeader: (header: ReactNode) => {
      act(() => {
        updateHeader(header)
      })
    },
  }
}

test.each([
  { change: 'is removed', header: null, visibleRows: 6 },
  { change: 'shrinks', header: <Header height={ITEM_HEIGHT} key="first" />, visibleRows: 5 },
])('renders the items in view when the content above it $change without a scroll', async ({ header, visibleRows }) => {
  const { renderedIndexes, setHeader } = renderWithHeader()
  await expect.poll(() => renderedIndexes().length).toBe(4 * COLUMN_COUNT)

  setHeader(header)
  await expect.poll(() => renderedIndexes().length).toBe(visibleRows * COLUMN_COUNT)
})

test('follows content that is added above it later', async () => {
  const { renderedIndexes, setHeader } = renderWithHeader()
  await expect.poll(() => renderedIndexes().length).toBe(4 * COLUMN_COUNT)

  setHeader(<Header key="second" />)
  // The new header is measured before it is removed
  await nextFrame()
  await nextFrame()
  setHeader(null)
  await expect.poll(() => renderedIndexes().length).toBe(6 * COLUMN_COUNT)
})
