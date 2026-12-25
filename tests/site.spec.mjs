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
  { path: "/certificates", page: "certificates" },
  { path: "/resume", page: "resume" },
  { path: "/colophon", page: "colophon" },
  { path: "/privacy", page: "privacy" },
  { path: "/terms", page: "terms" },
  { path: "/terminal", page: "terminal" },
  { path: "/projects/finda/", page: "case study" },
  { path: "/projects/fluxbox/", page: "case study" },
  { path: "/projects/uta/", page: "case study" },
  { path: "/projects/spotify-activity/", page: "case study" },
  { path: "/projects/graphgarden/", page: "case study" },
  { path: "/projects/szh/", page: "case study" },
  { path: "/projects/navithingy/", page: "case study" },
  { path: "/projects/tidal-subsonic/", page: "case study" },
  { path: "/projects/peekless/", page: "case study" },
  { path: "/projects/reloaded/", page: "case study" },
  { path: "/teams/herculean-esports/", page: "team" }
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

test("homepage takeover expands through clipping, reverses with scroll, and respects reduced motion", async ({ browser }) => {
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
  const takeover = page.locator(".qf-scroll-takeover");
  await expect(takeover).toHaveCount(1);
  await expect(page.locator(".home-focus-section")).toHaveClass(/qf-scroll-panel/);
  await expect(page.locator(".beyond-section")).toHaveClass(/qf-scroll-panel/);
  await expect(page.locator(".home-activity-section")).toHaveClass(/qf-scroll-blend/);

  const startAt = await page.locator('[data-project-id="finda"] .home-project-media').evaluate(element =>
    Math.max(0, window.scrollY + element.getBoundingClientRect().top - window.innerHeight * .55)
  );
  await page.evaluate(top => window.scrollTo(0, top), startAt);
  await expect(takeover).toHaveClass(/is-visible/);

  const readClip = () => takeover.evaluate(element => {
    const clip = getComputedStyle(element).clipPath;
    const match = clip.match(/inset\(([^)]*)/);
    const values = match ? match[1].split(" round")[0].trim().split(/\s+/) : [];
    return {
      clip,
      insets: values.map(value => Number.parseFloat(value)),
      position: getComputedStyle(element).position,
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height
    };
  });

  const partial = await readClip();
  expect(partial.position).toBe("fixed");
  expect(partial.clip).toContain("inset(");
  expect(partial.insets.some(value => value > 1)).toBeTruthy();
  expect(partial.width).toBeGreaterThanOrEqual(1365);
  expect(partial.height).toBeGreaterThanOrEqual(899);

  await page.evaluate(() => window.scrollBy(0, window.innerHeight * .55));
  const fullscreen = await readClip();
  expect(fullscreen.insets.every(value => value <= 1)).toBeTruthy();
  expect(await takeover.evaluate(element => Number(getComputedStyle(element).opacity))).toBeGreaterThan(.9);

  await page.evaluate(() => window.scrollBy(0, -window.innerHeight * .55));
  const reversed = await readClip();
  expect(reversed.insets.some(value => value > 1)).toBeTruthy();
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

test("homepage takeover stays hidden when its source image fails to load", async ({ page }) => {
  await isolateExternalServices(page);
  await page.route("**/assets/showcase/finda/finda.png", route =>
    route.fulfill({ status: 404, contentType: "image/png", body: "" })
  );
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator('article[data-project-id="finda"]').scrollIntoViewIfNeeded();
  await expect(page.locator(".qf-scroll-takeover")).toHaveCount(1);
  await expect(page.locator(".qf-scroll-takeover")).toBeHidden();
  const sourceOpacity = await page.locator('[data-project-id="finda"] .home-project-media').evaluate(element =>
    getComputedStyle(element).opacity
  );
  expect(sourceOpacity).toBe("1");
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

test("project artwork uses matching shared-element names across navigation and in the image viewer", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Document.prototype.startViewTransition;
    if (typeof original !== "function") return;
    window.__qfViewTransitions = { count: 0, snapshots: [], finished: [] };
    const snapshot = phase => {
      const source = document.querySelector(".case-main[data-project-file=finda] .qf-case-gallery img");
      const target = document.querySelector("dialog.qf-image-viewer img");
      window.__qfViewTransitions.snapshots.push({
        phase,
        source: source?.style.viewTransitionName || "",
        target: target?.style.viewTransitionName || ""
      });
    };
    Document.prototype.startViewTransition = function(callback, options) {
      window.__qfViewTransitions.count += 1;
      snapshot("before");
      const transition = original.call(this, () => {
        const result = callback();
        snapshot("after");
        return result;
      }, options);
      window.__qfViewTransitions.finished.push(transition.finished.catch(() => {}));
      return transition;
    };
  });
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const source = page.locator('.home-project-card[data-project-id="finda"] .home-project-media img');
  await expect(source).toBeVisible();
  expect(await source.evaluate(element => getComputedStyle(element).viewTransitionName)).toBe("qf-project-finda");

  await page.goto("/projects/finda/", { waitUntil: "domcontentloaded" });
  const destination = page.locator(".case-main[data-project-file=finda] .case-brand-logo");
  await expect(destination).toBeVisible();
  expect(await destination.evaluate(element => getComputedStyle(element).viewTransitionName)).toBe("qf-project-finda");

  const galleryImage = page.locator(".qf-case-gallery img").first();
  await galleryImage.scrollIntoViewIfNeeded();
  await expect(galleryImage).toHaveAttribute("loading", "lazy");
  await expect(galleryImage).toHaveAttribute("decoding", "async");
  await expect(galleryImage).toHaveAttribute("role", "button");
  await expect(galleryImage).toHaveAttribute("aria-haspopup", "dialog");
  await galleryImage.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.qf-image-viewer")).toBeVisible();

  const supportsViewTransitions = await page.evaluate(() => typeof document.startViewTransition === "function");
  if (supportsViewTransitions) {
    await expect.poll(() => page.evaluate(() => window.__qfViewTransitions?.count || 0)).toBeGreaterThan(0);
    const openingSnapshots = await page.evaluate(() => window.__qfViewTransitions.snapshots.slice(0, 2));
    expect(openingSnapshots).toEqual([
      { phase: "before", source: "qf-project-viewer", target: "none" },
      { phase: "after", source: "none", target: "qf-project-viewer" }
    ]);
    await page.evaluate(async () => {
      const transitions = window.__qfViewTransitions.finished;
      await transitions[transitions.length - 1];
    });
  }

  await page.locator(".qf-image-viewer-close").click();
  await expect(galleryImage).toBeFocused();
  if (supportsViewTransitions) {
    await page.evaluate(async () => {
      const transitions = window.__qfViewTransitions.finished;
      await transitions[transitions.length - 1];
    });
    const closingSnapshots = await page.evaluate(() => window.__qfViewTransitions.snapshots.slice(2, 4));
    expect(closingSnapshots).toEqual([
      { phase: "before", source: "none", target: "qf-project-viewer" },
      { phase: "after", source: "qf-project-viewer", target: "none" }
    ]);
  }

  await page.goBack();
  await expect(page.locator('.home-project-card[data-project-id="finda"] .home-project-media img')).toBeVisible();
  await page.goForward();
  await expect(page.locator(".case-main[data-project-file=finda] .case-brand-logo")).toBeVisible();
});

test("direct homepage section links remain navigable through browser history", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/#beyond-title", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/#beyond-title$/);
  await expect(page.locator("#beyond-title")).toBeVisible();
  await page.goto("/#selected-work", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/#selected-work$/);
  await expect(page.locator("#selected-work")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#beyond-title$/);
});

test("reduced motion keeps the project image viewer functional without shared animation", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
  await isolateExternalServices(context);
  const page = await context.newPage();
  await page.goto("/projects/finda/", { waitUntil: "domcontentloaded" });
  const galleryImage = page.locator(".qf-case-gallery img").first();
  await galleryImage.scrollIntoViewIfNeeded();
  await galleryImage.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.qf-image-viewer")).toBeVisible();
  await page.locator(".qf-image-viewer-close").click();
  await expect(galleryImage).toBeFocused();
  await context.close();
});

test("Activity timeline filters live presence separately from GitHub events", async ({ page }) => {
  await isolateExternalServices(page);
  await page.route("https://api.github.com/users/quehole/events/public?per_page=20", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      type: "PushEvent",
      created_at: "2026-12-24T09:00:00Z",
      repo: { name: "quehole/portfolio" },
      payload: { size: 1, commits: [{ sha: "1234567890abcdef", message: "Add activity timeline" }] }
    }])
  }));
  await page.goto("/activity", { waitUntil: "domcontentloaded" });
  const timeline = page.locator("#activity-feed");
  await expect(timeline.locator('[data-category="development"]')).toHaveCount(1);
  await expect(timeline.locator('[data-category="presence"]')).toHaveCount(2);
  await page.locator('[data-activity-filter="development"]').click();
  await expect(timeline.locator('[data-category="development"]')).toBeVisible();
  await expect(timeline.locator('[data-category="presence"]').first()).toBeHidden();
  await page.locator('[data-activity-filter="presence"]').click();
  await expect(timeline.locator('[data-category="presence"]').first()).toBeVisible();
  await expect(timeline.locator('[data-category="development"]')).toBeHidden();
  await expect(page.locator('[data-activity-filter="presence"]')).toHaveAttribute("aria-pressed", "true");
});

test("Arcade public identity is separately opt-in and resolves to a public profile", async ({ page }) => {
  await isolateExternalServices(page);
  const playerId = "8e3f1f20-1da5-4a7f-9d45-8e2fbc4a2001";
  const profileRequests = [];
  await page.route("**/api/arcade/leaderboard*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ configured: true, items: [] })
  }));
  await page.route("**/api/arcade/profile*", async route => {
    const request = route.request();
    if (request.method() === "POST") {
      profileRequests.push(request.postDataJSON());
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ configured: true, published: true, playerId, profileUrl: "/arcade?player=" + playerId }) });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        configured: true,
        profile: { player_id: playerId, player_name: "Public Player", created_at: "2026-12-24T09:00:00Z" },
        scores: [{ game: "snake", score: 42 }],
        bests: [{ game: "snake", score: 42 }]
      })
    });
  });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  await page.locator("#arcade-global-name").fill("Public Player");
  await page.locator("#arcade-profile-public-optin").check();
  await page.locator("#arcade-global-optin button[type=submit]").click();
  await expect.poll(() => profileRequests.length).toBe(1);
  expect(profileRequests[0].isPublic).toBe(true);
  expect(profileRequests[0].playerName).toBe("Public Player");
  expect(profileRequests[0].ownerToken.length).toBeGreaterThanOrEqual(32);
  await expect(page.locator("#arcade-global-consent")).not.toBeChecked();
  await expect(page.locator("#arcade-profile-link")).toBeVisible();
  await page.locator("#arcade-profile-link").click();
  await expect(page.locator("#arcade-public-profile-view")).toBeVisible();
  await expect(page.locator("#arcade-public-profile-name")).toHaveText("Public Player");
  await expect(page.locator(".arcade-public-profile-score strong")).toHaveText("42");
  await expect(page.locator('link[href*="arcade-seasonal.css"]')).toHaveCount(1);

  const desktopStyle = await page.locator("#arcade-public-profile-view").evaluate(element => {
    const style = getComputedStyle(element);
    const grid = getComputedStyle(document.querySelector(".arcade-public-profile-scores"));
    return {
      borderStyle: style.borderTopStyle,
      borderRadius: Number.parseFloat(style.borderTopLeftRadius),
      padding: Number.parseFloat(style.paddingTop),
      background: style.backgroundImage,
      labelDot: getComputedStyle(document.querySelector(".arcade-public-profile-view > .arcade-stage-label"), "::before").content,
      scoreDisplay: grid.display,
      scoreColumns: grid.gridTemplateColumns.split(" ").length
    };
  });
  expect(desktopStyle.borderStyle).toBe("solid");
  expect(desktopStyle.borderRadius).toBeGreaterThanOrEqual(14);
  expect(desktopStyle.padding).toBeGreaterThanOrEqual(20);
  expect(desktopStyle.background).not.toBe("none");
  expect(desktopStyle.labelDot).toBe("none");
  expect(desktopStyle.scoreDisplay).toBe("grid");
  expect(desktopStyle.scoreColumns).toBe(3);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileColumns = await page.locator(".arcade-public-profile-scores").evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length
  );
  expect(mobileColumns).toBe(2);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(mobileOverflow).toBeLessThanOrEqual(1);
});

test("Arcade leaderboard supports the current UTC season filter", async ({ page }) => {
  await isolateExternalServices(page);
  const requestedPeriods = [];
  await page.route("**/api/arcade/leaderboard*", async route => {
    requestedPeriods.push(new URL(route.request().url()).searchParams.get("period"));
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ configured: true, period: "season", season: { label: "2026 · Q4" }, items: [] }) });
  });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  await page.locator("#arcade-global-period").selectOption("season");
  await expect.poll(() => requestedPeriods.at(-1)).toBe("season");
});

test("new project and Arcade controls expose keyboard and assistive-technology labels", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  await expect(page.locator('label[for="arcade-profile-public-optin"]')).toBeVisible();
  await expect(page.locator("#arcade-profile-public-optin")).toHaveAttribute("type", "checkbox");
  await expect(page.locator("#arcade-profile-status")).toHaveAttribute("role", "status");
  await page.goto("/projects/uta/", { waitUntil: "domcontentloaded" });
  const heroArtwork = page.locator(".case-main .case-hero .case-brand-logo");
  await expect(heroArtwork).toHaveAttribute("alt", /UTA/);
  await expect(heroArtwork).toHaveAttribute("aria-haspopup", "dialog");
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

test("mobile menu opens and exposes its navigation", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/arcade", { waitUntil: "domcontentloaded" });
  const toggle = page.locator("#sidebar-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#site-sidebar")).toHaveAttribute("aria-hidden", "false");
  await expect(page.locator("#site-sidebar .sidebar-mobile-nav a[data-page=arcade]")).toBeVisible();
  const mobileNavHeight = await page.locator("#site-sidebar .sidebar-mobile-nav a[data-page=arcade]").evaluate(element =>
    element.getBoundingClientRect().height
  );
  expect(mobileNavHeight).toBeGreaterThanOrEqual(44);
});


test("Control Panel restores working J and K page navigation shortcuts", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/about", { waitUntil: "domcontentloaded" });

  await page.locator("#sidebar-toggle").click();
  const panel = page.locator("#site-sidebar");
  await expect(panel.locator(".sidebar-shortcuts")).toBeVisible();
  await expect(panel.locator(".sidebar-shortcuts kbd")).toHaveText(["J", "K"]);
  await expect(panel.locator("#clock")).not.toBeEmpty();
  await expect(panel.locator("#sidebar-date")).not.toBeEmpty();
  await expect(panel.locator("#sound-track option")).toHaveCount(5);
  const volume = Number(await panel.locator("#sound-volume").inputValue());
  expect(Number.isFinite(volume)).toBeTruthy();
  expect(volume).toBeGreaterThanOrEqual(0);
  expect(volume).toBeLessThanOrEqual(100);
  await expect(panel.locator("#sound-volume-value")).toHaveText(volume + "%");
  await expect(panel.locator(".sidebar-quick-links a")).toHaveCount(8);
  await page.locator("#sidebar-close").click();

  await page.keyboard.press("j");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(40);
  const downPosition = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("k");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(downPosition);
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


test("homepage uses an identity-led hero and leads Selected Work with FINDA", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.locator(".hero-artifact")).toHaveCount(0);
  await expect(page.locator(".hero-statement")).toContainText("Abdullah");
  await expect(page.locator("#hero-role-rotator")).toBeVisible();
  const projectOrder = await page.locator(".home-selected-work-grid > [data-project-id]").evaluateAll(nodes =>
    nodes.map(node => node.dataset.projectId)
  );
  expect(projectOrder).toEqual(["finda", "spotify-activity", "fluxbox"]);
  await expect(page.locator('.home-selected-work-grid > article[data-project-id="finda"]')).toHaveClass(/dossier-work-row/);

  const tokens = await page.evaluate(() => ({
    radius: getComputedStyle(document.documentElement).getPropertyValue("--qf-radius-card").trim(),
    duration: getComputedStyle(document.documentElement).getPropertyValue("--qf-duration-ui").trim(),
    easing: getComputedStyle(document.documentElement).getPropertyValue("--qf-ease-editorial").trim()
  }));
  expect(tokens.radius).toBe("16px");
  expect(tokens.duration).toBe("220ms");
  expect(tokens.easing).toContain("cubic-bezier");
});

test("shared refinement tokens load on project case studies", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/projects/finda/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('link[href*="site-overhaul.css"]')).toHaveCount(1);
  const radius = await page.locator(".case-main[data-project-file] .case-showcase").evaluate(element =>
    getComputedStyle(element).borderTopLeftRadius
  );
  expect(parseFloat(radius)).toBeGreaterThan(0);
});


test("desktop header controls have comfortable hit areas without page-level quick navigation", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const homeLinkHeight = await page.locator('.site-nav .nav-links a[data-page="home"]').evaluate(element =>
    element.getBoundingClientRect().height
  );
  expect(homeLinkHeight).toBeGreaterThanOrEqual(40);

  for (const selector of ["#theme-toggle", "#sound-toggle", "#sidebar-toggle"]) {
    const size = await page.locator(selector).evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(size.width, selector + " width").toBeGreaterThanOrEqual(40);
    expect(size.height, selector + " height").toBeGreaterThanOrEqual(40);
  }

  await expect(page.locator(".home-quick-nav, .qf-section-index, .page-quick-nav, .gaming-section-nav, .gaming-hero-index")).toHaveCount(0);
});


test("shared header stays square and gradient-free while the full Control Panel remains functional", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/about", { waitUntil: "domcontentloaded" });

  const header = page.locator(".site-nav");
  const topHeader = await header.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      backgroundImage: style.backgroundImage,
      backgroundColor: style.backgroundColor,
      radius: style.borderTopLeftRadius,
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      position: style.position
    };
  });
  expect(topHeader.backgroundImage).toBe("none");
  expect(topHeader.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(parseFloat(topHeader.radius)).toBe(0);
  expect(topHeader.paddingTop).toBe("14px");
  expect(topHeader.paddingBottom).toBe("14px");
  expect(topHeader.position).toBe("fixed");

  await page.locator("#sidebar-toggle").click();
  const panel = page.locator("#site-sidebar");
  await expect(panel).toHaveClass(/is-open/);
  await expect(panel.locator("#clock")).toBeVisible();
  await expect(panel.locator("#sound-track")).toBeVisible();
  await expect(panel.locator("#sound-volume")).toBeVisible();
  await expect(panel.locator("#audio-visualizer")).toBeVisible();
  await expect(panel.locator("#mobile-theme-toggle")).toHaveCount(1);
  await expect(panel.locator(".sidebar-quick-links a")).toHaveCount(7);
  await expect(panel.locator(".sidebar-tools-disclosure")).toHaveAttribute("open", "");

  const panelSurface = await panel.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      blur: style.backdropFilter || style.webkitBackdropFilter,
      radius: style.borderTopLeftRadius,
      background: style.backgroundImage
    };
  });
  expect(panelSurface.blur).toContain("blur");
  expect(parseFloat(panelSurface.radius)).toBeGreaterThan(0);
  expect(panelSurface.background).toContain("linear-gradient");

  await page.locator("body").evaluate(element => element.classList.add("light-theme"));
  const lightHeader = await header.evaluate(element => {
    const style = getComputedStyle(element);
    return { backgroundImage: style.backgroundImage, radius: style.borderTopLeftRadius };
  });
  expect(lightHeader.backgroundImage).toBe("none");
  expect(parseFloat(lightHeader.radius)).toBe(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel.locator(".sidebar-mobile-nav")).toBeVisible();
  await expect(panel.locator("#mobile-theme-toggle")).toBeVisible();
  await expect(panel.locator(".sidebar-tools-disclosure")).not.toHaveAttribute("open", "");
});


test("shared header hides while scrolling down and returns while scrolling up", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const header = page.locator(".site-nav");

  await expect(header).not.toHaveClass(/is-scroll-hidden/);
  await page.evaluate(() => window.scrollTo(0, 220));
  await expect(header).toHaveClass(/is-scroll-hidden/);
  await expect(header).toHaveAttribute("inert", "");
  await expect.poll(() => header.evaluate(element => getComputedStyle(element).opacity)).toBe("0");
  await expect.poll(() => header.evaluate(element => getComputedStyle(element).pointerEvents)).toBe("none");

  await page.evaluate(() => window.scrollTo(0, 180));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
  await expect(header).not.toHaveAttribute("inert");
  await page.evaluate(() => window.scrollTo(0, 20));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
});

test("shared header direction thresholds ignore small reversals", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const header = page.locator(".site-nav");

  await page.evaluate(() => window.scrollTo(0, 180));
  await expect(header).toHaveClass(/is-scroll-hidden/);

  await page.evaluate(() => window.scrollTo(0, 176));
  await expect(header).toHaveClass(/is-scroll-hidden/);

  await page.evaluate(() => window.scrollTo(0, 160));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);

  await page.evaluate(() => window.scrollTo(0, 220));
  await expect(header).toHaveClass(/is-scroll-hidden/);
  await page.evaluate(() => window.scrollTo(0, 40));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
});

test("shared header responds to keyboard-triggered document scrolling", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const header = page.locator(".site-nav");

  // Headless Chromium does not consistently apply native PageDown/Home defaults
  // to a focused main landmark. Preserve real keyboard input while normalizing
  // those browser defaults into document scroll events for this behavior test.
  await page.evaluate(() => {
    document.addEventListener("keydown", event => {
      if (event.key === "PageDown") window.scrollBy(0, window.innerHeight * 0.8);
      if (event.key === "PageUp") window.scrollBy(0, -window.innerHeight * 0.8);
    }, { capture: true });
  });

  await page.keyboard.press("PageDown");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(56);
  await expect(header).toHaveClass(/is-scroll-hidden/);

  await page.keyboard.press("PageUp");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(56);
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
});

test("shared header auto-hide works on mobile touch-sized layouts", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const header = page.locator(".site-nav");

  await page.evaluate(() => window.scrollTo(0, 220));
  await expect(header).toHaveClass(/is-scroll-hidden/);
  await page.evaluate(() => window.scrollTo(0, 160));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
});

test("shared header still auto-hides without animation when reduced motion is preferred", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
    serviceWorkers: "block"
  });
  await isolateExternalServices(context);
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => window.scrollTo(0, 240));
  const header = page.locator(".site-nav");
  await expect(header).toHaveClass(/is-scroll-hidden/);
  await expect(header).toHaveAttribute("inert", "");
  await expect.poll(() => header.evaluate(element => getComputedStyle(element).opacity)).toBe("0");
  await expect(header).toHaveCSS("transition-duration", "0s");
  await page.evaluate(() => window.scrollTo(0, 20));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);
  await expect(header).not.toHaveAttribute("inert");
  await context.close();
});

test("shared header waits until keyboard focus leaves before hiding", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const header = page.locator(".site-nav");
  await page.locator('.site-nav .nav-links a[data-page="home"]').focus();
  await page.evaluate(() => window.scrollTo(0, 220));
  await expect(header).not.toHaveClass(/is-scroll-hidden/);

  await page.locator("#main-content").evaluate(element => {
    element.setAttribute("tabindex", "-1");
    element.focus();
  });
  await expect(header).toHaveClass(/is-scroll-hidden/);
});


test("hidden header stays vertically hidden without shifting when the menu is open", async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto("/about", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  const toggle = page.locator("#sidebar-toggle");
  await toggle.click();
  await expect(page.locator("#site-sidebar")).toHaveClass(/is-open/);

  await page.evaluate(() => window.scrollTo(0, 220));
  const header = page.locator(".site-nav");
  await expect(header).toHaveClass(/is-scroll-hidden/);
  const offset = await header.evaluate(element => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x: matrix.m41, y: matrix.m42, opacity: getComputedStyle(element).opacity };
  });
  expect(Math.abs(offset.x)).toBeLessThan(1);
  await expect.poll(() => header.evaluate(element => getComputedStyle(element).opacity)).toBe("0");
  expect(offset.y).toBeLessThanOrEqual(0);
});


test("Certificates page renders the manifest record, opens the original, and provides a download", async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 1366, height: 900 });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/certificates", { waitUntil: "domcontentloaded" });

  await expect(page.locator("#certificate-count")).toHaveText("1 certificate");
  const entry = page.locator(".certificate-entry");
  await expect(entry).toHaveCount(1);
  await expect(entry.locator(".certificate-award")).toHaveText("First Place, Hackathon Winner");
  await expect(entry.locator("h2")).toHaveText("Certificate of Achievement");
  await expect(entry.locator(".certificate-program")).toHaveText("MLH Local Hack Day: Community Innovation Edition");
  await expect(entry.locator(".certificate-detail").filter({ hasText: "Community Hackathon Organizing Team" })).toHaveCount(1);
  await expect(entry.locator(".certificate-detail").filter({ hasText: "October 24, 2026" })).toHaveCount(1);
  await expect(entry.locator(".certificate-detail").filter({ hasText: "LHD-DHK-2026-1024" })).toHaveCount(1);

  const preview = entry.locator(".certificate-preview");
  const image = preview.locator("img");
  await expect(image).toHaveAttribute("src", "../assets/certificates/MLH.png");
  await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true);
  const download = entry.locator('a[download="MLH.png"]');
  await expect(download).toHaveAttribute("href", "../assets/certificates/MLH.png");

  await preview.click();
  const viewer = page.locator("#certificate-viewer");
  await expect(viewer).toBeVisible();
  await expect(viewer.locator("img")).toBeVisible();
  await expect(viewer.locator("img")).toHaveAttribute("alt", /Certificate of Achievement awarded to Abdullah Al Masud/);
  await expect(page.locator("#certificate-viewer-download")).toHaveAttribute("download", "MLH.png");
  await page.keyboard.press("Escape");
  await expect(viewer).not.toBeVisible();
  await expect(preview).toBeFocused();

  const darkText = await entry.locator("h2").evaluate(element => getComputedStyle(element).color);
  await page.evaluate(() => document.documentElement.classList.add("light-theme"));
  const lightText = await entry.locator("h2").evaluate(element => getComputedStyle(element).color);
  expect(lightText).not.toBe(darkText);

  await page.setViewportSize({ width: 390, height: 844 });
  const columns = await entry.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(1);
  const metrics = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width + 1);
  expect(pageErrors).toEqual([]);
});
