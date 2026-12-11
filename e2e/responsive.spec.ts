import catalogMetadata from '#src/data/catalog-resource.json' with { type: 'json' }
import { buildAchievementCatalog, readCatalog } from '#root/build/public-catalog.ts'
import { expect, test } from '@playwright/test'
import { breakpoints, layoutWidths } from '#src/lib/breakpoints.ts'

test.beforeEach(async ({ page }) => {
  const body = JSON.stringify(buildAchievementCatalog(await readCatalog()))
  await page.route(catalogMetadata.url, (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body,
    }),
  )
})

test('toolbar rendering and control sizing switch at the same breakpoint', async ({ page }) => {
  await page.goto('/achievements')
  const archive = page.getByTestId('档案更多操作')
  await expect(archive).toBeEnabled()
  for (const width of [
    breakpoints.md - 1,
    breakpoints.md,
    breakpoints.md + 1,
    breakpoints.md - 1,
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByTestId('viewer-more-actions')).toHaveCount(0)
    await expect(archive).toHaveCSS('width', width <= layoutWidths.narrow ? '32px' : '36px')
    await expect(page.locator('.w-language-switch')).toHaveCount(0)
  }
})

test('sidebar navigation and resize handle use complementary breakpoints', async ({ page }) => {
  await page.goto('/achievements')
  const boundary = layoutWidths['sidebar-overlay']
  for (const width of [boundary, boundary + 1, boundary]) {
    await page.setViewportSize({ width, height: 900 })
    const overlay = width <= boundary
    await expect(page.getByTestId('打开导航')).toBeVisible({ visible: overlay })
    await expect(page.locator('.sidebar-resize-handle')).toBeVisible({ visible: !overlay })
  }
})

test('page toolbar stays above independently scrolling categories and achievements', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/achievements')
  await expect(page.getByTestId('成就列表')).toBeVisible()
  const header = page.locator('.topbar')
  const original = (await header.boundingBox())!
  const sidebar = page.getByTestId('成就分类导航')
  const list = page.getByTestId('成就列表')
  expect((await sidebar.boundingBox())!.y).toBeGreaterThanOrEqual(original.y + original.height)
  await sidebar.evaluate((element) => {
    element.scrollTop = 500
  })
  await list.hover()
  await page.mouse.wheel(0, 600)
  await expect.poll(async () => (await header.boundingBox())!.y).toBe(original.y)
  await expect(header.getByTestId('账号档案')).toBeVisible()
  await expect(header.getByTestId('import-achievement-file')).toBeVisible()
  await expect(header.getByTestId('档案更多操作')).toBeVisible()
})

test('toolbar and overview fit all languages and narrow windows', async ({ page }, testInfo) => {
  await page.goto('/achievements')
  await expect(page.getByTestId('档案更多操作')).toBeEnabled()
  for (const language of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'de', 'es', 'fr', 'pt', 'th']) {
    await page.evaluate(async (language) => {
      const modulePath = '/src/stores/preferences.ts'
      const { usePreferencesStore } = await import(modulePath)
      usePreferencesStore.getState().setLanguage(language)
    }, language)
    await expect(page.locator('html')).toHaveAttribute('lang', language)
    for (const width of [320, 390, 600, 900, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const header = page.locator('.topbar')
      const bounds = (await header.boundingBox())!
      const boxes = await header.locator('button:visible').evaluateAll((elements) =>
        elements.map((element) => {
          const { left, right, top, bottom } = element.getBoundingClientRect()
          return { left, right, top, bottom }
        }),
      )
      expect(
        boxes.every(
          (box) =>
            box.left >= bounds.x &&
            box.right <= bounds.x + bounds.width + 1 &&
            box.top >= bounds.y &&
            box.bottom <= bounds.y + bounds.height + 1,
        ),
        JSON.stringify({ language, width, boxes, bounds }),
      ).toBe(true)
      expect(await header.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true,
      )
      const menu = page.getByTestId('打开导航')
      if (await menu.isVisible()) await menu.click()
      const overview = page.locator('.nav-overview')
      await expect(overview).toBeVisible()
      expect(
        await overview.evaluate((element) =>
          [
            element,
            ...element.querySelectorAll('.archive-summary-item, .archive-summary-value'),
          ].every((item) => item.scrollWidth <= item.clientWidth + 1),
        ),
        `${language} at ${width}`,
      ).toBe(true)
      if (await menu.isVisible())
        await page.getByTestId('收起导航').click({ position: { x: width - 70, y: 10 } })
    }
  }
  await page.screenshot({
    path: testInfo.outputPath('responsive-overview.png'),
    animations: 'disabled',
  })
})
