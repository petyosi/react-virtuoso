import { expect, test } from '@playwright/test'

import { navigateToExample } from './utils.ts'

test.describe('prepend with a Scroller that uses a callback ref', () => {
  for (const startAt of [0, 400]) {
    test(`keeps the top item in place on every frame (scrollTop ${startAt})`, async ({ baseURL, page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await navigateToExample(page, baseURL, 'prepend-callback-ref-scroller')
      await page.waitForTimeout(100)
      await page.locator('data-testid=virtuoso-scroller').evaluate((el, y) => el.scrollTo(0, y), startAt)
      await page.waitForTimeout(100)

      const frames = await page.evaluate(async () => {
        const topItem = () => {
          const current = document.querySelector('[data-testid=virtuoso-scroller]')
          if (!current) {
            return 'unmounted'
          }
          const top = current.getBoundingClientRect().top
          const row = Array.from(current.querySelectorAll('[data-item-index]')).find((r) => r.getBoundingClientRect().bottom > top + 1)
          return row ? `${(row as HTMLElement).dataset.itemIndex}@${Math.round(row.getBoundingClientRect().top - top)}` : 'blank'
        }
        const samples = [topItem()]
        await new Promise<void>((resolve) => {
          const sample = () => {
            samples.push(topItem())
            if (samples.length < 20) {
              requestAnimationFrame(sample)
            } else {
              resolve()
            }
          }
          requestAnimationFrame(sample)
          document.querySelector<HTMLButtonElement>('[data-testid=prepend]')?.click()
        })
        return samples
      })

      expect(errors).toEqual([])
      expect(new Set(frames)).toEqual(new Set([frames[0]]))
    })
  }
})
