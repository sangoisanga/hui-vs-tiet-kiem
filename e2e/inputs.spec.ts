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
    await expect(page.locator(tableRow(7, 'normal'))).toHaveCount(1);
  });

  test('Enter adds a month and a duplicate shows an error', async ({ page }) => {
    await page.goto('/');
    const monthField = page.getByLabel('Tháng hốt', { exact: true });
    await monthField.fill('25');
    await monthField.press('Enter');
    await expect(page.locator('#month-error')).toHaveText('Đã có tháng 25');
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

  test('a wrong number of members keeps the text, names the limit and the value in use, and clears once fixed', async ({ page }) => {
    await page.goto('/');
    const members = page.locator('#members');
    await members.fill('100');
    await expect(page.locator('#members-error')).toBeEmpty();
    await members.press('Tab');
    await expect(page.locator('#members-error')).toHaveText('Nhập số nguyên từ 3 đến 60. Kết quả đang dùng 25.');
    await expect(members).toHaveAttribute('aria-invalid', 'true');
    await expect(members).toHaveValue('100');
    await expect(page.locator('#verdict')).toContainText('trong 24 tháng');

    await members.fill('60');
    await expect(page.locator('#members-error')).toBeEmpty();
    await members.press('Tab');
    await expect(page.locator('#verdict')).toContainText('trong 59 tháng');
  });

  test('typing 30 members digit by digit keeps every chosen month', async ({ page }) => {
    await page.goto('/');
    await page.locator('#members').selectText();
    await page.locator('#members').pressSequentially('30');
    await page.locator('#members').press('Tab');
    await expect(page.locator('#verdict')).toContainText('trong 29 tháng');
    await expect(page.locator('.chip')).toHaveCount(5);
  });

  test('a contribution below the bid flags the bid field', async ({ page }) => {
    await page.goto('/');
    await page.locator('#contribution').fill('0.5');
    await page.locator('#contribution').press('Tab');
    await expect(page.locator('#normalBid-error')).toHaveText('Nhập số từ 0 đến 0,5. Kết quả đang dùng 0,5.');
  });

  test('a preset that can add nothing is marked disabled until a month is removed', async ({ page }) => {
    await page.goto('/');
    const end = page.getByRole('button', { name: 'Cuối', exact: true });
    await expect(end).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: 'Xóa tháng 25', exact: true }).click();
    await expect(end).toHaveAttribute('aria-disabled', 'false');
  });

  test('a month after the last one shows an error and adds nothing', async ({ page }) => {
    await page.goto('/');
    const monthField = page.getByLabel('Tháng hốt', { exact: true });
    await monthField.fill('26');
    await monthField.press('Enter');
    await expect(page.locator('#month-error')).toHaveText('Nhập tháng từ 1 đến 25');
    await expect(monthField).toHaveValue('26');
    await expect(monthField).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.chip')).toHaveCount(5);
  });

  test('fewer members drop the months after the last one and the low bid of the last month', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Đổi tháng 13 sang thăm thấp' }).click();
    await page.locator('#members').fill('20');
    await page.locator('#members').press('Tab');
    await expect(page.locator(tableRow(25, 'normal'))).toHaveCount(0);
    await expect(page.locator(tableRow(13, 'low'))).toHaveCount(1);

    await page.locator('#members').fill('13');
    await page.locator('#members').press('Tab');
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
    await expect(page.locator(tableRow(7, 'normal'))).toHaveCount(1);
  });
});

test.describe('phone width', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('shows the verdict and the risk line in the first screen', async ({ page }) => {
    await page.goto('/');
    const risk = await page.getByText('Hụi không có bảo hiểm tiền gửi').boundingBox();
    expect(risk!.y + risk!.height).toBeLessThan(800);
    const verdict = await page.locator('#verdict').boundingBox();
    expect(verdict!.y).toBeLessThan(risk!.y);
  });

  test('collapses the assumptions to their current values until the user opens them', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#assumptions')).toContainText('25 phần, mức hụi 5,0 triệu');
    await expect(page.locator('#members')).toBeHidden();

    const toggle = page.getByRole('button', { name: 'Đổi giả định và tháng hốt' });
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#members').fill('20');
    await page.locator('#members').press('Tab');
    await expect(page.locator('#assumptions')).toContainText('20 phần');
  });

  test('scrolls the table inside its own box, not the page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await expect(page.locator('#results-table')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
