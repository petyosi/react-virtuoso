import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

// group header and items are 30px tall and the list has a 20px gap
const GAP = 20
const SIZE = 30

test.describe('grouped list with gap and equal header and item sizes', () => {
  test.beforeEach(async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'grouped-gap')
    await page.waitForTimeout(300)
  })

  for (const scrollTop of [0, 10, 25]) {
    test(`keeps the gap below the sticky group header at scrollTop ${scrollTop}`, async ({ page }) => {
      await page.evaluate((top) => {
        const scroller = document.querySelector('[data-testid=virtuoso-scroller]') as HTMLElement
        scroller.scrollTop = top
      }, scrollTop)
      await page.waitForTimeout(300)

      const itemTops = await page.evaluate(() => {
        const scroller = document.querySelector('[data-testid=virtuoso-scroller]') as HTMLElement
        const scrollerTop = scroller.getBoundingClientRect().top
        const list = document.querySelector('[data-testid=virtuoso-item-list]')!
        return Array.from(list.children)
          .slice(0, 3)
          .map((child) => Math.round(child.getBoundingClientRect().top - scrollerTop + scroller.scrollTop))
      })

      // Item 0 follows the group header and one gap
      expect(itemTops).toEqual([SIZE + GAP, 2 * (SIZE + GAP), 3 * (SIZE + GAP)])
    })
  }
})
