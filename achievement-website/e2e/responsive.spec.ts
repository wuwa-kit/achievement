import { expect, test } from '@playwright/test'
import { breakpoints, layoutWidths } from '../src/lib/breakpoints'

test('toolbar rendering and control sizing switch at the same breakpoint', async ({ page }) => {
  await page.goto('/')
  const archive = page.getByTestId('档案更多操作')
  await expect(archive).toBeEnabled()
  for (const width of [
    breakpoints.md - 1,
    breakpoints.md,
    breakpoints.md + 1,
    breakpoints.md - 1,
  ]) {
    await page.setViewportSize({ width, height: 900 })
    const compact = width < breakpoints.md
    await expect(page.getByTestId('viewer-more-actions')).toHaveCount(compact ? 1 : 0)
    await expect(archive).toHaveCSS('width', compact ? '44px' : '36px')
    await expect(page.locator('.w-language-switch')).toHaveCount(compact ? 0 : 1)
  }
})

test('sidebar navigation and resize handle use complementary breakpoints', async ({ page }) => {
  await page.goto('/')
  const boundary = layoutWidths['sidebar-overlay']
  for (const width of [boundary, boundary + 1, boundary]) {
    await page.setViewportSize({ width, height: 900 })
    const overlay = width <= boundary
    await expect(page.getByTestId('打开导航')).toBeVisible({ visible: overlay })
    await expect(page.locator('.sidebar-resize-handle')).toBeVisible({ visible: !overlay })
  }
})
