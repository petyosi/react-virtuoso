import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

test.describe('endReached with items that do not fill the list', () => {
  test('loads pages until the list is full, then waits for a scroll', async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'end-reached-short-list')
    const indices = page.getByTestId('end-reached-indices')
    // 50px items in a 500px list - 12 items are the first page that overflows it
    const scroller = page.getByTestId('virtuoso-scroller')
    await expect.poll(() => scroller.evaluate((el) => el.scrollHeight)).toBe(600)
    await expect(indices).toHaveText('2,5,8')

    await scroller.evaluate((el) => {
      el.scrollTo({ top: el.scrollHeight })
    })
    await expect(indices).toHaveText('2,5,8,11')
  })

  test('waits for the sizes of the new items when there are top items', async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'end-reached-top-items')
    const scroller = page.getByTestId('virtuoso-scroller')
    // 3 items of 50px and 3 of 400px
    await expect.poll(() => scroller.evaluate((el) => el.scrollHeight)).toBe(1350)
    await page.waitForTimeout(200)
    await expect(page.getByTestId('end-reached-indices')).toHaveText('2')
  })
})
