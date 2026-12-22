document.addEventListener("DOMContentLoaded", () => {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const registerWorker = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
  }

  const footer = document.querySelector("footer");
  if (footer && !footer.querySelector(".site-policy-links")) {
    const links = document.createElement("nav");
    links.className = "site-policy-links";
    links.setAttribute("aria-label", "Legal");
    links.innerHTML = '<a href="/privacy">PRIVACY</a><a href="/terms">TERMS</a>';
    footer.append(links);
  }

  const isCasePage = document.querySelector(".case-main, .team-main");
  if (isCasePage && !document.querySelector(".mobile-contact-cta")) {
    const cta = document.createElement("a");
    cta.className = "mobile-contact-cta";
    cta.href = "/contact";
    cta.textContent = "GET IN TOUCH ↗";
    cta.setAttribute("aria-label", "Get in touch");
    document.body.append(cta);
  }

  const loadAnalytics = () => {
    if (document.querySelector('script[data-quefolio-analytics]')) return;
    const script = document.createElement("script");
    script.defer = true;
    script.src = "/_vercel/insights/script.js";
    script.dataset.quefolioAnalytics = "true";
    document.head.append(script);
  };

  let choice = null;
  try { choice = localStorage.getItem("quefolio-analytics-consent"); } catch {}
  if (choice === "accepted") {
    loadAnalytics();
    return;
  }
  if (choice === "declined") return;

  // Ask for analytics consent on the homepage only.
  const isHomePage = document.body?.dataset?.page === "home";
  if (!isHomePage) return;

  const notice = document.createElement("aside");
  notice.className = "privacy-consent";
  notice.setAttribute("role", "dialog");
  notice.setAttribute("aria-label", "Analytics preferences");
  notice.innerHTML = '<div><strong>Privacy preferences</strong><p>Optional, privacy-friendly Vercel Web Analytics will only load if you allow it. <a href="/privacy">Read the privacy policy</a>.</p></div><div class="privacy-consent-actions"><button type="button" data-choice="declined">Decline</button><button type="button" data-choice="accepted">Allow analytics</button></div>';
  document.body.append(notice);
  notice.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.choice;
      try { localStorage.setItem("quefolio-analytics-consent", next); } catch {}
      notice.remove();
      if (next === "accepted") loadAnalytics();
    });
  });
});
