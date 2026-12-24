document.addEventListener("DOMContentLoaded", () => {
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    const registerWorker = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
  }

  const footer = document.querySelector("footer");
  const isCasePage = document.querySelector(".case-main, .team-main");
  if (footer && isCasePage && !footer.classList.contains("site-footer")) {
    const missingPolicyLinks = [
      ...(!footer.querySelector('a[href="/privacy"], a[href="/privacy/"]') ? [{ href: "/privacy", label: "PRIVACY" }] : []),
      ...(!footer.querySelector('a[href="/terms"], a[href="/terms/"]') ? [{ href: "/terms", label: "TERMS" }] : [])
    ];
    if (missingPolicyLinks.length) {
      const links = footer.querySelector(".site-policy-links") || document.createElement("nav");
      links.className = "site-policy-links";
      links.setAttribute("aria-label", "Legal");
      missingPolicyLinks.forEach(({ href, label }) => {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        links.append(link);
      });
      if (!links.isConnected) footer.append(links);
    }
  }

  if (isCasePage && !document.querySelector(".mobile-contact-cta")) {
    const cta = document.createElement("a");
    cta.className = "mobile-contact-cta";
    cta.href = "/contact";
    cta.textContent = "GET IN TOUCH ↗";
    cta.setAttribute("aria-label", "Get in touch");
    document.body.append(cta);
  }


  /* Consistent page navigation and project artwork viewing. */
  const pinNavigation = (nav, slotClass, sentinelClass, fixedClass, preserveWidth = false) => {
    if (!nav) return;

    const slot = document.createElement("div");
    slot.className = slotClass;

    const sentinel = document.createElement("span");
    sentinel.className = sentinelClass;
    sentinel.setAttribute("aria-hidden", "true");

    nav.before(slot);
    slot.append(sentinel, nav);

    const syncSlot = () => {
      slot.style.height = Math.ceil(nav.getBoundingClientRect().height) + "px";
      if (preserveWidth) slot.style.width = Math.ceil(nav.getBoundingClientRect().width) + "px";
    };

    const updatePinnedState = () => {
      // Pin only after the navigation's original position crosses the header.
      const hasPassedHeader = sentinel.getBoundingClientRect().top <= 80;
      nav.classList.toggle(fixedClass, hasPassedHeader);
    };

    syncSlot();
    if ("ResizeObserver" in window) new ResizeObserver(syncSlot).observe(nav);
    window.addEventListener("resize", syncSlot, { passive: true });
    window.addEventListener("scroll", updatePinnedState, { passive: true });
    updatePinnedState();
  };

  const initSectionIndex = () => {
    const main = document.querySelector(".case-main, .team-main, main#main-content, main.page-main, main.archive-page");
    if (!main || main.querySelector(":scope > .qf-section-index")) return;

    const caseBlocks = [...main.querySelectorAll(".case-grid > .case-block")];
    const candidates = caseBlocks.length
      ? caseBlocks
      : [...main.querySelectorAll("section, .archive-section")].filter(section =>
          !section.parentElement?.closest("section") &&
          section.closest("main") === main &&
          section.querySelector("h2")
        );

    const entries = candidates.map((section, index) => {
      const heading = section.querySelector("h2");
      const label = heading?.textContent?.replace(/\s+/g, " ").trim();
      if (!label) return null;

      if (!section.id) {
        const base = label.toLowerCase()
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "section";
        let id = base;
        let suffix = 2;
        while (document.getElementById(id)) id = base + "-" + suffix++;
        section.id = id;
      }
      section.style.scrollMarginTop = "132px";
      return { section, id: section.id, label, index };
    }).filter(Boolean);

    const isHomePage = main.hasAttribute("data-home-quick-nav");
    const minimum = 3;
    if (entries.length < minimum) return;

    const nav = document.createElement("nav");
    nav.className = isHomePage ? "qf-section-index home-quick-nav" : "qf-section-index";
    nav.setAttribute("aria-label", "Page sections");
    const links = document.createElement("div");
    links.className = "qf-section-index-links";
    const linkById = new Map();

    const setActive = id => {
      linkById.forEach((link, key) => {
        if (key === id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });

      const activeLink = linkById.get(id);
      if (activeLink && links.scrollWidth > links.clientWidth + 2) {
        const linkLeft = activeLink.offsetLeft;
        const targetLeft = Math.max(0, linkLeft - (links.clientWidth - activeLink.offsetWidth) / 2);
        const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        links.scrollTo({ left: targetLeft, behavior });
      }
    };

    entries.forEach(entry => {
      const link = document.createElement("a");
      link.href = "#" + entry.id;
      link.textContent = entry.label;
      link.addEventListener("click", () => setActive(entry.id));
      links.append(link);
      linkById.set(entry.id, link);
    });

    nav.append(links);
    const insertionPoint = main.querySelector(":scope > .hero, :scope > .archive-hero, :scope > .case-meta");
    if (insertionPoint) insertionPoint.after(nav);
    else entries[0].section.before(nav);
    nav.style.margin = "0";
    pinNavigation(nav, "qf-section-index-slot", "qf-section-index-sentinel", "is-fixed");

    const initialId = location.hash.slice(1);
    setActive(linkById.has(initialId) ? initialId : entries[0].id);

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(observed => {
        const visible = observed
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      }, { rootMargin: "-22% 0px -66% 0px", threshold: 0 });
      entries.forEach(entry => observer.observe(entry.section));
    }

    window.addEventListener("hashchange", () => {
      const id = location.hash.slice(1);
      if (linkById.has(id)) setActive(id);
    });
  };

  const initCaseArtworkViewer = () => {
    const main = document.querySelector(".case-main[data-project-file]");
    const artworkItems = main ? [...main.querySelectorAll(".case-hero .case-brand-logo, .qf-case-gallery img")] : [];
    if (!main || !artworkItems.length) return;

    const heroArtwork = main.querySelector(".case-hero .case-brand-logo");
    const syncArtwork = artwork => {
      if (!artwork || artwork.hidden || !artwork.naturalWidth) return;
      artwork.tabIndex = 0;
      artwork.setAttribute("role", "button");
      artwork.setAttribute("aria-haspopup", "dialog");
      artwork.setAttribute("aria-label", "View full-size image: " + (artwork.alt || "Project artwork"));
      if (artwork === heroArtwork && artwork.naturalWidth >= 520 && artwork.naturalHeight >= 220 && artwork.naturalWidth / artwork.naturalHeight >= 1.25) {
        artwork.classList.add("qf-case-artwork-wide");
      }
    };

    const dialog = document.createElement("dialog");
    dialog.className = "qf-image-viewer";
    dialog.setAttribute("aria-label", "Project artwork preview");
    const close = document.createElement("button");
    close.className = "qf-image-viewer-close";
    close.type = "button";
    close.setAttribute("aria-label", "Close image preview");
    close.innerHTML = '<span aria-hidden="true">×</span>';
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.alt = "Project artwork";
    image.decoding = "async";
    const caption = document.createElement("figcaption");
    figure.append(image, caption);
    dialog.append(close, figure);
    document.body.append(dialog);

    let lastTrigger = null;
    const open = artwork => {
      if (!artwork || artwork.hidden || (!artwork.currentSrc && !artwork.src) || typeof dialog.showModal !== "function") return;
      lastTrigger = artwork;
      image.src = artwork.currentSrc || artwork.src;
      image.alt = artwork.alt || "Project artwork";
      caption.textContent = artwork.alt || "Project artwork";
      dialog.showModal();
      close.focus({ preventScroll: true });
    };

    artworkItems.forEach(artwork => {
      artwork.addEventListener("load", () => syncArtwork(artwork));
      if (artwork.complete) syncArtwork(artwork);
      artwork.addEventListener("click", () => open(artwork));
      artwork.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        open(artwork);
      });
    });

    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (lastTrigger?.isConnected) lastTrigger.focus({ preventScroll: true });
    });
  };

  const initEsportsNavigation = () => {
    const nav = document.querySelector(".esports-hub-nav");
    if (!nav) return;
    pinNavigation(nav, "esports-nav-slot", "esports-nav-sentinel", "is-fixed", true);
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const targets = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);
    const setActive = id => links.forEach(link => {
      if (link.hash.slice(1) === id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    if (location.hash) setActive(location.hash.slice(1));
    if ("IntersectionObserver" in window && targets.length) {
      const observer = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      }, { rootMargin: "-24% 0px -64% 0px", threshold: 0 });
      targets.forEach(target => observer.observe(target));
    }
    window.addEventListener("hashchange", () => setActive(location.hash.slice(1)));
  };

  initSectionIndex();
  initEsportsNavigation();
  initCaseArtworkViewer();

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
