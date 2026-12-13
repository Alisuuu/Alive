const { test, expect } = require("@playwright/test");

test("only the correct tester action is visible and confirmation persists", async ({ page }) => {
  await page.goto("/");

  const confirm = page.locator("#confirm-group");
  const continueButton = page.locator("#continue-test");
  await expect(confirm).toBeVisible();
  await expect(continueButton).toBeHidden();

  await confirm.click();
  await expect(confirm).toBeHidden();
  await expect(continueButton).toBeVisible();
  await expect(page.locator("#test-hint")).toContainText("confirmed");

  await page.reload();
  await expect(confirm).toBeHidden();
  await expect(continueButton).toBeVisible();
});

test("mobile layout fits the viewport and keeps the tester action full width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto("/");

  await expect(page.locator(".visitor-counter")).toBeVisible();
  await expect(page.locator(".visitor-counter img")).toHaveCount(1);
  await expect(page.locator("footer img")).toHaveCount(0);

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
    action: document.querySelector("#confirm-group").getBoundingClientRect().width,
    cardContent: document.querySelector("#step-test").clientWidth - 44
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.action).toBeCloseTo(dimensions.cardContent, 0);

  await page.locator(".step-help summary").click();
  await expect(page.locator(".step-help p")).toContainText("same Google account");
});

test("lightbox traps focus and restores it when closed", async ({ page }) => {
  await page.goto("/");
  const imageCard = page.locator(".shot").first();
  await imageCard.click();

  const lightbox = page.locator("#lightbox");
  const close = lightbox.locator(".lightbox-close");
  const next = lightbox.locator(".lightbox-next");
  await expect(lightbox).toBeVisible();
  await expect(close).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);

  await page.keyboard.press("Shift+Tab");
  await expect(next).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");

  await expect(lightbox).toBeHidden();
  await expect(imageCard).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", false);
});
