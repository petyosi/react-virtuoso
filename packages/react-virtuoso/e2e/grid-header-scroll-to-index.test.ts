import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

import type { Page } from '@playwright/test'

function distanceFromScrollerTop(page: Page, index: number) {
  return page.evaluate((index) => {
    const scroller = document.querySelector('[data-testid=virtuoso-scroller]')!
    const item = document.querySelector(`[data-testid=virtuoso-item-list] [data-index="${index}"]`)
    return item === null ? null : item.getBoundingClientRect().top - scroller.getBoundingClientRect().top
  }, index)
}

test.describe('grid with a header', () => {
  test.beforeEach(async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'grid-header-scroll-to-index')
  })

  test('starts with the initial item at the top', async ({ page }) => {
    await expect.poll(() => distanceFromScrollerTop(page, 40)).toBe(0)
  })

  test('scrolls an item to the top', async ({ page }) => {
    await expect.poll(() => distanceFromScrollerTop(page, 40)).not.toBeNull()
    await page.getByTestId('scroll-to-60').click()
    await expect.poll(() => distanceFromScrollerTop(page, 60)).toBe(0)
  })
})
