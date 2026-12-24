const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
});

test('contact form requires a name and message', async ({ page }) => {
  const form = page.locator('.contact-form');
  const status = form.locator('.form-status');
  await form.locator('[type="submit"]').click();
  await expect(status).toHaveText('Please enter your name and message first.');
  await form.locator('[name="name"]').fill('   ');
  await form.locator('[name="message"]').fill('Hello');
  await form.locator('[type="submit"]').click();
  await expect(status).toHaveText('Please enter your name and message first.');
  await form.locator('[name="name"]').fill('Visitor');
  await form.locator('[name="message"]').fill('   ');
  await form.locator('[type="submit"]').click();
  await expect(status).toHaveText('Please enter your name and message first.');
});

test('invalid optional email is rejected and receives focus', async ({ page }) => {
  const form = page.locator('.contact-form');
  await form.locator('[name="name"]').fill('Visitor');
  await form.locator('[name="message"]').fill('Hello');
  const email = form.locator('[name="email"]');
  await email.fill('not-an-email');
  await form.locator('[type="submit"]').click();
  await expect(form.locator('.form-status')).toHaveText('Please enter a valid email address or leave it blank.');
  await expect(email).toBeFocused();
});

for (const email of ['', 'visitor@example.com']) {
  test('valid contact submission shows email-app handoff status: ' + (email || 'no email'), async ({ page }) => {
    const form = page.locator('.contact-form');
    await form.locator('[name="name"]').fill('Visitor');
    await form.locator('[name="email"]').fill(email);
    await form.locator('[name="message"]').fill('Hello from the gallery.');
    await form.locator('[type="submit"]').click();
    await expect(form.locator('.form-status')).toHaveText('Opening your email app… Thank you, Visitor!');
  });
}
