import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.locator('#members').fill('25');
  await page.locator('#fee').fill('0');
});

test('tabs switch with a click and with the arrow keys', async ({ page }) => {
  const plainTab = page.getByRole('tab', { name: 'Dễ hiểu' });
  const detailTab = page.getByRole('tab', { name: 'Chi tiết' });
  await expect(page.locator('#panel-plain')).toBeVisible();
  await expect(page.locator('#panel-detail')).toBeHidden();

  await detailTab.click();
  await expect(detailTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-detail')).toBeVisible();
  await expect(page.locator('#ledger tbody tr')).toHaveCount(25);

  await detailTab.press('ArrowLeft');
  await expect(plainTab).toBeFocused();
  await expect(page.locator('#panel-plain')).toBeVisible();
  await expect(page.locator('#panel-detail')).toBeHidden();
});

test('the calculation spans the page width, its table header sticks to the page, and the panel has no scrollbar', async ({ page }) => {
  await page.getByRole('tab', { name: 'Chi tiết' }).click();
  const explain = await page.locator('.explain').boundingBox();
  const layout = await page.locator('.layout').boundingBox();
  expect(explain!.width).toBeCloseTo(layout!.width, 0);

  await page.locator('#ledger tbody tr').nth(20).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  const header = await page.locator('#ledger thead th').first().boundingBox();
  expect(header!.y).toBeGreaterThanOrEqual(-1);
  expect(header!.y).toBeLessThan(2);

  const panelScroll = await page.locator('.panel').evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(panelScroll).toBe(0);
});

test('the explanation follows the selected scenario', async ({ page }) => {
  await page.locator('#profit-bars .barrow[data-month="13"][data-bid="normal"]').click();
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Hốt tháng 13');
  await expect(page.locator('#plain-steps')).toContainText('Bạn nhận 108,0 triệu');

  await page.locator('#profit-bars .barrow[data-month="0"]').click();
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Gửi tiết kiệm (hũ mục tiêu)');
  await expect(page.locator('#plain-steps')).toContainText('mốc để so với hụi');
});
