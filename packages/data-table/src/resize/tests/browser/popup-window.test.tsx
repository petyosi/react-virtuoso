import { createPortal } from 'react-dom'

import { afterEach, expect, test, vi } from 'vitest'
import { render } from 'vitest-browser-react'

import { Cell, Column, ColumnHeader } from '../../..'
import { LocalDataTable as VirtuosoDataTable } from '../../../tests/LocalDataTable'

const rowSelector = '[data-testid=virtuoso-table-row]'

const rows = Array.from({ length: 5 }, (_, index) => ({ name: `Row ${index}` }))

let popup: null | Window = null

afterEach(() => {
  vi.unstubAllGlobals()
  popup?.close()
  popup = null
})

test('measures a table rendered into a popup with the popup resize observer', async () => {
  popup = window.open('', '', 'width=600,height=600')
  expect(popup).not.toBeNull()
  // A background opener delivers no observations. The test runner keeps it active, so its observer is disabled instead.
  vi.stubGlobal(
    'ResizeObserver',
    class extends ResizeObserver {
      override observe() {
        // No observations are delivered from this window.
      }
    }
  )

  await render(
    createPortal(
      <VirtuosoDataTable style={{ height: 240, width: 400 }} source={rows}>
        <Column field="name">
          <ColumnHeader>{() => <span>Name</span>}</ColumnHeader>
          <Cell>{({ cellValue }) => String(cellValue)}</Cell>
        </Column>
      </VirtuosoDataTable>,
      popup!.document.body
    )
  )

  await expect.poll(() => popup!.document.querySelectorAll(rowSelector).length).toBe(rows.length)
})
