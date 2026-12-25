import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

test('an input that scrolled out of the viewport keeps its focus and accepts typing', async ({ baseURL, page }) => {
  await navigateToExample(page, baseURL, 'keep-mounted-indices')
  const input = page.getByLabel('Input 2', { exact: true })
  await input.click()
  await page.keyboard.type('before')

  const scroller = page.getByTestId('virtuoso-scroller')
  const scrollHeight = await scroller.evaluate((el) => el.scrollHeight)
  await scroller.evaluate((el) => {
    el.scrollTo({ top: 4000 })
  })
  await expect(page.getByLabel('Input 100', { exact: true })).toBeInViewport()
  await expect(page.getByLabel('Input 3', { exact: true })).toHaveCount(0)
  await expect(input).toBeFocused()
  expect(await scroller.evaluate((el) => [el.scrollTop, el.scrollHeight])).toEqual([4000, scrollHeight])

  await page.keyboard.type(' after')
  await expect(input).toHaveValue('before after')
  await expect(input).toBeInViewport()
})
