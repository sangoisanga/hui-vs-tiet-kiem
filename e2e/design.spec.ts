import { expect, test } from '@playwright/test';

test.describe('report look on a desktop with a mouse', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('uses paper, ink and the self-hosted EB Garamond font', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 248)');
    await expect(page.locator('body')).toHaveCSS('color', 'rgb(17, 17, 17)');
    await expect(page.locator('h1')).toHaveCSS('font-family', /EB Garamond/);
    const font = await request.get('/fonts/EBGaramond.woff2');
    expect(font.ok()).toBe(true);
  });

  test('stays light when the OS asks for dark colours', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 248)');
  });

  test('serves the 💰 favicon on every page', async ({ page, request }) => {
    for (const path of ['/', '/nguon/']) {
      await page.goto(path);
      const href = await page.locator('link[rel="icon"]').getAttribute('href');
      const response = await request.get(href!);
      expect(response.headers()['content-type']).toContain('image/svg+xml');
      expect(await response.text()).toContain('💰');
    }
  });

  test('shows the delulu logo in the footer of every page', async ({ page }) => {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/nguon/']) {
        await page.goto(path);
        const logo = page.locator('footer').getByRole('img', { name: 'delulu' });
        await logo.scrollIntoViewIfNeeded();
        await expect(logo).toBeInViewport({ ratio: 1 });
        await expect(logo).toHaveJSProperty('complete', true);
        expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
        expect((await logo.boundingBox())!.width).toBe(120);
      }
    }
  });

  test('uses 36 px controls', async ({ page }) => {
    await page.goto('/');
    const box = await page.getByRole('button', { name: 'Thêm' }).boundingBox();
    expect(box!.height).toBe(36);
  });
});

test.describe('report look on a touch screen', () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });

  test('uses 44 px touch targets', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Đổi giả định và tháng hốt' }).tap();
    const box = await page.getByRole('button', { name: 'Thêm' }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });
});
