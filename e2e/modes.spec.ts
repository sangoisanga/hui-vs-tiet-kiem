import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

const profitOf = async (page: import('@playwright/test').Page, month: number) => {
  const text = await page.locator(`#profit-bars .barrow[data-month="${month}"][data-bid="normal"] .barval`).innerText();
  return Number.parseFloat(text.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'));
};

const savingsProfit = (page: import('@playwright/test').Page) => profitOf(page, 0);

test('switching to "Săn lãi cao nhất" raises the savings profit and shows a bank chain in the ledger', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#profit-bars .barrow[data-month="0"] .barlabel')).toHaveText('Gửi tiết kiệm (hũ mục tiêu)');
  const huMucTieu = await savingsProfit(page);

  await page.getByText('Săn lãi cao nhất', { exact: true }).click();
  await expect(page.locator('#profit-bars .barrow[data-month="0"] .barlabel')).toHaveText('Gửi tiết kiệm (săn lãi cao nhất)');
  expect(await savingsProfit(page)).toBeGreaterThan(huMucTieu);

  await page.locator('#profit-bars .barrow[data-month="0"]').click();
  await page.getByRole('tab', { name: 'Chi tiết' }).click();
  await expect(page.locator('#ledger td.where').first()).toHaveText(/\d+ tháng \d+,\d{2}%/);
  await expect(page.locator('#ledger td.where').first()).not.toContainText('Hũ mục tiêu');
});

test('"Gửi tiền thăm giữ lại vào tiết kiệm" raises the profit of a late pot and leaves the savings row alone', async ({ page }) => {
  await page.goto('/');
  const potBefore = await profitOf(page, 13);
  const savingsBefore = await savingsProfit(page);

  await page.getByLabel('Gửi tiền thăm giữ lại vào tiết kiệm').check();
  await expect.poll(() => profitOf(page, 13)).toBeGreaterThan(potBefore);
  expect(await savingsProfit(page)).toBe(savingsBefore);
});

test('an edited offer rate changes the result', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Săn lãi cao nhất', { exact: true }).click();
  const before = await savingsProfit(page);
  await page.getByText('Bảng lãi suất').click();
  for (const input of await page.locator('.offer-rate').all()) await input.fill('0');
  await expect.poll(() => savingsProfit(page)).toBeLessThan(before);
  await expect.poll(() => savingsProfit(page)).toBe(0);
});
