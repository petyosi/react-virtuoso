import { expect, test } from '@playwright/test'

import type { Page } from '@playwright/test'

type OpenerAPI = 'ResizeObserver' | 'requestAnimationFrame'

async function openPopup(page: Page, pausedAPIs: OpenerAPI[]) {
  const button = page.getByRole('button', { name: 'Open list' })
  // Headless Chromium may keep background tabs active. Pause delivery in the opener when the popup opens.
  await button.evaluate((element, apis) => {
    element.addEventListener(
      'click',
      () => {
        if (apis.includes('ResizeObserver')) {
          window.ResizeObserver = class extends ResizeObserver {
            override observe() {
              // No observations are delivered from this window.
            }
          }
        }
        if (apis.includes('requestAnimationFrame')) {
          window.requestAnimationFrame = () => 0
        }
      },
      { once: true }
    )
  }, pausedAPIs)
  const opened = page.waitForEvent('popup')
  await button.click()
  return opened
}

for (const pausedAPI of ['ResizeObserver', 'requestAnimationFrame'] as const) {
  test(`a popup list renders and scrolls while the opener's ${pausedAPI} is idle`, async ({ baseURL, page }) => {
    await page.goto(`${baseURL}/?story=popup-portal--example&mode=preview`)
    const popup = await openPopup(page, [pausedAPI])
    await expect(popup.getByText('Item 9', { exact: true })).toBeInViewport()
    await popup.getByTestId('virtuoso-scroller').evaluate((element) => {
      element.scrollTop = 1500
    })
    await expect(popup.getByText('Item 50', { exact: true })).toBeInViewport()
  })
}

test('resizing a custom scroll parent in a popup renders the newly visible rows', async ({ baseURL, page }) => {
  await page.goto(`${baseURL}/?story=popup-portal--custom-scroll-parent&mode=preview`)
  const popup = await openPopup(page, ['ResizeObserver', 'requestAnimationFrame'])
  const parent = popup.getByTestId('scroll-parent')
  const lastRow = parent.getByText('Item 14', { exact: true })
  await expect(parent.getByText('Item 4', { exact: true })).toBeInViewport()
  // An already rendered row could become visible on resize even if Virtuoso never measures the parent again.
  await expect(lastRow).toHaveCount(0)

  await parent.evaluate((element) => {
    element.style.height = '450px'
  })
  await expect(lastRow).toBeInViewport()
})

test("a popup list scrolls to its initial item while the opener's requestAnimationFrame is idle", async ({ baseURL, page }) => {
  await page.goto(`${baseURL}/?story=popup-portal--initial-index&mode=preview`)
  const popup = await openPopup(page, ['requestAnimationFrame'])
  await expect(popup.getByText('Item 60', { exact: true })).toBeInViewport()
})

for (const story of ['fixed-height-initial-index', 'effect-ref-scroller-initial-index']) {
  test(`a popup list scrolls to its initial item while the opener's requestAnimationFrame is idle (${story})`, async ({
    baseURL,
    page,
  }) => {
    await page.goto(`${baseURL}/?story=popup-portal--${story}&mode=preview`)
    const popup = await openPopup(page, ['requestAnimationFrame'])
    await expect(popup.getByText('Item 60', { exact: true })).toBeInViewport()
  })
}

test('a window-scrolling popup list with a late custom Scroller ref follows the popup scroll', async ({ baseURL, page }) => {
  await page.goto(`${baseURL}/?story=popup-portal--effect-ref-scroller-window-scroll&mode=preview`)
  const popup = await openPopup(page, ['requestAnimationFrame'])
  await expect(popup.getByText('Item 0', { exact: true })).toBeInViewport()
  await popup.evaluate(() => {
    window.scrollTo(0, 1500)
  })
  await expect(popup.getByText('Item 55', { exact: true })).toBeInViewport()
})
