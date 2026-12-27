import { expect, test } from '@playwright/test'

const top = (text: string) => {
  const element = Array.from(document.querySelectorAll('div')).findLast((el) => el.textContent === text)
  return element?.getBoundingClientRect().top
}

for (const { firstItem, firstItemTop, sticky, story } of [
  { firstItem: 'Item 0', firstItemTop: 210, sticky: 'Group 0', story: 'window-groups' },
  { firstItem: 'Item 2', firstItemTop: 230, sticky: 'Item 0', story: 'window-top-items' },
  { firstItem: 'Item 0', firstItemTop: 210, sticky: 'Group 0', story: 'custom-scroll-parent-groups' },
]) {
  test(`the header is above the sticky items (${story})`, async ({ baseURL, page }) => {
    // Use preview mode so the window is the scroll container
    await page.goto(`${baseURL}/?story=window-header-sticky-items--${story}&mode=preview`)
    await page.waitForSelector('[data-storyloaded]')

    // 50px of content above the list, then the 120px header
    await expect.poll(() => page.evaluate(top, 'Header')).toBe(50)
    await expect.poll(() => page.evaluate(top, sticky)).toBe(170)
    await expect.poll(() => page.evaluate(top, firstItem)).toBe(firstItemTop)

    const scrollTo = (scrollTop: number) =>
      page.evaluate((scrollTop) => {
        ;(document.querySelector('[data-testid=scroll-parent]') ?? document.documentElement).scrollTop = scrollTop
      }, scrollTop)
    await scrollTo(200)
    await expect.poll(() => page.evaluate(top, sticky)).toBe(0)
    // inside the second group
    await scrollTo(600)
    await expect.poll(() => page.evaluate(top, story.endsWith('groups') ? 'Group 1' : sticky)).toBe(0)
    await scrollTo(0)
    await expect.poll(() => page.evaluate(top, 'Header')).toBe(50)
    await expect.poll(() => page.evaluate(top, sticky)).toBe(170)
    await expect.poll(() => page.evaluate(top, firstItem)).toBe(firstItemTop)
  })
}

test('the sticky items and the rows follow when the header goes and comes back', async ({ baseURL, page }) => {
  await page.goto(`${baseURL}/?story=window-header-sticky-items--window-groups-header-toggle&mode=preview`)
  await page.waitForSelector('[data-storyloaded]')

  const tops = async () => [await page.evaluate(top, 'Group 0'), await page.evaluate(top, 'Item 0')]
  await expect.poll(tops).toEqual([190, 230])
  await page.getByRole('button').click()
  await expect.poll(tops).toEqual([50, 90])
  await page.getByRole('button').click()
  await expect.poll(tops).toEqual([190, 230])
})

// While scrolling up on an iPhone, sizes are compensated with a margin of the list instead of a scroll.
test('the sticky items do not absorb the margin of the list', async ({ baseURL, page }) => {
  await page.goto(`${baseURL}/?story=window-header-sticky-items--window-groups-without-header&mode=preview`)
  await page.waitForSelector('[data-storyloaded]')
  await expect.poll(() => page.evaluate(top, 'Item 5')).toBe(190)

  await page.locator('[data-testid=virtuoso-item-list]').evaluate((list) => {
    list.style.marginTop = '-100px'
  })
  expect(await page.evaluate(top, 'Item 5')).toBe(90)
})
