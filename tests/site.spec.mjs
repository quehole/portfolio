import { test, expect } from "@playwright/test";

const routes = [
  { path: "/", page: "home" },
  { path: "/about", page: "about" },
  { path: "/work", page: "work" },
  { path: "/lab", page: "lab" },
  { path: "/activity", page: "activity" },
  { path: "/contact", page: "contact" },
  { path: "/gaming", page: "gaming" },
  { path: "/arcade", page: "arcade" },
  { path: "/archive", page: "archive" },
  { path: "/resume", page: "resume" },
  { path: "/colophon", page: "colophon" },
  { path: "/projects/finda/", page: "case study" },
  { path: "/projects/uta/", page: "case study" },
  { path: "/projects/spotify-activity/", page: "case study" }
];
const widths = [360, 390, 430, 768, 1366, 1920];
const localOrigin = "http://127.0.0.1:4173";

async function isolateExternalServices(pageOrContext) {
  await pageOrContext.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === localOrigin ? route.continue() : route.abort();
  });
  await pageOrContext.addInitScript(() => {
    class OfflineWebSocket extends EventTarget {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      constructor() {
        super();
        this.readyState = OfflineWebSocket.CLOSED;
        queueMicrotask(() => this.dispatchEvent(new Event("error")));
      }
      send() {}
      close() { this.readyState = OfflineWebSocket.CLOSED; }
    }
    window.WebSocket = OfflineWebSocket;
  });
}

for (const route of routes) {
  test(route.path + " renders without horizontal overflow at target widths", async ({ browser }) => {
    for (const width of widths) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
        serviceWorkers: "block"
      });
      await isolateExternalServices(context);
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", error => pageErrors.push(error.message));
      const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
      expect(response?.ok(), route.path + " returned an unsuccessful response at " + width + "px").toBeTruthy();
      await expect(page.locator("title")).toHaveCount(1);
      await expect(page.locator("body")).toBeVisible();

      const metrics = await page.evaluate(() => ({
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        page: document.body.dataset.page || "",
        hasMain: Boolean(document.querySelector("main"))
      }));
      expect(metrics.hasMain, route.path + " is missing its main landmark").toBeTruthy();
      expect(metrics.scrollWidth, route.path + " overflows at " + width + "px").toBeLessThanOrEqual(metrics.width + 1);

      if (metrics.page) {
        const active = page.locator('.site-nav .nav-links a[data-page="' + metrics.page + '"]');
        if (await active.count()) await expect(active).toHaveAttribute("aria-current", "page");
      }
      expect(pageErrors, route.path + " produced browser runtime errors at " + width + "px").toEqual([]);
      await context.close();
    }
  });
}

test("homepage motion expands the selected project image and respects reduced motion", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "no-preference",
    serviceWorkers: "block"
  });
  await isolateExternalServices(context);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.locator("body")).toHaveClass(/qf-home-motion-ready/);
  await expect(page.locator(".qf-scroll-takeover")).toHaveCount(1);
  await expect(page.locator(".home-focus-section")).toHaveClass(/qf-scroll-panel/);
  await expect(page.locator(".beyond-section")).toHaveClass(/qf-scroll-panel/);
  await expect(page.locator(".home-activity-section")).toHaveClass(/qf-scroll-blend/);

  const startAt = await page.locator(".home-project-card-lead .home-project-media").evaluate(element =>
    Math.max(0, window.scrollY + element.getBoundingClientRect().top - window.innerHeight * .55)
  );
  await page.evaluate(top => window.scrollTo(0, top), startAt);
  const takeover = page.locator(".qf-scroll-takeover");
  await expect(takeover).toHaveClass(/is-visible/);
  const expanded = await takeover.evaluate(element => ({
    width: element.getBoundingClientRect().width,
    sourceWidth: document.querySelector(".home-project-card-lead .home-project-media").getBoundingClientRect().width
  }));
  expect(expanded.width).toBeGreaterThan(expanded.sourceWidth + 1);

  await page.evaluate(() => window.scrollBy(0, window.innerHeight * .55));
  const fullscreen = await takeover.evaluate(element => ({
    width: element.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
    opacity: Number(getComputedStyle(element).opacity)
  }));
  expect(fullscreen.width).toBeGreaterThanOrEqual(1365);
  expect(fullscreen.height).toBeGreaterThanOrEqual(899);
  expect(fullscreen.opacity).toBeGreaterThan(.9);
  expect(pageErrors).toEqual([]);
  await context.close();

  const reducedContext = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
    serviceWorkers: "block"
  });
  await isolateExternalServices(reducedContext);
  const reducedPage = await reducedContext.newPage();
  await reducedPage.goto("/", { waitUntil: "domcontentloaded" });
  await expect(reducedPage.locator(".qf-scroll-takeover")).toHaveCount(0);
  await expect(reducedPage.locator("body")).not.toHaveClass(/qf-home-motion-ready/);
  await reducedContext.close();
});

test("homepage motion stays lightweight on mobile", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("body")).toHaveClass(/qf-home-motion-ready/);
  await expect(page.locator(".qf-scroll-takeover")).toHaveCount(1);
  await expect(page.locator(".qf-scroll-takeover")).toBeHidden();
  await expect(page.locator(".home-focus-section")).toHaveClass(/qf-scroll-panel/);
});

test("shared navigation stays consistent and the Gaming separator hook is present", async ({ page }) => {
  await isolateExternalServices(page);
  const expected = ["home", "about", "work", "lab", "activity", "contact", "gaming", "arcade"];
  for (const route of routes.filter(item => expected.includes(item.page))) {
    await page.goto(route.path, { waitUntil: "domcontentloaded" });
    const links = await page.locator(".site-nav .nav-links a[data-page]").evaluateAll(nodes => nodes.map(node => node.dataset.page));
    expect(links, route.path + " has a different navigation order").toEqual(expected);
    await expect(page.locator('.site-nav .nav-links a[data-page="gaming"]')).toHaveClass(/nav-link-secondary/);
  }
});

test("mobile Control Panel opens and exposes its navigation", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  const toggle = page.locator("#sidebar-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#site-sidebar")).toHaveAttribute("aria-hidden", "false");
  await expect(page.locator("#site-sidebar .sidebar-mobile-nav a[data-page=arcade]")).toBeVisible();
});


test("Arcade keeps a local player profile separate from public score sharing", async ({ page }) => {
  await isolateExternalServices(page);
  await page.route("**/api/arcade/leaderboard*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ configured: true, items: [] })
  }));
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#arcade-profile-name")).toHaveText("Guest player");
  await page.locator("#arcade-global-name").fill("Local Player");
  await page.locator("#arcade-global-optin button[type=submit]").click();
  await expect(page.locator("#arcade-profile-name")).toHaveText("Local Player");
  await expect(page.locator("#arcade-global-consent")).not.toBeChecked();
  await expect(page.locator("#arcade-global-optin-status")).toContainText("Score sharing is off");
});

test("Arcade daily streak requires challenge completion and leaderboard periods filter requests", async ({ page }) => {
  await isolateExternalServices(page);
  const requestedPeriods = [];
  await page.route("**/api/arcade/leaderboard*", async route => {
    requestedPeriods.push(new URL(route.request().url()).searchParams.get("period"));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ configured: true, items: [] })
    });
  });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#arcade-daily-goal")).not.toBeEmpty();
  await page.locator("#arcade-daily-play").click();
  await expect(page.locator("#arcade-profile-runs")).toHaveText("1");
  await expect(page.locator("#arcade-daily-streak")).toHaveText("0");
  await page.locator("#arcade-global-period").selectOption("week");
  await expect.poll(() => requestedPeriods.at(-1)).toBe("week");
  await page.locator("#arcade-global-period").selectOption("month");
  await expect.poll(() => requestedPeriods.at(-1)).toBe("month");
});
