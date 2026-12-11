import { accountFixture } from './catalog-helpers.ts'
import { expect, test } from '@playwright/test'
import { buildAchievementCatalog, readCatalog } from '#root/build/public-catalog.ts'
import { createAchievementView } from '#src/features/achievements/lib/model.ts'

test('SVG completion tooltips open, position, dismiss and reopen without errors', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const data = createAchievementView(buildAchievementCatalog(await readCatalog()))
  const categoryId = data.categories[0].id
  for (const item of data.achievements) {
    if (item.categoryId === categoryId) item.status = 'completed'
  }
  await page.goto('/achievements')
  await page.getByTestId('导入成就 JSON 文件').setInputFiles({
    name: 'achievements.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(accountFixture(data))),
  })
  const menu = page.getByTestId('打开导航')
  if (await menu.isVisible()) await menu.click()
  const icon = page.locator('.category-nav-row').first().locator('.nav-completion-icon')
  const tooltip = page.locator('.w-tooltip:popover-open')
  await icon.hover()
  await expect(tooltip).toHaveText('已完成')
  await expect(tooltip).toBeVisible()
  await expect
    .poll(async () => {
      const iconBox = (await icon.boundingBox())!
      const tooltipBox = (await tooltip.boundingBox())!
      return (await tooltip.getAttribute('data-side')) === 'top'
        ? tooltipBox.y + tooltipBox.height <= iconBox.y
        : tooltipBox.y >= iconBox.y + iconBox.height
    })
    .toBe(true)
  await page.mouse.move(0, 0)
  await expect(page.locator('.w-tooltip')).toHaveCount(0)
  await icon.hover()
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.w-tooltip')).toHaveCount(0)
  expect(errors).toEqual([])
})
