import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

test('the default view ends with Hốt chót for 25 members', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#members')).toHaveValue('25');
  await expect(page.locator('#profit-bars .barrow[data-month="25"] .barlabel')).toHaveText('Hốt chót');
});

test('a click on the month 16 bar selects it everywhere', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Tháng hốt', { exact: true }).fill('16');
  await page.getByRole('button', { name: 'Thêm' }).click();

  await page.locator('#profit-bars .barrow[data-month="16"][data-bid="normal"]').click();
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Hốt tháng 16');
  await expect(page.locator('#profit-bars .barrow[data-month="16"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#results-table tr[data-month="16"]')).toHaveAttribute('data-selected', 'true');
});

test('Enter on a bar selects it and keeps the focus, and the link leads to its calculation', async ({ page }) => {
  await page.goto('/');
  const bar = page.locator('#profit-bars').getByRole('button', { name: 'Hốt tháng 7' });
  await bar.focus();
  await page.keyboard.press('Enter');
  await expect(bar).toHaveAttribute('aria-pressed', 'true');
  await expect(bar).toBeFocused();

  await page.getByRole('link', { name: 'Xem cách tính: Hốt tháng 7' }).click();
  await expect(page.locator('#explain-title')).toBeInViewport();
  await expect(page.locator('#explain-title')).toHaveText('Cách tính: Hốt tháng 7');
});

for (const [place, target] of [
  ['curve dot', '#profit-curve .dot[data-month="25"]'],
  ['table row', '#results-table tr[data-month="25"] td >> nth=0'],
]) {
  test(`a click on a ${place} selects the scenario in all 3 places`, async ({ page }) => {
    await page.goto('/');
    await page.locator(target!).click();
    await expect(page.locator('#profit-bars .barrow[data-month="25"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#profit-curve .dot[data-month="25"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#results-table tr[data-month="25"]')).toHaveAttribute('data-selected', 'true');
  });
}

for (const container of ['#profit-curve', '#results-table']) {
  test(`Enter in ${container} selects the scenario and keeps the focus`, async ({ page }) => {
    await page.goto('/');
    const control = page.locator(container).getByRole('button', { name: /Hốt chót/ });
    await control.focus();
    await page.keyboard.press('Enter');
    await expect(control).toHaveAttribute('aria-pressed', 'true');
    await expect(control).toBeFocused();
  });
}

test('the skip link is the first stop and jumps over the inputs', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Đến kết quả' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('.barrow').first()).toBeFocused();
});

test('the curve marks the break-even month and draws one dot per scenario', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#curve-note')).toContainText('tháng hốt sớm nhất lời hơn gửi tiết kiệm là tháng');
  await expect(page.locator('#profit-curve circle.dot')).toHaveCount(5);
  await expect(page.locator('#profit-curve .break-even')).toHaveCount(1);
});
