import { act } from 'react'

import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import { VirtuosoMasonry } from '../../VirtuosoMasonry'

import type { VirtuosoMasonryProps } from '../../VirtuosoMasonry'
import type { Root } from 'react-dom/client'

const ITEM_HEIGHT = 50
const VIEWPORT_HEIGHT = 300
const COLUMN_COUNT = 2

const ItemContent: VirtuosoMasonryProps<number, unknown>['ItemContent'] = ({ data }) => <div style={{ height: ITEM_HEIGHT }}>{data}</div>

let popup: null | Window = null
let root: null | Root = null

afterEach(() => {
  act(() => root?.unmount())
  root = null
  vi.unstubAllGlobals()
  popup?.close()
  popup = null
})

test('measures a masonry rendered into a popup with the popup resize observer', async () => {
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
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  const container = popup!.document.createElement('div')
  popup!.document.body.append(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <VirtuosoMasonry
        columnCount={COLUMN_COUNT}
        data={Array.from({ length: 100 }, (_, index) => index)}
        ItemContent={ItemContent}
        style={{ height: VIEWPORT_HEIGHT }}
      />
    )
  })

  const lastVisibleItem = String((VIEWPORT_HEIGHT / ITEM_HEIGHT) * COLUMN_COUNT - 1)
  await expect.poll(() => [...container.querySelectorAll('[data-index]')].some((item) => item.textContent === lastVisibleItem)).toBe(true)
})
