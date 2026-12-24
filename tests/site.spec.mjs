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

for (const route of routes) {
  test(route.path + " renders without horizontal overflow at target widths", async ({ browser }) => {
    for (const width of widths) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce"
      });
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

test("shared navigation stays consistent and the Gaming separator hook is present", async ({ page }) => {
  const expected = ["home", "about", "work", "lab", "activity", "contact", "gaming", "arcade"];
  for (const route of routes.filter(item => expected.includes(item.page))) {
    await page.goto(route.path, { waitUntil: "domcontentloaded" });
    const links = await page.locator(".site-nav .nav-links a[data-page]").evaluateAll(nodes => nodes.map(node => node.dataset.page));
    expect(links, route.path + " has a different navigation order").toEqual(expected);
    await expect(page.locator('.site-nav .nav-links a[data-page="gaming"]')).toHaveClass(/nav-link-secondary/);
  }
});

test("mobile Control Panel opens and exposes its navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  const toggle = page.locator("#sidebar-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#site-sidebar")).toHaveAttribute("aria-hidden", "false");
  await expect(page.locator("#site-sidebar .sidebar-mobile-nav a[data-page=arcade]")).toBeVisible();
});
