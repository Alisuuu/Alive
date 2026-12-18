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

test("mobile layout fits the viewport, keeps the tester action full width, and loads the footer counter", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.addInitScript(() => localStorage.setItem("alive-language", "en"));
  await page.goto("/");

  const visitorCounter = page.locator('footer script[src="https://www.stats4u.net/s4u.js"]');
  await expect(visitorCounter).toHaveAttribute("data-id", "3284153485");
  await expect(visitorCounter).toHaveAttribute("data-style", "911");
  await expect(page.locator("header .visitor-badge")).toHaveCount(0);
  await expect(page.locator("#visitor-count")).toHaveCount(0);
  await expect(page.locator(".community-mark svg")).toHaveCount(2);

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
    expect(`${description.portuguese} ${description.english}`).not.toMatch(/Attack on Titan|Beyblade|Jujutsu|Akame/i);
  }

  const galleryImage = page.locator(".shot img").first();
  const alt = await galleryImage.getAttribute("alt");
  await galleryImage.click();
  await expect(page.locator("#lightbox-caption")).toBeVisible();
  await expect(page.locator("#lightbox-caption")).toHaveText(alt);
  await expect(page.locator(".lightbox-caption-label")).toHaveCount(0);
  await expect(page.locator("#lightbox")).toHaveAttribute("aria-describedby", "lightbox-caption");

  const captionsOverlapImages = await page.locator(".shot").evaluateAll(cards => cards.some(card => {
    const image = card.querySelector("img").getBoundingClientRect();
    const caption = card.querySelector(".shot-caption").getBoundingClientRect();
    return caption.top < image.bottom - 1;
  }));
  expect(captionsOverlapImages).toBe(false);
  const featureTagsOverlapImages = await page.locator(".feature-shot").evaluateAll(cards => cards.some(card => {
    const image = card.querySelector(".feature-visual").getBoundingClientRect();
    const tag = card.querySelector(".feature-tag").getBoundingClientRect();
    return tag.top < image.bottom - 1;
  }));
  expect(featureTagsOverlapImages).toBe(false);
});

test("the 4K live is the first video and loads in the embedded player", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("alive-language", "pt"));
  await page.goto("/");

  const firstLive = page.locator("#lives .live-card").first();
  await expect(firstLive.locator(".live-player")).toHaveAttribute("data-video", "ofDTLQ_wqY8");
  await expect(firstLive.locator(".live-info")).toHaveAttribute("href", "https://www.youtube.com/live/ofDTLQ_wqY8");
  await expect(firstLive.locator("strong")).toContainText("Live em 4K");

  await firstLive.locator(".live-player").click();
  await expect(firstLive.locator("iframe")).toHaveAttribute("src", /embed\/ofDTLQ_wqY8/);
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
