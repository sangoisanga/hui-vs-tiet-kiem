import { expect, test } from '@playwright/test';

const BANK_NAMES = /vpbank|cake|ocb|cbbank/i;

test('a phone shows the term and the rate without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/nguon/');
  const rate = page.locator('.ref-table').first().locator('tbody tr').first().locator('td').nth(1);
  await expect(rate).toContainText('4,75');
  const box = (await rate.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expect(page.locator('.ref-table').first()).not.toContainText('n/a');
});

test('the main page shows no bank name, even with every panel open in both modes', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Bảng lãi suất').click();
  await page.getByRole('tab', { name: 'Chi tiết' }).click();
  await expect(page.locator('body')).not.toContainText(BANK_NAMES);

  await page.getByText('Săn lãi cao nhất', { exact: true }).click();
  await page.locator('#profit-bars .barrow[data-month="0"]').click();
  await expect(page.locator('#ledger td.where').first()).toContainText('Ngân hàng');
  await expect(page.locator('body')).not.toContainText(BANK_NAMES);
});

test('the calculation section links to the references page, which names every bank with a source link', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Nguồn tham khảo/ }).click();
  await expect(page).toHaveURL(/\/nguon\/?$/);
  await expect(page.getByRole('heading', { name: 'Nguồn tham khảo', level: 1 })).toBeVisible();
  for (const bank of ['Cake by VPBank', 'VPBank (kênh Online)', 'OCB', 'CBBank', 'VPBank Hũ Mục Tiêu']) {
    await expect(page.locator('.ref-table tbody').getByText(bank, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Thông tư 14/2017/TT-NHNN' })).toHaveAttribute('href', /^https:\/\//);
  await expect(page.getByText('12.800.000 đồng')).toBeVisible();
});

test('a rate that only a news site reports is flagged as unverified, next to its bank', async ({ page }) => {
  await page.goto('/nguon/');
  const row = page.locator('.ref-table tbody tr').filter({ hasText: 'CBBank' }).first();
  await expect(row).toContainText('chưa kiểm chứng');
  await expect(page.locator('.ref-table tbody tr').filter({ hasText: 'OCB' }).first()).not.toContainText('chưa kiểm chứng');
});
