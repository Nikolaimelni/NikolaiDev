import { expect, test } from '@playwright/test';

test('the 3D version opens from the menu and leads back', async ({ page }) => {
  const crashes: string[] = [];
  page.on('pageerror', (error) => crashes.push(error.message));

  await page.goto('');
  await page.getByRole('link', { name: '3D version' }).click();
  await expect(page).toHaveURL(/\/3d\/$/);

  // Runners without WebGL get the note and the link instead of the scene.
  await expect(page.locator('html.ready, #no3d:not([hidden])').first()).toBeAttached();
  expect(crashes).toEqual([]);

  await page.locator('.bar').getByRole('link', { name: 'Regular version' }).click();
  await expect(page.locator('#experience')).toBeVisible();
});

test('the 3D version stays on this site and within its policy', async ({ page }) => {
  const origins = new Set<string>();
  const blocked: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith('http')) origins.add(new URL(request.url()).origin);
  });
  page.on('console', (message) => {
    if (/content security policy|trusted/i.test(message.text())) blocked.push(message.text());
  });

  await page.goto('3d/');
  await page.waitForLoadState('networkidle');

  expect([...origins]).toEqual([new URL(page.url()).origin]);
  expect(blocked).toEqual([]);
});

test('the front page does not load three.js', async ({ page }) => {
  const scripts: Promise<Buffer>[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('.js')) scripts.push(response.body());
  });

  await page.goto('');
  await page.waitForLoadState('networkidle');

  const bytes = (await Promise.all(scripts)).reduce((sum, body) => sum + body.length, 0);
  expect(bytes).toBeLessThan(100_000);
});

test('without javascript the 3D page still shows the way back', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('3d/');

  await expect(page.locator('.bar nav')).toBeHidden();
  // A click, because toBeVisible passes even with the canvas on top of the link.
  await page.getByRole('link', { name: 'Open the regular version' }).click({ timeout: 5000 });
  await expect(page.locator('#experience')).toBeVisible();
  await context.close();
});

test('each thing to try in the 3D version counts once', async ({ page }) => {
  // The walk itself takes minutes without a GPU. With reduced motion it is a jump.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('3d/#numfin');
  await expect(page.locator('html.ready, #no3d:not([hidden])').first()).toBeAttached();
  test.skip(await page.locator('#no3d').isVisible(), 'no WebGL here');

  const task = page.locator('#caption').getByRole('button', { name: 'Switch the language' });
  await task.click();
  await task.click();
  await expect(page.locator('#tasks')).toHaveText('Things to try: 1 of 7');
  await expect(page.locator('.sign.done')).toHaveCount(1);

  await page.locator('#caption').getByRole('link', { name: 'Next' }).click();
  await expect(page.locator('#caption h2')).toHaveText('Sendquest');
});
