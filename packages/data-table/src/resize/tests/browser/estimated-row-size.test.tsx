import { useState, useSyncExternalStore } from 'react'

import { describe, expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

import { Cell, VirtuosoDataTable } from '../../..'
import { Column } from '../../../columns/Column'
import { ColumnHeader } from '../../../columns/ColumnHeader'
import { localModel } from '../../../model/local-model'

const HEADER_HEIGHT = 34
/** The height of a row in its first frame, before its content settles. */
const FIRST_FRAME_ROW_HEIGHT = 37
const ROW_HEIGHT = 61
const CONTAINER_HEIGHT = 360
const CONTAINER_WIDTH = 300
const ITEM_COUNT = 20
/** The rows that fill the viewport while each row is at its first-frame height. */
const FIRST_FRAME_ROW_COUNT = Math.ceil((CONTAINER_HEIGHT - HEADER_HEIGHT) / FIRST_FRAME_ROW_HEIGHT)

const readySelector = '[data-testid=virtuoso-table-root][data-ready]'
const rowSelector = '[data-testid=virtuoso-table-row]'
const SCROLLER_SELECTOR = '[data-testid=virtuoso-table-scroller]'

interface DataItem {
  id: number
  name: string
}

const ITEMS: DataItem[] = Array.from({ length: ITEM_COUNT }, (_, i) => ({ id: i, name: `Item ${i}` }))

/** The rows are short until the test settles them, like content that finishes its layout after the first frame. */
function createSettleStore() {
  let settled = false
  const listeners = new Set<() => void>()
  return {
    settle: () => {
      settled = true
      for (const listener of listeners) {
        listener()
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    isSettled: () => settled,
  }
}

type SettleStore = ReturnType<typeof createSettleStore>

function SettlingCell({ store, name }: { store: SettleStore; name: string }) {
  const settled = useSyncExternalStore(store.subscribe, store.isSettled)
  return <div style={{ height: settled ? ROW_HEIGHT : FIRST_FRAME_ROW_HEIGHT }}>{name}</div>
}

function TestTable({ store }: { store: SettleStore }) {
  const [model] = useState(() => localModel<DataItem>({ data: ITEMS }))
  return (
    <VirtuosoDataTable style={{ height: CONTAINER_HEIGHT, width: CONTAINER_WIDTH }} model={model}>
      <Column field="name">
        <ColumnHeader>{() => <div style={{ height: HEADER_HEIGHT }}>Name</div>}</ColumnHeader>
        <Cell>{({ cellValue }) => <SettlingCell store={store} name={String(cellValue)} />}</Cell>
      </Column>
    </VirtuosoDataTable>
  )
}

/** The distance of each mounted row from the row above it. A gap other than `ROW_HEIGHT` is an overlap or a hole. */
function rowGaps(container: HTMLElement) {
  const rows = [...container.querySelectorAll<HTMLElement>(rowSelector)]
    .map((row) => ({ index: Number(row.dataset.index), top: row.getBoundingClientRect().top }))
    .sort((a, b) => a.index - b.index)
  return rows.slice(1).map((row, position) => ({ index: row.index, gap: row.top - rows[position]!.top }))
}

async function twoFrames() {
  for (let frame = 0; frame < 2; frame++) {
    // oxlint-disable-next-line no-await-in-loop
    await new Promise((resolve) => {
      requestAnimationFrame(resolve)
    })
  }
}

describe('rows whose first frame is shorter than their settled height', () => {
  // A row that mounts at the estimated size of the unmeasured tail reports a size equal to that estimate.
  // The size tree must still store that size, or a later range insert moves the stale first measurement onto the row.
  // A two-row step mounts the next measured row and the first estimated row in one batch.
  test('keeps every row one row height below the row above while scrolling two rows at a time', async () => {
    const store = createSettleStore()
    const screen = await render(<TestTable store={store} />)
    await expect.poll(() => screen.container.querySelector(readySelector)).not.toBeNull()
    await expect.poll(() => screen.container.querySelectorAll(rowSelector).length).toBe(FIRST_FRAME_ROW_COUNT)
    store.settle()

    const scroller = screen.container.querySelector<HTMLElement>(SCROLLER_SELECTOR)!
    const maxScrollTop = HEADER_HEIGHT + ITEM_COUNT * ROW_HEIGHT - CONTAINER_HEIGHT
    for (let scrollTop = 2 * ROW_HEIGHT; scrollTop < maxScrollTop + 2 * ROW_HEIGHT; scrollTop += 2 * ROW_HEIGHT) {
      const target = Math.min(scrollTop, maxScrollTop)
      scroller.scrollTop = target
      const lastVisibleIndex = Math.min(ITEM_COUNT - 1, Math.floor((target + CONTAINER_HEIGHT - HEADER_HEIGHT - 1) / ROW_HEIGHT))
      // oxlint-disable-next-line no-await-in-loop
      await expect.poll(() => screen.container.querySelector(`${rowSelector}[data-index="${lastVisibleIndex}"]`)).not.toBeNull()
      // oxlint-disable-next-line no-await-in-loop
      await twoFrames()
      expect(rowGaps(screen.container).filter(({ gap }) => gap !== ROW_HEIGHT)).toStrictEqual([])
    }
  })
})
