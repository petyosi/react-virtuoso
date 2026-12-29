import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

test.describe('server-rendered list hydrated while empty', () => {
  test.beforeEach(async ({ baseURL, page }) => {
    await navigateToExample(page, baseURL, 'ssr-late-items')
    await page.waitForTimeout(100)
  })

  test('renders the items that come in afterwards', async ({ page }) => {
    const items = page.locator('[data-testid=virtuoso-item-list] > div')
    await expect(items).toHaveCount(0)

    await page.locator('data-testid=load-items').click()

    await expect(items).toHaveCount(10)
    await expect(items.first()).toHaveText('Item 0')
    await expect(items.last()).toHaveText('Item 9')
  })
})
