import { expect, test } from '@playwright/test';

const tableRow = (month: number, bid: 'normal' | 'low') => `#results-table tr[data-month="${month}"][data-bid="${bid}"]`;

test.describe('month chips at desktop width', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('add, toggle and remove change the result rows', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(tableRow(16, 'normal'))).toHaveCount(0);

    await page.getByLabel('Tháng hốt', { exact: true }).fill('16');
    await page.getByRole('button', { name: 'Thêm' }).click();
    await expect(page.locator(tableRow(16, 'normal'))).toHaveCount(1);

    await page.getByRole('button', { name: 'Đổi tháng 16 sang thăm thấp' }).click();
    await expect(page.locator(tableRow(16, 'normal'))).toHaveCount(0);
    await expect(page.locator(tableRow(16, 'low'))).toHaveCount(1);

    await page.getByRole('button', { name: 'Xóa tháng 13', exact: true }).click();
    await expect(page.locator(tableRow(13, 'normal'))).toHaveCount(0);
    await expect(page.locator(tableRow(13, 'low'))).toHaveCount(1);
  });

  test('Enter adds a month and a duplicate shows an error', async ({ page }) => {
    await page.goto('/');
    const monthField = page.getByLabel('Tháng hốt', { exact: true });
    await monthField.fill('13');
    await monthField.press('Enter');
    await expect(page.locator('#month-error')).toHaveText('Đã có tháng 13');
  });

  test('focus moves to the next chip after a removal', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Xóa tháng 1', exact: true }).click();
    await expect(page.locator('.chip').first().locator('button').first()).toBeFocused();
  });

  test('the inputs panel stays in view while the page scrolls', async ({ page }) => {
    await page.goto('/');
    await page.mouse.wheel(0, 1500);
    await expect.poll(async () => (await page.locator('.panel').boundingBox())!.y).toBeLessThan(900);
    const box = (await page.locator('.panel').boundingBox())!;
    expect(box.y + box.height).toBeGreaterThan(0);
  });

  test('the number of members is limited to 3 to 60', async ({ page }) => {
    await page.goto('/');
    await page.locator('#members').fill('2');
    await expect(page.locator('#verdict')).toContainText('trong 2 tháng');
    await page.locator('#members').fill('100');
    await expect(page.locator('#verdict')).toContainText('trong 59 tháng');
  });

  test('fewer members drop the months after the last one and the low bid of the last month', async ({ page }) => {
    await page.goto('/');
    await page.locator('#members').fill('20');
    await expect(page.locator(tableRow(25, 'normal'))).toHaveCount(0);
    await expect(page.locator(tableRow(13, 'normal'))).toHaveCount(1);

    await page.locator('#members').fill('13');
    await expect(page.locator(tableRow(13, 'normal'))).toHaveCount(1);
    await expect(page.locator(tableRow(13, 'low'))).toHaveCount(0);
  });

  test('reset brings back the default inputs and months', async ({ page }) => {
    await page.goto('/');
    await page.locator('#contribution').fill('9');
    await page.getByLabel('Tháng hốt', { exact: true }).fill('16');
    await page.getByRole('button', { name: 'Thêm' }).click();
    await expect(page.locator(tableRow(16, 'normal'))).toHaveCount(1);

    await page.getByRole('button', { name: 'Về giả định ban đầu' }).click();
    await expect(page.locator('#contribution')).toHaveValue('5');
    await expect(page.locator(tableRow(16, 'normal'))).toHaveCount(0);
    await expect(page.locator(tableRow(1, 'low'))).toHaveCount(1);
  });
});

test.describe('phone width', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('shows cards, hides the table and has no horizontal page scroll', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#results-cards .card').first()).toBeVisible();
    await expect(page.locator('#results-table')).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
