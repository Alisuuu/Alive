const { test, expect } = require("@playwright/test");
const counterUrl = "https://api.counterapi.dev/v1/alisuuu-alive/page-visits/up";

test.beforeEach(async ({ page }) => {
  await page.route(counterUrl, route => route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ count: 1234 })
  }));
});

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
  await page.addInitScript(() => localStorage.setItem("alive-language", "en"));
  await page.goto("/");

  await expect(page.locator(".visitor-counter")).toBeVisible();
  await expect(page.locator("#visitor-count")).toHaveText("1,234");
  await expect(page.locator(".visitor-counter img")).toHaveCount(0);
  await page.locator("#language-toggle").click();
  await expect(page.locator("#visitor-count")).toHaveText("1.234");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
    action: document.querySelector("#confirm-group").getBoundingClientRect().width,
    cardContent: document.querySelector("#step-test").clientWidth - 44
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.action).toBeCloseTo(dimensions.cardContent, 0);

  await page.locator(".step-help summary").click();
  await expect(page.locator(".step-help p")).toContainText("mesma conta Google");
});

test("visitor counter reports when the service is unavailable", async ({ page }) => {
  await page.unroute(counterUrl);
  await page.route(counterUrl, route => route.abort());
  await page.addInitScript(() => localStorage.setItem("alive-language", "en"));
  await page.goto("/");
  await expect(page.locator("#visitor-count")).toHaveText("Unavailable");
});

test("each app screenshot has a specific localized alt description used by the lightbox", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("alive-language", "en"));
  await page.goto("/");

  const screenshots = page.locator(".phone img, .feature-shot img, .shot img");
  const descriptions = await screenshots.evaluateAll(images => images.map(image => ({
    current: image.alt,
    portuguese: image.dataset.altPt,
    english: image.dataset.altEn
  })));
  expect(descriptions).toHaveLength(10);
  for (const description of descriptions) {
    expect(description.portuguese.length).toBeGreaterThan(55);
    expect(description.english.length).toBeGreaterThan(55);
    expect(description.current).toBe(description.english);
  }

  const galleryImage = page.locator(".shot img").first();
  const alt = await galleryImage.getAttribute("alt");
  await galleryImage.click();
  await expect(page.locator("#lightbox img")).toHaveAttribute("alt", alt);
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
