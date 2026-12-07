import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

for (const [index, name] of ['list', 'table'].entries()) {
  for (const [scrollTop, groupIndex] of [
    [550, 5],
    [660, 6],
    [100, 1],
  ] as const) {
    test(`${name} keeps the sticky header and item positions at ${scrollTop}`, async ({ baseURL, page }) => {
      await navigateToExample(page, baseURL, 'grouped-viewport-increase')
      const scroller = page.getByTestId('virtuoso-scroller').nth(index)
      await expect.poll(() => scroller.evaluate((el) => el.scrollHeight)).toBe(2000)
      await scroller.evaluate((el, top) => el.scrollTo({ top }), scrollTop)
      await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBe(scrollTop)
      const firstGroup = () =>
        scroller
          .locator('[data-item-group-index]')
          .first()
          .evaluate((el) => (el as HTMLElement).dataset.itemGroupIndex)
      await expect.poll(firstGroup).not.toBe(String(groupIndex))

      const header = scroller.locator(`[data-item-index="${groupIndex}"]:not([data-item-group-index])`)
      await expect(header).toBeVisible()
      const [headerBounds, scrollerBounds] = await Promise.all([header.boundingBox(), scroller.boundingBox()])
      expect(headerBounds!.y).toBeCloseTo(scrollerBounds!.y, 0)
      await expect.poll(() => scroller.evaluate((el) => el.scrollHeight)).toBe(2000)
      const previousHeader = scroller.locator(`[data-item-index="${groupIndex - 1}"]:not([data-item-group-index])`)
      await expect(previousHeader).toBeHidden()

      const item = scroller.locator(`[data-item-group-index="${groupIndex}"]`).last()
      const before = await item.boundingBox()
      await page.getByRole('button', { name: 'Toggle viewport increase' }).click()
      // A smaller viewport does not evict already rendered items until the range moves.
      await scroller.evaluate((el, top) => el.scrollTo({ top: top + 600 }), scrollTop)
      await expect.poll(firstGroup).toBe(String(groupIndex + 6))
      await scroller.evaluate((el, top) => el.scrollTo({ top }), scrollTop)
      await expect.poll(firstGroup).toBe(String(groupIndex))
      const after = await item.boundingBox()
      expect(after!.y).toBeCloseTo(before!.y, 0)
      expect(await scroller.evaluate((el) => el.scrollHeight)).toBe(2000)
      expect(await scroller.evaluate((el) => el.scrollTop)).toBe(scrollTop)
      await page.getByRole('button', { name: 'Toggle viewport increase' }).click()
      await expect.poll(firstGroup).not.toBe(String(groupIndex))
      await expect(header).toBeVisible()
    })
  }
}

for (const [scrollTop, groupIndex, itemIndex, itemOffset] of [
  [550, 5, 17, 580],
  [660, 6, 20, 670],
] as const) {
  test(`window scrolling preserves grouped item offsets at ${scrollTop}`, async ({ baseURL, page }) => {
    await page.goto(`${baseURL}/?story=grouped-viewport-increase--window-scroll&mode=preview`)
    await page.waitForSelector('[data-storyloaded]')
    const scroller = page.locator('[data-virtuoso-scroller]')
    await expect.poll(() => scroller.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(2000)
    const initialBounds = await scroller.boundingBox()
    const top = initialBounds!.y
    await page.evaluate((top) => window.scrollTo({ top }), top + scrollTop)
    const header = scroller.locator(`[data-item-index="${groupIndex}"]:not([data-item-group-index])`)
    await expect(header).toBeVisible()
    await expect
      .poll(async () => {
        const bounds = await header.boundingBox()
        return bounds?.y
      })
      .toBeCloseTo(0, 0)
    const item = scroller.locator(`[data-item-index="${itemIndex}"][data-item-group-index]`)
    await expect
      .poll(async () => {
        const bounds = await item.boundingBox()
        return bounds?.y
      })
      .toBeCloseTo(itemOffset - scrollTop, 0)
    expect(await scroller.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(2000)
  })
}
