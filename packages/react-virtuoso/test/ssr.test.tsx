import { JSDOM } from 'jsdom'
/**
 * @jest-environment node
 */
import ReactDOMServer from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GroupedVirtuoso, Virtuoso } from '../src/Virtuoso'
import { VirtuosoGrid } from '../src/VirtuosoGrid'

describe('SSR List', () => {
  it('renders 30 items', () => {
    const html = ReactDOMServer.renderToString(<Virtuoso id="root" initialItemCount={30} totalCount={20000} />)
    const { document } = new JSDOM(html).window

    expect(document.querySelector('#root > div > div')!.getAttribute('style')).not.toMatch('visibility:hidden')
    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(30)
  })

  it('renders 30 grid items', () => {
    const html = ReactDOMServer.renderToString(<VirtuosoGrid id="root" initialItemCount={30} totalCount={20000} />)
    const { document } = new JSDOM(html).window
    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(30)
    expect(document.querySelector('#root > div > div > div')?.innerHTML).toEqual('Item 0')
  })

  it('renders 30 grid items with offset', () => {
    const html = ReactDOMServer.renderToString(
      <VirtuosoGrid id="root" initialItemCount={30} initialTopMostItemIndex={10} totalCount={20000} />
    )
    const { document } = new JSDOM(html).window
    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(30)
    expect(document.querySelector('#root > div > div > div')?.innerHTML).toEqual('Item 10')
  })

  it('renders 30 items with offset', () => {
    const html = ReactDOMServer.renderToString(
      <Virtuoso
        data={[
          0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
          35, 36, 37, 38, 39, 40,
        ]}
        id="root"
        initialItemCount={30}
        initialTopMostItemIndex={10}
        itemContent={(_: number, item: any) => `Item ${item}`}
        totalCount={20000}
      />
    )
    const { document } = new JSDOM(html).window

    //   expect(document.querySelector('#root > div > div')!.getAttribute('style')).not.toMatch('visibility:hidden')
    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(30)
    expect(document.querySelector('#root > div > div > div')?.innerHTML).toEqual('Item 10')
  })

  describe('initialTopMostItemIndex with totalCount and no data', () => {
    function serverRows(totalCount: number, initialTopMostItemIndex: number) {
      const html = ReactDOMServer.renderToString(
        <Virtuoso
          initialItemCount={3}
          initialTopMostItemIndex={initialTopMostItemIndex}
          itemContent={(index) => `Row ${index}`}
          totalCount={totalCount}
        />
      )
      return html.match(/Row \d+/g) ?? []
    }

    it('renders the items from the initial index', () => {
      expect(serverRows(100, 50)).toEqual(['Row 50', 'Row 51', 'Row 52'])
    })

    it('does not render past the last item', () => {
      expect(serverRows(100, 99)).toEqual(['Row 99'])
    })

    it('renders no items when the list is empty', () => {
      expect(serverRows(0, 0)).toEqual([])
    })
  })

  it('renders 3 groups and their children', () => {
    const html = ReactDOMServer.renderToString(<GroupedVirtuoso groupCounts={[10, 10, 10, 10, 10]} id="root" initialItemCount={25} />)
    const { document } = new JSDOM(html).window

    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(28)
  })

  it('renders 3 groups and their children (edge case)', () => {
    const html = ReactDOMServer.renderToString(<GroupedVirtuoso groupCounts={[10, 10, 10, 10, 10]} id="root" initialItemCount={30} />)
    const { document } = new JSDOM(html).window

    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(33)
  })

  it('renders 30 items in window scroller mode', () => {
    const html = ReactDOMServer.renderToString(<Virtuoso id="root" initialItemCount={30} totalCount={20000} useWindowScroll />)
    const { document } = new JSDOM(html).window

    expect(document.querySelector('#root > div > div')!.childElementCount).toEqual(30)
  })
})
