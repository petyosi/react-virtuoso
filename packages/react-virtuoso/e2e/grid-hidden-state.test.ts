import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

import type { Page } from '@playwright/test'

async function remountHidden(page: Page) {
  await page.click('#reload-hidden')
  await page.waitForTimeout(200)
  await page.click('#show')
  await page.waitForTimeout(300)
  return page.evaluate(() => {
    const scroller = document.querySelector('[data-testid=virtuoso-scroller]')!
    const list = document.querySelector('[data-testid=virtuoso-item-list]')
    return { firstItem: list?.firstElementChild?.textContent, scrollTop: scroller.scrollTop }
  })
}

test.describe('grid with restored state in a hidden container', () => {
  test.beforeEach(async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'grid-hidden-state')
    await page.waitForTimeout(100)
  })

  test('restores the scroll position when the grid is shown', async ({ page }) => {
    await page.evaluate(() => {
      document.querySelector('[data-testid=virtuoso-scroller]')!.scrollTo({ top: 2000 })
    })
    await page.waitForTimeout(200)

    const expected = { firstItem: 'Item 100', scrollTop: 2000 }
    expect(await remountHidden(page)).toEqual(expected)
    // the snapshot reported after the first restore is restored as well
    expect(await remountHidden(page)).toEqual(expected)
  })
})
