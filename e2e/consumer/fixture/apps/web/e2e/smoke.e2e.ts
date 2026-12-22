import { expect, test } from '@playwright/test';

test('should show the sum when the page loads', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('3');
});
