import { expect, test } from '@playwright/test'

for (const mode of ['window', 'custom', 'internal']) {
  for (const rtl of [false, true]) {
    test(`horizontal ${mode} scroll in ${rtl ? 'RTL' : 'LTR'} accounts for the header, list offset and footer`, async ({
      baseURL,
      page,
    }) => {
      // In Ladle's regular mode the story pane scrolls instead of the window.
      await page.goto(`${baseURL}/?story=horizontal-window-scroll--example&mode=preview&scroll=${mode}&rtl=${rtl}`)
      await page.waitForSelector('[data-storyloaded]')
      const scroller = page.locator('[data-virtuoso-scroller]')
      await expect(scroller).toHaveCSS('direction', rtl ? 'rtl' : 'ltr')
      if (mode !== 'internal') {
        await expect(scroller).toHaveCSS('width', '10200px')
      }
      await expect(scroller).toHaveCSS('height', '80px')
      const container = mode === 'custom' ? page.locator('#parent') : scroller
      const viewport =
        mode === 'window'
          ? { left: 0, right: await page.evaluate(() => window.innerWidth) }
          : await container.evaluate((el) => {
              const { left, right } = el.getBoundingClientRect()
              return { left, right }
            })

      await page.click('#middle')
      const middle = page.locator('[data-item-index="40"]')
      await expect(middle).toBeInViewport()
      await expect
        .poll(() => middle.evaluate((el) => Math.round(el.getBoundingClientRect().left)))
        .toBe(rtl ? viewport.right - 100 : viewport.left)

      const delta = rtl ? -2000 : 2000
      if (mode === 'window') {
        await page.evaluate((left) => window.scrollBy({ left }), delta)
      } else {
        await container.evaluate((el, left) => el.scrollBy({ left }), delta)
      }
      await expect(page.locator('[data-item-index="60"]')).toBeInViewport()
      await expect(middle).not.toBeAttached()

      await page.click('#last')
      const footer = page.locator('#footer')
      await expect(footer).toBeInViewport()
      await expect
        .poll(() => footer.evaluate((el) => Math.round(el.getBoundingClientRect().left)))
        .toBe(rtl ? viewport.left : viewport.right - 120)
      await expect(page.locator('[data-item-index="99"]')).toBeInViewport()
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
    })
  }
}
