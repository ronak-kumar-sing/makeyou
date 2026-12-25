import { expect, test, type Page } from '@playwright/test';

/** The intro screen covers the page for a few seconds; wait until it has slid away. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByText('Initializing Environment')).not.toBeInViewport({ timeout: 15_000 });
}

test('gallery filters and project dialog work with mouse and keyboard', async ({ page }) => {
  await open(page, '/gallery');
  await page.getByRole('button', { name: 'Education Tech', exact: true }).click();
  const cards = page.getByRole('button', { name: /^View details for/ });
  await expect(cards).toHaveCount(1);

  await cards.first().press('Enter');
  await expect(page.getByRole('dialog', { name: 'Coaching Center' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('the header shows the brand name', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the wordmark is hidden on small screens');
  await open(page, '/');
  // "MakeYou" was once rendered through an icon component, which drew three lines instead of the name.
  await expect(page.getByRole('banner').getByText('MakeYou', { exact: true })).toBeVisible();
});

test('section links work from the gallery', async ({ page, isMobile }) => {
  await open(page, '/gallery');
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('banner').getByRole('link', { name: 'Process' }).click();
  await expect(page).toHaveURL('/#process');
  await expect(page.getByRole('heading', { name: 'Designed for clarity and speed.' })).toBeInViewport();
});

test('a video that cannot load leaves the screenshot visible', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover only');
  await page.route('**/video/upload/**', (route) => route.abort());
  await open(page, '/');
  const screenshot = page.locator('#work').getByRole('img', { name: 'Student Nest' });
  // The transparent video sits on top of the screenshot, so hover by position.
  await screenshot.hover({ force: true });
  // Longer than the 500 ms fade the old code started on hover.
  await page.waitForTimeout(800);
  await expect(screenshot).toHaveCSS('opacity', '1');
});

test('AI planner accepts input and explains when it is not configured', async ({ page }) => {
  await open(page, '/ai-todo');
  await page.getByRole('textbox', { name: 'Describe your project idea...' }).fill('A website for my cafe');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('The AI assistant is not available right now.')).toBeVisible();
});

test('contact form reports failure instead of pretending the message was sent', async ({ page }) => {
  await open(page, '/');
  const form = page.locator('#contact form');
  await form.getByLabel(/name/i).fill('Asha');
  await form.getByLabel(/email/i).fill('asha@example.com');
  await form.getByLabel(/call|time/i).selectOption({ index: 1 });
  await form.getByLabel(/message|project/i).fill('I need a website for my cafe.');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(form.getByRole('alert')).toContainText('could not receive');
});

test('project detail page works and unknown ids are a real 404', async ({ page }) => {
  await open(page, '/portfolio/student-nest');
  await page.getByRole('link', { name: 'Back to Work' }).click();
  await expect(page).toHaveURL('/#work');

  const missing = await page.goto('/portfolio/nope');
  expect(missing?.status()).toBe(404);
});

test('crawler files point at the live site', async ({ request }) => {
  for (const path of ['/robots.txt', '/sitemap.xml']) {
    const body = await (await request.get(path)).text();
    expect(body).toContain('makeyou');
    expect(body).not.toContain('makeyou.online');
  }
  expect((await request.get('/og-image.jpg')).status()).toBe(200);
});
