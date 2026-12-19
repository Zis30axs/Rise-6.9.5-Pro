import type { Page } from '@playwright/test';

export async function enrollStudent(page: Page, major: 'computer-science' | 'music' = 'computer-science') {
  const desk = page.locator('[data-parcel-opening]');
  await desk.locator('.pick[data-actor="soyo"]').click();
  await desk.locator('#tape').click();
  await desk.locator(`[data-major="${major}"]`).click();
  await desk.locator('#confirm').click();
  await desk.locator('#pocket').click();
  await desk.waitFor({ state: 'detached' });
}
