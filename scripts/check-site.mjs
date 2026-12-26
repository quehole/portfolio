import { readdir, readFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const errors = [];
const exists = async (file) => {
  try { await access(file, constants.F_OK); return true; }
  catch { return false; }
};

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

const allFiles = await walk(root);
const relativeFiles = allFiles.map(file => path.relative(root, file).split(path.sep).join("/"));
const htmlFiles = relativeFiles.filter(file => file.endsWith(".html"));
const jsFiles = relativeFiles.filter(file => /\.(?:js|mjs|cjs)$/i.test(file));
const cleanRoutes = new Map([
  ["/", "index.html"],
  ["/about", "html/about.html"],
  ["/archive", "html/archive.html"],
  ["/certificates", "html/certificates.html"],
  ["/work", "html/work.html"],
  ["/lab", "html/lab.html"],
  ["/activity", "html/activity.html"],
  ["/contact", "html/contact.html"],
  ["/gaming", "html/gaming.html"],
  ["/arcade", "html/arcade.html"],
  ["/terminal", "html/terminal.html"],
  ["/colophon", "html/colophon.html"],
  ["/privacy", "html/privacy.html"],
  ["/terms", "html/terms.html"],
  ["/thank-you", "html/thank-you.html"],
  ["/resume", "html/resume.html"]
]);

const readText = file => readFile(path.join(root, file), "utf8");

const sourceAuditFiles = relativeFiles.filter(file =>
  /\.(?:html|css|js|mjs|cjs|md|json|webmanifest|xml|yml|yaml|txt)$/i.test(file)
);
for (const file of sourceAuditFiles) {
  const source = await readText(file);
  if (source.includes(String.fromCharCode(0x2014))) {
    errors.push(file + ": em dashes are not allowed in site copy or source comments.");
  }
}


for (const file of htmlFiles) {
  const html = await readText(file);
  if (/class=["'][^"']*(?:status-dot|status-led|sidebar-status-dot)[^"']*["']/i.test(html) ||
      html.includes('id="status-indicator"')) {
    errors.push(file + ": remove decorative status dots and use text status only.");
  }
}
for (const file of relativeFiles.filter(file => file.endsWith(".css"))) {
  const css = await readText(file);
  if (/\.section-header::before|\.hero-overline::before|\.service-card li::before/.test(css)) {
    errors.push(file + ": remove decorative dots or markers before text.");
  }
}

const idExists = (html, id) =>
  html.includes('id="' + id + '"') ||
  html.includes("id='" + id + "'") ||
  html.includes('name="' + id + '"') ||
  html.includes("name='" + id + "'");

async function resolveLocal(fromFile, rawValue) {
  let value;
  try { value = decodeURIComponent(rawValue.trim()); }
  catch { value = rawValue.trim(); }
  if (!value) return { file: fromFile, fragment: "" };
  const withoutQuery = value.split(/[?#]/, 1)[0];
  const fragment = value.includes("#") ? value.split("#").slice(1).join("#") : "";
  if (!withoutQuery) return { file: fromFile, fragment };

  let target = withoutQuery.startsWith("/")
    ? withoutQuery.slice(1)
    : path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), withoutQuery));
  if (target === "" || target === ".") target = "index.html";
  const cleanKey = "/" + target.replace(/\/$/, "");
  if (cleanRoutes.has(cleanKey)) target = cleanRoutes.get(cleanKey);

  const candidates = [];
  if (target.endsWith("/")) candidates.push(target + "index.html");
  else {
    candidates.push(target);
    if (!path.posix.extname(target)) candidates.push(target + ".html", target + "/index.html");
  }

  for (const candidate of candidates) {
    const resolved = path.resolve(root, candidate);
    if (!resolved.startsWith(root + path.sep)) continue;
    if (await exists(resolved)) {
      return { file: path.relative(root, resolved).split(path.sep).join("/"), fragment };
    }
  }
  return { file: null, fragment };
}

for (const file of htmlFiles) {
  const html = await readText(file);
  for (const image of html.matchAll(/<img\\b[^>]*>/gi)) {
    if (!/\\balt\\s*=/i.test(image[0])) {
      errors.push(file + ": image is missing an alt attribute.");
    }
  }
  const isNoIndex = html.includes('name="robots"') && html.toLowerCase().includes("noindex");
  if (!/<title>\s*[^<]+\s*<\/title>/i.test(html)) errors.push(file + ": missing or empty page title");
  if (!/<meta\s+name=["']description["']\s+content=["'][^"']+["']/i.test(html)) errors.push(file + ": missing meta description");
  if (!/<meta\s+name=["']viewport["']/i.test(html)) errors.push(file + ": missing viewport meta");
  if (!/<link[^>]+rel=["'](?:icon|shortcut icon)["']/i.test(html)) errors.push(file + ": missing favicon");
  const footer = html.match(/<footer[\s\S]*?<\/footer>/i)?.[0];
  if (footer && !/mailto:quehole13@gmail\.com/i.test(footer)) errors.push(file + ": footer is missing the direct email link");
  if (footer && !/data-current-year/.test(footer)) errors.push(file + ": footer copyright year is not dynamic");

  if (!isNoIndex) {
    const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
    if (!canonical) errors.push(file + ": missing canonical URL");
    else if (!canonical.startsWith("https://quefolio.vercel.app/")) errors.push(file + ": canonical URL is not on quefolio.vercel.app");

    for (const key of ["og:title", "og:description", "og:url", "og:image"]) {
      if (!html.includes('property="' + key + '"') && !html.includes("property='" + key + "'")) {
        errors.push(file + ": missing " + key);
      }
    }
    for (const key of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      if (!html.includes('name="' + key + '"') && !html.includes("name='" + key + "'")) {
        errors.push(file + ": missing " + key);
      }
    }

    const ogImage = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i)?.[1];
    if (ogImage) {
      try {
        const imageUrl = new URL(ogImage);
        if (imageUrl.hostname === "quefolio.vercel.app") {
          const imagePath = path.resolve(root, imageUrl.pathname.replace(/^\/+/, ""));
          if (!imagePath.startsWith(root + path.sep) || !(await exists(imagePath))) {
            errors.push(file + ": social preview image does not exist: " + imageUrl.pathname);
          }
        }
      } catch {
        errors.push(file + ": invalid Open Graph image URL");
      }
    }
  }

  const tagPattern = /<(?:a|area|link|script|img|source|iframe|video|audio|form)\b[^>]*>/gi;
  const attrPattern = /\b(?:href|src|poster|action)=["']([^"']+)["']/gi;
  for (const tagMatch of html.matchAll(tagPattern)) {
    for (const attr of tagMatch[0].matchAll(attrPattern)) {
      const value = attr[1].trim();
      if (!value) continue;
      if (value.startsWith("#")) {
        const id = value.slice(1);
        if (id && !idExists(html, id)) errors.push(file + ": missing in-page anchor #" + id);
        continue;
      }
      if (/^(?:https?:|mailto:|tel:|javascript:|data:|blob:|about:|\/\/)/i.test(value)) continue;

      const result = await resolveLocal(file, value);
      if (!result.file) {
        errors.push(file + ': missing local target "' + value + '"');
        continue;
      }
      if (result.fragment && result.file.endsWith(".html")) {
        const targetHtml = result.file === file ? html : await readText(result.file);
        if (!idExists(targetHtml, result.fragment)) {
          errors.push(file + ': target "' + value + '" has no #' + result.fragment + " anchor");
        }
      }
    }
  }
}

for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", path.join(root, file)], { stdio: "pipe" });
  } catch (error) {
    errors.push(file + ": JavaScript syntax check failed\n" + (error.stderr?.toString() || error.message));
  }
}

const contactPage = await readText("html/contact.html");
if (!contactPage.includes('class="contact-form simple-contact-form"') || !contactPage.includes('id="enquiry-type"') || !contactPage.includes('id="enquiry-email"') || !contactPage.includes('id="contact-form-status"')) {
  errors.push("Contact page must provide the accessible single-page enquiry form.");
}
const globalCss = await readText("css/style.css");
if (!globalCss.includes("overflow-x: clip") || !globalCss.includes(".sidebar-mobile-nav")) {
  errors.push("Global layout must guard against horizontal overflow and retain mobile navigation.");
}
const caseCss = await readText("css/project.css");
if (!caseCss.includes("overflow-x:auto") || !caseCss.includes("case-nav-links")) {
  errors.push("Project case-study navigation must remain accessible on narrow screens.");
}
const data = await readText("js/data.js");
const work = await readText("html/work.html");
const gaming = await readText("html/gaming.html");
const team = await readText("teams/herculean-esports/index.html");
const sitemap = await readText("sitemap.xml");

if (/Herculean Esports/i.test(data) || /Herculean Esports/i.test(work)) {
  errors.push("Herculean Esports must remain separate from the software project index and architecture map.");
}
if (!/href=["'][^"']*teams\/herculean-esports\//.test(gaming) || !/ESPORTS TEAM/i.test(team)) {
  errors.push("Herculean Esports team profile is not correctly linked from the Gaming page.");
}
if (sitemap.includes("/projects/herculean-esports/") || !sitemap.includes("/teams/herculean-esports/")) {
  errors.push("Sitemap must list the Herculean team profile, not a programming project route.");
}
if (!sitemap.includes("https://quefolio.vercel.app/colophon")) {
  errors.push("Sitemap is missing the colophon route.");
}


/*
 * Feature applicability audit:
 * - The full Developer OS controls belong on the seven primary content pages.
 * - Case studies and the team profile use their own compact navigation.
 * - Legal, print, confirmation, and terminal pages keep focused layouts.
 * - Autosave, bulk editing, tiers, onboarding capture, affiliate flows, and
 *   destructive confirmations are not required without matching user workflows.
 */
const consentExemptions = new Set(["404.html", "html/system.html", "offline.html"]);
for (const file of htmlFiles) {
  if (consentExemptions.has(file)) continue;
  const html = await readText(file);
  if (!html.includes("site-extras.js")) errors.push(file + ": missing shared privacy-preferences and site-extras script");
  if (!html.includes("site-extras.css")) errors.push(file + ": missing shared privacy-preferences styling");
}

const primaryPages = [
  "index.html",
  "html/about.html",
  "html/work.html",
  "html/lab.html",
  "html/activity.html",
  "html/contact.html",
  "html/gaming.html"
];
for (const file of primaryPages) {
  const html = await readText(file);
  for (const script of ["core.js", "sidebar.js", "portfolio-enhancements.js"]) {
    if (!html.includes(script)) errors.push(file + ": missing shared interaction script " + script);
  }
  if (html.includes('id="command-trigger"') || html.includes('id="command-palette"') || html.includes("palette.js")) {
    errors.push(file + ": retired command palette must remain removed.");
  }
  if (html.includes('id="focus-toggle"') || html.includes("focus-mode.js")) {
    errors.push(file + ": retired Focus Mode controls or script must not return.");
  }
  if (!html.includes('id="site-sidebar"')) errors.push(file + ": Control Panel markup is missing");
}
const footerAuditPages = [...primaryPages, "html/archive.html"];
for (const file of footerAuditPages) {
  const html = await readText(file);
  if (html.includes('id="command-trigger"') || html.includes('id="command-palette"') || html.includes("palette.js")) {
    errors.push(file + ": retired command palette must remain removed.");
  }
  if (html.includes('id="focus-toggle"') || html.includes("focus-mode.js")) {
    errors.push(file + ": retired Focus Mode controls or script must not return.");
  }
  const footerStart = html.indexOf('<footer class="site-footer">');
  const footerEnd = html.indexOf("</footer>", footerStart);
  const footer = footerStart >= 0 && footerEnd >= 0 ? html.slice(footerStart, footerEnd + 9) : "";
  for (const marker of ['class="footer-main"', 'class="footer-social-links"', 'class="footer-link-group footer-pages"', 'class="footer-contact"', 'class="footer-bottom"', 'href="/privacy"', 'href="/terms"']) {
    if (!footer.includes(marker)) errors.push(file + ": clean footer is missing " + marker + ".");
  }
  if (/A direct line|Have a question|LOCAL TIME|Contact page/.test(footer)) {
    errors.push(file + ": redundant footer copy or duplicate contact/navigation content must not return.");
  }
  if ((footer.match(/href="\/terms"/g) || []).length !== 1) {
    errors.push(file + ": the shared footer must contain exactly one Terms link.");
  }
}

const workPage = await readText("html/work.html");
if (!/<input[^>]+type=["']search["']/i.test(workPage) || !/filter/i.test(workPage)) {
  errors.push("Work archive must retain searchable, filterable project discovery.");
}
const activityPage = await readText("html/activity.html");
if (!/skeleton/i.test(activityPage) || !/aria-busy/i.test(activityPage)) {
  errors.push("Activity page must expose loading placeholders and busy state for remote data.");
}
const globalStyles = await readText("css/style.css");
if (!/prefers-reduced-motion/i.test(globalStyles) || !/@media\s*\([^)]*(?:max-width|min-width)/i.test(globalStyles)) {
  errors.push("Global styles must retain reduced-motion and responsive breakpoints.");
}
const projectStyles = await readText("css/project.css");
if (!/overflow-x\s*:\s*auto/i.test(projectStyles) || !/case-nav-links/i.test(projectStyles)) {
  errors.push("Project case studies must retain narrow-screen navigation support.");
}
for (const file of htmlFiles.filter(file => file.startsWith("projects/") && file.endsWith("/index.html"))) {
  const html = await readText(file);
  const hasProjectNav = html.includes('class="case-nav-links"') ||
    (file === "projects/herculean-esports/index.html" && html.includes('class="team-nav"'));
  if (!hasProjectNav || !html.includes('class="skip-link"')) {
    errors.push(file + ": case-study navigation or skip link is missing.");
  }
}
const resumeRouteFile = cleanRoutes.get("/resume");
if (!resumeRouteFile || !relativeFiles.includes(resumeRouteFile)) {
  errors.push("Resume clean URL must map to an existing page inside the html directory.");
} else {
  const printResume = await readText(resumeRouteFile);
  if (!/@media\s+print/i.test(printResume)) errors.push("Primary resume must retain print-specific styling.");
}
const notFound = await readText("404.html");
if (!/404/i.test(notFound) || !/href=["']\//i.test(notFound)) errors.push("Custom 404 page must provide a route back to the site.");
const siteExtras = await readText("js/site-extras.js");
const coreInteractions = await readText("js/core.js");
const terminalSource = await readText("js/terminal.js");
const polishSource = await readText("js/ui-polish.js");
if (terminalSource.includes('focus: () =>') ||
    terminalSource.includes("portfolio:focus-toggle") ||
    terminalSource.includes('"  focus        /  toggle focus mode"') ||
    terminalSource.includes('"activity","lab","focus","sound","ls"')) {
  errors.push("Focus Mode must remain removed from terminal commands and autocomplete.");
}
if (polishSource.includes(".focus-toggle")) {
  errors.push("UI polish must not target the retired Focus Mode button.");
}
if (/privacy-consent|data-analytics-choice/.test(coreInteractions)) {
  errors.push("Analytics consent must be managed only by site-extras.js to prevent duplicate or non-homepage prompts.");
}
if (globalStyles.includes(".focus-mode") || globalStyles.includes(".focus-toggle") || globalStyles.includes(".focus-transition")) {
  errors.push("Retired Focus Mode styles must not remain in the shared stylesheet.");
}
if (coreInteractions.includes('const footerClock = document.getElementById("footer-clock")')) {
  errors.push("The decorative footer clock should not be reintroduced.");
}
if (!/\.case-main, \.team-main/.test(siteExtras)) errors.push("Mobile contact CTA must stay scoped to case-study and team pages.");
if (coreInteractions.includes('policyLinks.className = "site-policy-links"')) errors.push("Legal links must not be injected globally into the shared footer.");
if (coreInteractions.includes("enquiry-wizard") || coreInteractions.includes("data-enquiry-step")) errors.push("The retired multi-step contact wizard must remain removed.");
if (!/const isHomePage = document\.body\?\.dataset\?\.page === "home"/.test(siteExtras)) {
  errors.push("Analytics consent prompt must remain restricted to the homepage.");
}
if (!/--color-accent:\s*#FF6B5B/i.test(globalStyles) || !/--color-accent-rgb:\s*255,\s*107,\s*91/i.test(globalStyles)) {
  errors.push("Shared palette accent tokens must resolve to coral.");
}
for (const file of htmlFiles) {
  const html = await readText(file);
  if (html.includes('id="focus-toggle"') || html.includes("focus-mode.js")) {
    errors.push(file + ": retired Focus Mode controls or script must not return.");
  }
  if (html.includes('">><meta name="twitter:card"')) {
    errors.push(file + ": malformed extra closing angle bracket in social metadata.");
  }
}


const homePage = await readText("index.html");
const homeHero = homePage.split('<section class="section home-featured-section"')[0];
if (homeHero.includes("data-showcase-project") ||
    !homeHero.includes('class="hero-statement"') ||
    !/Abdullah[\s\S]*Al Masud/.test(homeHero)) {
  errors.push("Homepage hero must keep the name-first introduction and stay free of featured project cards.");
}
if (workPage.includes("architecture-section") || workPage.includes("architecture-graph") || workPage.includes("graphs.js")) {
  errors.push("Work page must not contain the removed project architecture graph.");
}
if (/architecture:.*pageUrl\(["']work["']/.test(terminalSource)) {
  errors.push("Terminal must not link to the removed project architecture section.");
}
for (const file of htmlFiles.filter(file => file.startsWith("projects/") && file.endsWith("/index.html"))) {
  const html = await readText(file);
  if (html.includes("family=Inter") || !html.includes("site-extras.js")) {
    errors.push(file + ": project page has outdated typography or is missing shared site extras.");
  }
}
const pretendPage = await readText("projects/pretend/index.html");
if (pretendPage.includes('id="architecture"') || pretendPage.includes('href="#architecture"')) {
  errors.push("Pretend case study must not retain the removed architecture diagram.");
}
const szhPage = await readText("projects/szh/index.html");
if (!szhPage.includes("SHUT DOWN OCTOBER 2023") || /<strong>ACTIVE<\/strong>/.test(szhPage)) {
  errors.push("SZH case study must reflect its archived status.");
}

/* Vercel deployment and clean-route configuration audit */
const vercelConfigFiles = ["vercel.json", "vercel.toml", "vercel.ts"]
  .filter(file => relativeFiles.includes(file));
if (!relativeFiles.includes("vercel.json")) {
  errors.push("Missing root vercel.json deployment configuration.");
}
if (vercelConfigFiles.length !== 1 || vercelConfigFiles[0] !== "vercel.json") {
  errors.push("Use exactly one Vercel project configuration file: vercel.json.");
}

let vercelConfig;
try {
  vercelConfig = JSON.parse(await readText("vercel.json"));
} catch (error) {
  errors.push("vercel.json must contain valid JSON: " + error.message);
}

if (vercelConfig) {
  if (vercelConfig.$schema !== "https://openapi.vercel.sh/vercel.json") {
    errors.push("vercel.json must reference the official Vercel configuration schema.");
  }
  if (vercelConfig.cleanUrls !== true) {
    errors.push("Vercel cleanUrls must remain enabled for extensionless page routes.");
  }

  const redirects = Array.isArray(vercelConfig.redirects) ? vercelConfig.redirects : [];
  const rewrites = Array.isArray(vercelConfig.rewrites) ? vercelConfig.rewrites : [];
  if (!Array.isArray(vercelConfig.redirects)) errors.push("vercel.json redirects must be an array.");
  if (!Array.isArray(vercelConfig.rewrites)) errors.push("vercel.json rewrites must be an array.");

  const duplicateSources = rules => {
    const sources = rules.map(rule => rule?.source).filter(Boolean);
    return sources.filter((source, index) => sources.indexOf(source) !== index);
  };
  if (duplicateSources(redirects).length) {
    errors.push("vercel.json contains duplicate redirect source paths.");
  }
  if (duplicateSources(rewrites).length) {
    errors.push("vercel.json contains duplicate rewrite source paths.");
  }

  const redirectBySource = new Map(redirects.map(rule => [rule?.source, rule]));
  const rewriteBySource = new Map(rewrites.map(rule => [rule?.source, rule]));
  const expectedCleanRoutes = [...cleanRoutes.entries()].filter(([route]) => route !== "/");
  for (const [route, file] of expectedCleanRoutes) {
    const internalPath = "/" + file.replace(/\.html$/i, "");
    const legacyPath = internalPath;
    const redirect = redirectBySource.get(legacyPath);
    const rewrite = rewriteBySource.get(route);

    if (!relativeFiles.includes(file)) {
      errors.push("Vercel route " + route + " points to a missing page: " + file);
    }
    if (!redirect) {
      errors.push("Vercel is missing the legacy URL redirect from " + legacyPath + " to " + route + ".");
    } else {
      if (redirect.destination !== route || redirect.permanent !== true) {
        errors.push("Vercel legacy redirect " + legacyPath + " must permanently redirect to " + route + ".");
      }
      if (/\.html(?:$|[?#])/i.test(redirect.source) || /\.html(?:$|[?#])/i.test(redirect.destination || "")) {
        errors.push("Vercel clean-URL redirects must not include .html extensions: " + legacyPath);
      }
    }

    if (!rewrite) {
      errors.push("Vercel is missing the clean-route rewrite for " + route + ".");
    } else {
      if (rewrite.destination !== internalPath) {
        errors.push("Vercel route " + route + " must rewrite internally to " + internalPath + ".");
      }
      if (/\.html(?:$|[?#])/i.test(rewrite.source) || /\.html(?:$|[?#])/i.test(rewrite.destination || "")) {
        errors.push("Vercel clean-URL rewrites must not include .html extensions: " + route);
      }
    }
  }

  if (redirects.length !== expectedCleanRoutes.length) {
    errors.push("Vercel redirects must match the " + expectedCleanRoutes.length + " registered legacy page routes.");
  }
  if (rewrites.length !== expectedCleanRoutes.length) {
    errors.push("Vercel rewrites must match the " + expectedCleanRoutes.length + " registered clean page routes.");
  }

  for (const rule of [...redirects, ...rewrites]) {
    if (!rule || typeof rule.source !== "string" || !rule.source.startsWith("/")) {
      errors.push("Every Vercel redirect and rewrite must have an absolute local source path.");
      break;
    }
  }
}

/* Final regression checks for the current portfolio content and interactive Arcade. */
const arcadePage = await readText("html/arcade.html");
const arcadeScript = await readText("js/arcade.js");
const arcadeStyles = await readText("css/arcade.css");
const aboutPage = await readText("html/about.html");
const archivePage = await readText("html/archive.html");
const projectData = JSON.parse(data.replace(/^window\.PORTFOLIO_DATA\s*=\s*/, "").replace(/;\s*$/, ""));
const arcadeGameIds = [...arcadePage.matchAll(/data-game=["']([^"']+)["']/g)].map(match => match[1]);

if (projectData.projects.some(project => project.id === "pretend")) {
  errors.push("Retired Pretend project must not appear in the current project data.");
}
if (/Pretend|pretend/.test(terminalSource) || sitemap.includes("/projects/pretend/")) {
  errors.push("Retired Pretend project must not be discoverable through the terminal or sitemap.");
}
const szhProject = projectData.projects.find(project => project.id === "szh");
if (!szhProject || szhProject.status !== "SHUT DOWN OCTOBER 2023" || !szhProject.categories.includes("previous")) {
  errors.push("SZH must remain classified as a previous project that shut down in October 2023.");
}
if (aboutPage.includes('id="pc-setup"') || aboutPage.includes("hardware-section")) {
  errors.push("About page must not publish the unverified PC specification section.");
}
for (const date of ["2024-05-18", "2025-06-21", "2026-12-02", "2026-12"]) {
  if (!archivePage.includes('datetime="' + date + '"')) {
    errors.push("Personal Archive is missing the dated milestone " + date + ".");
  }
}
if (homePage.includes("home-featured-section") || homePage.includes("home-work-showcase")) {
  errors.push("Homepage must keep the selected-work showcase removed.");
}
if (!homePage.includes('data-scramble-text="Abdullah"') ||
    !homePage.includes('data-scramble-text="Al Masud"') ||
    homePage.includes("home-quick-nav") ||
    homePage.includes("data-home-quick-nav")) {
  errors.push("Homepage must use the neutral scramble-in name and omit page-level quick navigation.");
}
const labAudit = await readText("html/lab.html");
if (!labAudit.includes("Recent development") || !labAudit.includes('id="activity-feed"') ||
    homePage.includes("Recent development")) {
  errors.push("Recent development must live in the Lab, not on the homepage.");
}
if (!homePage.includes('id="discord-name"') || !homePage.includes('id="spotify-song"')) {
  errors.push("Homepage must retain the compact Discord presence card.");
}
if (!homePage.includes("beyond-section") || !homePage.includes('href="html/gaming.html"') || !homePage.includes('href="/activity"')) {
  errors.push("Homepage must link into gaming, team experience, and public development activity.");
}
if (arcadeGameIds.length !== 6 || new Set(arcadeGameIds).size !== 6) {
  errors.push("Arcade must expose six unique selectable games.");
}
for (const id of ["snake", "2048", "minesweeper", "flappy", "tictactoe", "invaders"]) {
  if (!arcadeGameIds.includes(id)) errors.push("Arcade is missing the " + id + " game.");
}
for (const control of ['id="sidebar-toggle"', 'id="site-sidebar"']) {
  if (!arcadePage.includes(control)) errors.push("Arcade is missing the shared interface control " + control + ".");
}
if (!arcadeScript.includes("cancelAnimationFrame") || !arcadeScript.includes("runToken") || !arcadeScript.includes("localStorage")) {
  errors.push("Arcade must cancel stale game loops, scope callbacks to the active game, and persist scores safely.");
}
if (!arcadeScript.includes("placeMines") || !arcadeScript.includes("No moves left.") || !arcadeScript.includes("arcadeSnakeTick")) {
  errors.push("Arcade is missing its first-click protection, 2048 no-moves state, or Snake visibility recovery.");
}
if (!/prefers-reduced-motion/.test(arcadeStyles) || !/max-width:\s*520px/.test(arcadeStyles)) {
  errors.push("Arcade must preserve reduced-motion and narrow-screen layouts.");
}
const lighthouseUrls = await readText("lighthouse-urls.txt");
for (const route of ["/activity","/arcade","/certificates","/contact","/resume","/lab","/terminal","/privacy","/terms","/projects/uta/","/projects/graphgarden/","/projects/spotify-activity/","/projects/fluxbox/","/projects/finda/","/projects/szh/","/projects/navithingy/","/projects/tidal-subsonic/","/projects/peekless/","/projects/reloaded/","/teams/herculean-esports/"]) {
  if (!lighthouseUrls.includes("https://quefolio.vercel.app" + route)) {
    errors.push("Lighthouse route coverage is missing " + route + ".");
  }
}
if (!sitemap.includes("https://quefolio.vercel.app/arcade")) {
  errors.push("Sitemap must include the Arcade page.");
}
if (!sitemap.includes("https://quefolio.vercel.app/archive")) {
  errors.push("Sitemap must include the Personal Archive page.");
}
if (!sitemap.includes("https://quefolio.vercel.app/certificates")) {
  errors.push("Sitemap must include the Certificates page.");
}
try {
  const manifest = JSON.parse(await readText("manifest.webmanifest"));
  if (manifest.name !== "Quefolio" || manifest.start_url !== "/" || !Array.isArray(manifest.icons) || !manifest.icons.length) {
    errors.push("PWA manifest is missing its app identity, start URL, or icons.");
  }
} catch (error) {
  errors.push("PWA manifest must be valid JSON: " + error.message);
}

const experienceStyles = await readText("css/site-extras.css");
if (!experienceStyles.includes("@view-transition") ||
    !experienceStyles.includes(".qf-image-viewer") ||
    !experienceStyles.includes("prefers-reduced-motion")) {
  errors.push("Shared transitions, image viewer, and reduced-motion styles must be present.");
}
if (!siteExtras.includes("initCaseArtworkViewer") ||
    siteExtras.includes("initSectionIndex") ||
    !siteExtras.includes('setAttribute("aria-haspopup", "dialog")')) {
  errors.push("Shared project artwork viewer must remain accessible without generating page-level section navigation.");
}
if (!experienceStyles.includes("--qf-ease-standard") ||
    !experienceStyles.includes("--qf-radius-panel") ||
    !experienceStyles.includes("var(--color-accent, #FF6B5B)")) {
  errors.push("Shared UI design tokens must keep motion, surfaces, and accents consistent.");
}

const homeMotionStyles = await readText("css/home-scroll-transitions.css");
const homeMotionScript = await readText("js/home-scroll-transitions.js");
if (!homePage.includes("home-scroll-transitions.css") ||
    !homePage.includes("home-scroll-transitions.js") ||
    !homeMotionStyles.includes(".qf-scroll-takeover") ||
    !homeMotionStyles.includes(".qf-scroll-panel::before") ||
    !homeMotionStyles.includes("clip-path") ||
    !homeMotionStyles.includes("prefers-reduced-motion") ||
    !homeMotionScript.includes("clipPath") ||
    !homeMotionScript.includes("requestAnimationFrame") ||
    !homeMotionScript.includes("ResizeObserver") ||
    !homeMotionScript.includes("IntersectionObserver") ||
    !homeMotionScript.includes("prefers-reduced-motion") ||
    /will-change:\s*top\s*,\s*left\s*,\s*width\s*,\s*height/i.test(homeMotionStyles)) {
  errors.push("Homepage scroll transitions must use a reversible clipped fullscreen takeover, observer-based section reveals, and reduced-motion support without per-frame layout animation.");
}

const dossierStyles = await readText("css/dossier.css");
if (!dossierStyles.includes(".dossier-work-copy p") ||
    !dossierStyles.includes(".dossier-work-open:focus-visible") ||
    !dossierStyles.includes("@media (max-width: 700px)")) {
  errors.push("Selected Work must retain project context, visible keyboard focus, and mobile layout rules.");
}

const serviceWorker = await readText("sw.js");
if (!serviceWorker.includes("offline.html") || !serviceWorker.includes('addEventListener("fetch"') || !serviceWorker.includes("quefolio-static")) {
  errors.push("Service worker must cache the offline fallback and a versioned app shell.");
}
if (serviceWorker.includes("/js/palette.js") || relativeFiles.includes("js/palette.js")) {
  errors.push("Retired command palette script must not be cached or shipped.");
}
if (serviceWorker.includes("focus-mode.js") || relativeFiles.includes("js/focus-mode.js")) {
  errors.push("Retired Focus Mode script must not be cached or shipped.");
}
const offlinePage = await readText("offline.html");
if (!offlinePage.includes('name="robots"') || !offlinePage.includes("You’re offline")) {
  errors.push("Offline fallback must be noindex and explain the offline state.");
}


/* Final experience regressions: clean labels, valid overlays, and real page content. */
const activityAudit = await readText("html/activity.html");
if (!activityAudit.includes('class="activity-page-intro reveal"')) {
  errors.push("Activity must have a visible page introduction.");
}
if (activityAudit.includes('class="changelog-section"')) {
  errors.push("Empty Website Updates section must not be rendered on Activity.");
}
if (!activityAudit.includes('<div class="project-terminal" id="project-terminal" aria-hidden="true">') ||
    activityAudit.indexOf('<div class="project-terminal" id="project-terminal" aria-hidden="true">') > activityAudit.indexOf('<div class="project-terminal-dialog"')) {
  errors.push("The SZH project terminal must remain inside its hidden modal wrapper on Activity.");
}

const experiencePages = [
  "index.html",
  "html/about.html",
  "html/work.html",
  "html/lab.html",
  "html/activity.html",
  "html/contact.html",
  "html/gaming.html",
  "html/archive.html"
];
for (const file of experiencePages) {
  const html = await readText(file);
  if (!html.includes('<div class="project-terminal" id="project-terminal" aria-hidden="true">')) {
    errors.push(file + ": project terminal must be hidden inside its dialog wrapper.");
  }
}

const numberedLabelPattern = /\b0[1-9]\s*\/\s*[A-Z][A-Z /&-]{2,}/;
const numberedSuffixPattern = /\b[A-Z][A-Z /&-]{2,}\s*\/\s*0[1-9]\b/;
const numberedSequencePattern = /\b0[1-9]\s*\/\s*0[1-9]\b/;
const numberedMediaPattern = /\b0[1-9]\s+(?:SCREEN|SCREENS|STEP|PHASE|ITEM|PROJECT|SECTION)\b/i;
const numberedUiPattern = /(?:class=["'](?:arcade-game-number|resume-section-index)["'][^>]*>\s*0[1-9]|Lab\s*\/\s*00[1-9])/i;
const genericCtaPattern = /A good place to start|Have something in mind\?|Tell me what you’re working on\. We can figure out the right next step together\./i;
for (const file of htmlFiles) {
  const html = await readText(file);
  if (numberedLabelPattern.test(html) || numberedSuffixPattern.test(html) || numberedSequencePattern.test(html) || numberedMediaPattern.test(html) || numberedUiPattern.test(html)) {
    errors.push(file + ": decorative numbered UI labels must not return.");
  }
  if (genericCtaPattern.test(html)) {
    errors.push(file + ": repeated generic contact filler must not return.");
  }
}


const certificatesPageAudit = await readText("html/certificates.html");
let certificatesManifest;
try {
  certificatesManifest = JSON.parse(await readText("assets/certificates/manifest.json"));
} catch (error) {
  errors.push("Certificates manifest must be valid JSON: " + error.message);
  certificatesManifest = null;
}
if (!certificatesPageAudit.includes('data-page="certificates"') ||
    !certificatesPageAudit.includes("certificates.css") ||
    !certificatesPageAudit.includes("certificates.js") ||
    !certificatesPageAudit.includes('id="certificate-viewer"') ||
    !certificatesManifest || !Array.isArray(certificatesManifest.certificates) ||
    !certificatesManifest.certificates.length) {
  errors.push("Certificates page must include its scoped styling, accessible viewer, script, and a non-empty manifest.");
} else {
  const allowedCertificateTypes = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);
  for (const record of certificatesManifest.certificates) {
    if (!record || typeof record.file !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(record.file) ||
        record.file.includes("..") ||
        !allowedCertificateTypes.has(record.mediaType) ||
        !record.title || !record.award || !record.program || !record.issuer ||
        !record.eventDate || !record.alt ||
        !(await exists(path.join(root, "assets/certificates", record.file)))) {
      errors.push("A certificate manifest entry is incomplete or points to a missing/unsupported original file.");
      break;
    }
  }
}
const certificatesScriptAudit = await readText("js/certificates.js");
const certificatesStylesAudit = await readText("css/certificates.css");
if (!certificatesScriptAudit.includes("showModal") ||
    !certificatesScriptAudit.includes("download") ||
    !certificatesStylesAudit.includes(".certificate-viewer::backdrop") ||
    !certificatesStylesAudit.includes("prefers-reduced-motion")) {
  errors.push("Certificates must include a native full-size viewer, original-file download, and reduced-motion styling.");
}

const colophonAudit = await readText("html/colophon.html");
if (/command palette|\b0[1-9]\s*\//i.test(colophonAudit)) {
  errors.push("Colophon must describe current navigation and remain free of decorative section numbering.");
}
const contactFlowAudit = await readText("js/contact-flow.js");
if (/QUESTION\s+0[1-9]\s+OF\s+0[1-9]/i.test(contactFlowAudit)) {
  errors.push("Contact progress labels must not use zero-padded numbering.");
}
const projectStyleAudit = await readText("css/project.css");
if (/#(?:00ff41|070707|a5aaa5|a8ffb9|dfffe6)\b/i.test(projectStyleAudit)) {
  errors.push("Project case studies must use the shared Quefolio palette, not the old Matrix-green theme.");
}
const systemsAudit = await readText("js/data-systems.js");
if (/String\(index \+ 1\)\.padStart\(2,\s*['"]0['"]\)/.test(systemsAudit)) {
  errors.push("Generated featured project cards must not add decorative zero-padded sequence numbers.");
}

const homeAudit = await readText("index.html");
if (!homeAudit.includes("hero-editorial") ||
    !homeAudit.includes('data-scramble-text="Abdullah"') ||
    !homeAudit.includes('data-scramble-text="Al Masud"') ||
    homeAudit.includes("home-quick-nav") ||
    homeAudit.includes("data-home-quick-nav") ||
    homeAudit.includes("home-featured-section") ||
    homeAudit.includes("home-artifact")) {
  errors.push("Homepage must use the typography-led cover and omit featured artwork and page-level quick navigation.");
}
const labPageAudit = await readText("html/lab.html");
if (!labPageAudit.includes("Recent development") || !labPageAudit.includes('id="activity-feed"') ||
    homeAudit.includes("Recent development")) {
  errors.push("Recent development feed must be hosted on the Lab page.");
}
if (!homeAudit.includes("beyond-section") ||
    !homeAudit.includes('href="html/gaming.html"') ||
    !homeAudit.includes('href="/activity"')) {
  errors.push("Homepage must link into gaming, team experience, and public development activity.");
}


/* Shared navigation, live presence, project case files, and optional Arcade backend. */
const sharedHeaderPages = [
  "index.html", "html/about.html", "html/work.html", "html/lab.html",
  "html/activity.html", "html/contact.html", "html/gaming.html", "html/arcade.html"
];
const expectedNavigation = ["home", "about", "work", "lab", "activity", "contact", "gaming", "arcade"];
for (const file of sharedHeaderPages) {
  const html = await readText(file);
  const nav = html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/i)?.[0] || "";
  const links = [...nav.matchAll(/<a\b([^>]*?)data-page=["']([^"']+)["']([^>]*)>/gi)];
  const actual = links.map(match => match[2]);
  if (JSON.stringify(actual) !== JSON.stringify(expectedNavigation)) {
    errors.push(file + ": shared header navigation order or entries differ from the site standard.");
  }
  const gamingLink = links.find(match => match[2] === "gaming");
  if (!gamingLink || !/nav-link-secondary/.test(gamingLink[1] + gamingLink[3])) {
    errors.push(file + ": Gaming navigation separator hook is missing.");
  }
}


const headerAutoHidePages = [
  "index.html",
  "html/about.html", "html/work.html", "html/lab.html", "html/activity.html",
  "html/contact.html", "html/gaming.html", "html/arcade.html", "html/archive.html",
  "html/colophon.html", "html/certificates.html", "html/privacy.html", "html/resume.html", "html/terms.html",
  "html/thank-you.html"
];
for (const file of headerAutoHidePages) {
  const html = await readText(file);
  if (!html.includes('class="site-nav"') || !html.includes("ui-polish.js") || !html.includes("site-overhaul.css")) {
    errors.push(file + ": shared auto-hiding header dependencies are missing.");
  }
}
const headerAutoHideScript = await readText("js/ui-polish.js");
const headerAutoHideStyles = await readText("css/site-overhaul.css");
const mobileMenuStyles = await readText("css/style.css");
if (!headerAutoHideScript.includes("initHeaderAutoHide") ||
    !headerAutoHideScript.includes("requestAnimationFrame(updateFromScroll)") ||
    !headerAutoHideScript.includes('header.setAttribute("inert", "")') ||
    !headerAutoHideStyles.includes(".site-nav.is-scroll-hidden") ||
    !headerAutoHideStyles.includes("@media (prefers-reduced-motion: reduce)") ||
    mobileMenuStyles.includes("transform:translateX(calc(-1 * var(--menu-width)))") ||
    headerAutoHideStyles.includes("body.sidebar-open .site-nav.is-scroll-hidden")) {
  errors.push("The shared header must auto-hide accessibly, while the mobile menu overlays without shifting the page.");
}

const presencePage = await readText("html/activity.html");
if (!presencePage.includes('id="presence"') ||
    !presencePage.includes("data-discord-status") ||
    !presencePage.includes("data-spotify-song") ||
    !presencePage.includes("data-spotify-artist") ||
    !presencePage.includes("data-spotify-progress")) {
  errors.push("Activity must expose Discord and Spotify presence targets used by the shared live connection.");
}
if (!(await exists(path.join(root, "css/activity-presence.css")))) {
  errors.push("Activity presence cards are missing their scoped stylesheet.");
}

const arcadePageAudit = await readText("html/arcade.html");
const arcadeScriptAudit = await readText("js/arcade.js");
if (!arcadePageAudit.includes('id="arcade-global-list"') ||
    !arcadePageAudit.includes('id="arcade-global-optin"') ||
    !arcadePageAudit.includes('id="arcade-global-period"') ||
    !arcadePageAudit.includes('id="arcade-profile-runs"') ||
    !arcadePageAudit.includes('id="arcade-daily-progress-track"') ||
    !arcadeScriptAudit.includes("submitGlobalScore(currentGame, currentScore)") ||
    !arcadeScriptAudit.includes("quefolio-arcade-community-sharing-v1") ||
    !arcadeScriptAudit.includes("completeDailyChallenge") ||
    !arcadeScriptAudit.includes("recordResult(currentGame, outcome, currentScore)")) {
  errors.push("Arcade 2.0 must retain opt-in sharing, player stats, completion-based daily challenges, and leaderboard filters.");
}
const arcadeApiAudit = await readText("api/arcade/leaderboard.js");
if (!arcadeApiAudit.includes('["all", "week", "month", "season"]') ||
    !arcadeApiAudit.includes('query.set("created_at"')) {
  errors.push("Arcade leaderboard must validate and apply all-time, 7-day, and 30-day date filters in the database query.");
}
for (const requiredFile of [
  "api/arcade/leaderboard.js",
  "database/arcade-leaderboard.sql",
  "docs/arcade-leaderboard.md"
]) {
  if (!(await exists(path.join(root, requiredFile)))) errors.push("Arcade leaderboard setup is missing " + requiredFile + ".");
}

const experience3Page = await readText("html/arcade.html");
const experience3Script = await readText("js/arcade.js");
const profileApiAudit = await readText("api/arcade/profile.js");
const profileSqlAudit = await readText("database/arcade-3.sql");
const profileLeaderboardAudit = await readText("api/arcade/leaderboard.js");
const arcadeProfileStyles = await readText("css/arcade-seasonal.css");
if (!experience3Page.includes('id="arcade-profile-public-optin"') ||
    !experience3Page.includes('id="arcade-public-profile-view"') ||
    !experience3Page.includes('href="../css/arcade-seasonal.css?v=3"') ||
    !arcadeProfileStyles.includes(".arcade-public-profile-view") ||
    !arcadeProfileStyles.includes(".arcade-public-profile-score") ||
    !arcadeProfileStyles.includes(".arcade-public-profile-view[hidden]") ||
    !experience3Page.includes('<option value="season">Current season</option>') ||
    !experience3Script.includes("quefolio-arcade-public-profile-v1") ||
    !experience3Script.includes("profileToken") ||
    !profileApiAudit.includes("owner_token_hash") ||
    !profileSqlAudit.includes("create table if not exists public.arcade_players") ||
    !profileSqlAudit.includes("grant all on table public.arcade_players to service_role") ||
    !profileLeaderboardAudit.includes('"season"')) {
  errors.push("Arcade 3.0 must keep public player profiles opt-in, styled, ownership-protected, migration-backed, and season-filtered.");
}
const activityTimelinePage = await readText("html/activity.html");
const activityTimelineScript = await readText("js/activity.js");
const activityTimelineStyles = await readText("css/activity-timeline.css");
if (!activityTimelinePage.includes("activity-timeline-controls") ||
    !activityTimelinePage.includes("activity-timeline.css") ||
    !activityTimelineScript.includes("renderActivityTimeline") ||
    !activityTimelineScript.includes("data-activity-filter") ||
    !activityTimelineStyles.includes(".activity-timeline-item")) {
  errors.push("Activity must combine current presence and public GitHub events in an accessible filterable timeline.");
}
const sharedTransitionStyles = await readText("css/shared-project-transitions.css");
const projectImageTransitions = await readText("js/project-image-transitions.js");
if (!homePage.includes("shared-project-transitions.css") ||
    !sharedTransitionStyles.includes("@view-transition") ||
    !sharedTransitionStyles.includes("qf-project-finda") ||
    !sharedTransitionStyles.includes("qf-project-uta") ||
    !sharedTransitionStyles.includes("qf-project-viewer") ||
    !projectImageTransitions.includes("document.startViewTransition") ||
    !projectImageTransitions.includes("prefers-reduced-motion") ||
    !projectImageTransitions.includes("qf-project-viewer")) {
  errors.push("Project artwork must support native page transitions and reduced-motion-aware shared image-viewer transitions.");
}
for (const projectId of ["finda", "fluxbox", "spotify-activity", "uta"]) {
  const page = await readText("projects/" + projectId + "/index.html");
  if (!page.includes("shared-project-transitions.css") ||
      !page.includes("project-image-transitions.js") ||
      !page.includes("qf-case-hero-artwork") ||
      !page.includes('alt="')) {
    errors.push("Project case study " + projectId + " is missing shared-artwork transitions or accessible text.");
  }
}
for (const requiredFile of [
  "css/shared-project-transitions.css",
  "js/project-image-transitions.js",
  "css/activity-timeline.css",
  "css/arcade-seasonal.css",
  "database/arcade-3.sql",
  "api/arcade/profile.js"
]) {
  if (!(await exists(path.join(root, requiredFile)))) errors.push("Experience 3.0 is missing " + requiredFile + ".");
}

const caseStudyPages = relativeFiles.filter(file => /^projects\/[^/]+\/index\.html$/.test(file));
for (const file of caseStudyPages) {
  const html = await readText(file);
  if (!html.includes("case-study-navigation.css") || !html.includes("case-study-navigation.js")) {
    errors.push(file + ": project case file is missing shared section navigation.");
  }
}
for (const requiredFile of ["scripts/case-study-navigation.js", "css/case-study-navigation.css"]) {
  if (!(await exists(path.join(root, requiredFile)))) errors.push("Project section navigation is missing " + requiredFile + ".");
}

if (!(await exists(path.join(root, "playwright.config.mjs"))) ||
    !(await exists(path.join(root, "tests/site.spec.mjs"))) ||
    !(await exists(path.join(root, ".github/workflows/browser-quality.yml"))) ||
    !(await exists(path.join(root, "scripts/serve-site.mjs")))) {
  errors.push("Responsive browser QA configuration, runner, or workflow is incomplete.");
}


const ui4Styles = await readText("css/site-overhaul.css");
for (const token of ["--qf-type-section", "--qf-radius-card", "--qf-duration-ui", "--qf-ease-editorial"]) {
  if (!ui4Styles.includes(token)) errors.push("Quefolio UI 4.0 is missing shared design token " + token + ".");
}
if (!ui4Styles.includes("@media (prefers-reduced-motion: reduce)")) {
  errors.push("Quefolio UI 4.0 shared refinements must respect reduced motion.");
}
const ui4Home = await readText("index.html");
const ui4ProjectIds = [...ui4Home.matchAll(new RegExp('<article class="home-project-card[^]*?data-project-id="([^"]+)"[^]*?</article>', "g"))].map(match => match[1]);
if (ui4ProjectIds.slice(0, 3).join(",") !== "finda,spotify-activity,fluxbox") {
  errors.push("Selected Work must lead with FINDA, followed by Spotify Activity Card and Fluxbox.");
}
if (ui4Home.includes('class="hero-artifact"') ||
    !ui4Home.includes('data-scramble-text="Abdullah"') ||
    !ui4Home.includes('id="hero-role-rotator"')) {
  errors.push("Homepage must use the identity-led hero without the UTA feature panel.");
}

/* Restored shared Control Panel and the no-gradient header contract. */
const controlPanelPages = [
  "index.html", "html/about.html", "html/work.html", "html/lab.html",
  "html/activity.html", "html/contact.html", "html/gaming.html",
  "html/archive.html", "html/certificates.html", "html/arcade.html"
];
for (const file of controlPanelPages) {
  const html = await readText(file);
  for (const id of ["site-sidebar", "sidebar-toggle", "clock", "sidebar-date",
    "mobile-theme-toggle", "sound-toggle", "sound-track", "sound-volume",
    "sound-volume-value", "volume-slider", "audio-now-playing",
    "audio-track-name", "audio-visualizer"]) {
    if (!idExists(html, id)) errors.push(file + ": restored Control Panel is missing #" + id + ".");
  }
  if (!html.includes("/js/audio.js") || !html.includes("TOOLS &amp; SHORTCUTS")) {
    errors.push(file + ": restored Control Panel scripts or tools disclosure are missing.");
  }
}
const sidebarController = await readText("js/sidebar.js");
const hasKeyboardPaging =
  sidebarController.includes('key !== "j" && key !== "k"') &&
  sidebarController.includes('window.addEventListener("keydown"') &&
  (sidebarController.includes("window.scrollBy") || sidebarController.includes("window.scrollTo")) &&
  sidebarController.includes("window.innerHeight");
if (!hasKeyboardPaging) {
  errors.push("Control Panel J and K page-navigation shortcuts must remain functional.");
}
const audioController = await readText("js/audio.js");
if (!audioController.includes("/assets/audio/") || audioController.includes("Focus mode")) {
  errors.push("Ambient audio must load from the root asset path and must not restore retired Focus Mode.");
}
for (const track of ["brown-noise.mp3", "rain.mp3", "deep-space.mp3", "night-drive.mp3", "low-frequency.mp3"]) {
  if (!(await exists(path.join(root, "assets/audio", track)))) {
    errors.push("Ambient audio track is missing: " + track);
  }
}
const headerStyles = await readText("css/site-overhaul.css");
const baseStyles = await readText("css/style.css");
if (!headerStyles.includes("padding: 14px 0") ||
    !headerStyles.includes("padding: 9px 0") ||
    !headerStyles.includes("background: transparent") ||
    !headerStyles.includes("background: var(--bg)") ||
    !headerStyles.includes("#sidebar-toggle.sidebar-toggle") ||
    !headerStyles.includes("position: relative !important")) {
  errors.push("Shared header must retain the measured spacing, transparent top state, solid scrolled state, and in-header Control Panel trigger.");
}
if (!baseStyles.slice(-1800).includes("background: transparent") ||
    baseStyles.slice(-1800).includes("rgba(7,7,7")) {
  errors.push("Base header styles must not reintroduce the black gradient or pill surface.");
}

const homepageStyleAudit = await readText("css/ui-polish.css");
if (/\.section-header::before/i.test(homepageStyleAudit)) {
  errors.push("Section headings must not have decorative marks before their text.");
}
if (/status-indicator|status-dot|beyond-card-index|A closer look at a few things|The problems I spend the most time|Software is one part of what I do|A good place to start|Independent developer|SCROLL TO EXPLORE/i.test(ui4Home)) {
  errors.push("Homepage contains a decorative status marker or generic filler copy.");
}
if (/class=["'][^"']*(?:home-quick-nav|qf-section-index|page-quick-nav)[^"']*["']/.test(ui4Home)) {
  errors.push("Homepage must not render page-level quick navigation.");
}


if (errors.length) {
  console.error("Site quality checks failed:");
  for (const error of errors) console.error("- " + error);
  process.exitCode = 1;
} else {
  console.log("Site quality checks passed: " + htmlFiles.length + " HTML pages, " + jsFiles.length + " JavaScript files, local links/assets, metadata, and team classification.");
}
