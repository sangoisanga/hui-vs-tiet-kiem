import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

test('a click on the month 16 bar selects it everywhere', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Tháng hốt', { exact: true }).fill('16');
  await page.getByRole('button', { name: 'Thêm' }).click();

  await page.locator('#profit-bars .barrow[data-month="16"][data-bid="normal"]').click();
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Hốt tháng 16');
  await expect(page.locator('#profit-bars .barrow[data-month="16"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#results-table tr[data-month="16"]')).toHaveAttribute('data-selected', 'true');
});

test('Enter on a table row selects it', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('#results-table tr[data-month="1"][data-bid="low"]');
  await row.focus();
  await row.press('Enter');
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Hốt đầu kỳ, thăm thấp');
});

test('the curve marks the break-even month and draws one dot per scenario', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#curve-note')).toContainText('tháng hốt sớm nhất lời hơn hũ là tháng');
  await expect(page.locator('#profit-curve circle.dot')).toHaveCount(5);
  await expect(page.locator('#profit-curve .break-even')).toHaveCount(1);
});
