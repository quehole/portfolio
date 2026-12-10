(() => {
  "use strict";

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const page = document.body.dataset.page;
  if (page) {
    const currentFile = page === "home" ? "index.html" : page + ".html";
    document.querySelectorAll(".mobile-menu-links a").forEach((link) => {
      const href = (link.getAttribute("href") || "").split("#")[0];
      if (href === currentFile) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    link.relList.add("noopener");
    link.relList.add("noreferrer");
  });

  const viewportHeight = window.innerHeight || 0;
  document.querySelectorAll("img").forEach((img) => {
    if (!img.hasAttribute("decoding")) img.decoding = "async";
    if (!img.hasAttribute("loading") && img.getBoundingClientRect().top > viewportHeight * 1.25) {
      img.loading = "lazy";
    }
  });

  const progress = document.createElement("div");
  progress.className = "page-progress";
  progress.setAttribute("role", "progressbar");
  progress.setAttribute("aria-label", "Page scroll progress");
  progress.setAttribute("aria-valuemin", "0");
  progress.setAttribute("aria-valuemax", "100");
  progress.setAttribute("aria-valuenow", "0");
  document.body.append(progress);

  const backToTop = document.createElement("button");
  backToTop.className = "back-to-top";
  backToTop.type = "button";
  backToTop.textContent = "↑";
  backToTop.setAttribute("aria-label", "Back to top");
  backToTop.title = "Back to top";
  backToTop.hidden = true;
  document.body.append(backToTop);

  let scrollFrame = 0;
  const updateScrollUI = () => {
    scrollFrame = 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const percent = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
    progress.style.transform = "scaleX(" + (percent / 100) + ")";
    progress.setAttribute("aria-valuenow", String(Math.round(percent)));
    backToTop.hidden = window.scrollY < 520;
    backToTop.classList.toggle("is-visible", !backToTop.hidden);
  };
  const queueScrollUpdate = () => {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollUI);
  };

  window.addEventListener("scroll", queueScrollUpdate, { passive: true });
  window.addEventListener("resize", queueScrollUpdate, { passive: true });
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });
  updateScrollUI();

  // Accessible slide-out utility sidebar.
  const sidebar = document.getElementById("site-sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebarClose = document.getElementById("sidebar-close");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");

  if (sidebar && sidebarToggle && sidebarClose && sidebarBackdrop) {
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const openSidebar = () => {
      sidebarBackdrop.hidden = false;
      sidebar.inert = false;
      sidebar.classList.add("is-open");
      sidebarBackdrop.classList.add("is-open");
      sidebar.setAttribute("aria-hidden", "false");
      sidebarToggle.setAttribute("aria-expanded", "true");
      sidebarToggle.setAttribute("aria-label", "Close control center");
      document.body.classList.add("sidebar-open");
      sidebarClose.focus();
    };
    const closeSidebar = (restoreFocus = true) => {
      sidebar.classList.remove("is-open");
      sidebarBackdrop.classList.remove("is-open");
      sidebar.setAttribute("aria-hidden", "true");
      sidebar.inert = true;
      sidebarToggle.setAttribute("aria-expanded", "false");
      sidebarToggle.setAttribute("aria-label", "Open control center");
      sidebarBackdrop.hidden = true;
      document.body.classList.remove("sidebar-open");
      if (restoreFocus) sidebarToggle.focus();
    };

    sidebarToggle.addEventListener("click", () => {
      if (sidebarToggle.getAttribute("aria-expanded") === "true") closeSidebar(false);
      else openSidebar();
    });
    sidebarClose.addEventListener("click", () => closeSidebar());
    sidebarBackdrop.addEventListener("click", () => closeSidebar());
    sidebar.querySelectorAll("a[href]").forEach(link => link.addEventListener("click", () => closeSidebar(false)));
    document.addEventListener("keydown", event => {
      if (!sidebar.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeSidebar();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...sidebar.querySelectorAll(focusableSelector)].filter(element => element.getClientRects().length);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }



  const explorer = document.getElementById("project-explorer-grid");
  const search = document.getElementById("project-search");
  const status = document.getElementById("project-filter-status");
  const emptyState = document.getElementById("project-filter-empty");
  const reset = document.getElementById("project-filter-reset");

  if (!explorer || !search || !status) return;

  const filterButtons = [...document.querySelectorAll("[data-project-filter]")];
  const cards = [...explorer.querySelectorAll(".project-os-card[data-project-type]")];
  let activeFilter = "all";

  const categoryOf = (card) => {
    const type = (card.dataset.projectType || "").toLowerCase();
    const projectStatus = (card.dataset.projectStatus || "").toLowerCase();

    if (projectStatus.includes("previous project")) return "previous";
    if (/utility|cli|desktop/.test(type)) return "tools";
    if (/serverless|discord bot|compatibility/.test(type)) return "integrations";
    if (/online store|email|esports organization/.test(type)) return "products";
    return "apps";
  };

  const updateGroupLabels = () => {
    const labels = [...explorer.querySelectorAll(".project-group-label")];
    labels.forEach((label) => {
      let sibling = label.nextElementSibling;
      let visibleCards = 0;
      while (sibling && !sibling.classList.contains("project-group-label")) {
        if (sibling.matches(".project-os-card") && !sibling.hidden) visibleCards += 1;
        sibling = sibling.nextElementSibling;
      }
      label.hidden = visibleCards === 0;
    });
  };

  const applyFilters = () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;

    cards.forEach((card) => {
      const matchesCategory = activeFilter === "all" || categoryOf(card) === activeFilter;
      const matchesSearch = !query || card.textContent.toLowerCase().includes(query);
      card.hidden = !(matchesCategory && matchesSearch);
      if (!card.hidden) visible += 1;
    });

    updateGroupLabels();
    status.textContent = "Showing " + visible + " of " + cards.length + " projects.";
    if (emptyState) emptyState.hidden = visible !== 0;

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.projectFilter === activeFilter));
    });
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.projectFilter || "all";
      applyFilters();
    });
  });

  search.addEventListener("input", applyFilters);
  reset?.addEventListener("click", () => {
    search.value = "";
    activeFilter = "all";
    applyFilters();
    search.focus();
  });

  applyFilters();
})();