(() => {
  "use strict";

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const page = document.body.dataset.page;
  if (page) {
    const currentFile = page === "home" ? "index.html" : (location.pathname.includes("/html/") ? `../html/${page}.html` : `html/${page}.html`);
    document.querySelectorAll(".nav-links a").forEach((link) => {
      const href = (link.getAttribute("href") || "").split("#")[0];
      if (href === currentFile) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }
  if (page) {
    const currentFile = page === "home" ? "index.html" : (location.pathname.includes("/html/") ? `../html/${page}.html` : `html/${page}.html`);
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

  const explorer = document.getElementById("project-explorer-grid");
  const search = document.getElementById("project-search");
  const status = document.getElementById("project-filter-status");
  const emptyState = document.getElementById("project-filter-empty");
  const reset = document.getElementById("project-filter-reset");
  const techSelection = document.getElementById("project-tech-selection");
  const techSelectionName = document.getElementById("project-tech-selection-name");
  const clearTech = document.getElementById("project-tech-clear");

  if (!explorer || !search || !status) return;

  const filterButtons = [...document.querySelectorAll("[data-project-filter]")];
  const cards = [...explorer.querySelectorAll(".project-os-card[data-project-type]")];
  let activeFilter = "all";
  let activeTechnology = "";

  const categoriesOf = (card) => {
    const explicit = (card.dataset.projectCategories || "").trim().toLowerCase();
    if (explicit) return explicit.split(/\s+/);
    const type = (card.dataset.projectType || "").toLowerCase();
    const projectStatus = (card.dataset.projectStatus || "").toLowerCase();

    if (projectStatus.includes("previous project")) return ["previous"];
    if (/roblox game|game/.test(type)) return ["games"];
    if (/discord bot/.test(type)) return ["community", "integrations"];
    if (/serverless|compatibility/.test(type)) return ["integrations"];
    if (/utility|cli|desktop/.test(type)) return ["tools"];
    if (/online store|email|esports organization/.test(type)) return ["products"];
    return ["apps"];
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
      const matchesCategory = activeFilter === "all" || categoriesOf(card).includes(activeFilter);
      const matchesSearch = !query || card.textContent.toLowerCase().includes(query);
      const matchesTechnology = !activeTechnology || [...card.querySelectorAll("[data-tech-filter]")]
        .some((tag) => (tag.dataset.techFilter || "").trim().toLowerCase() === activeTechnology);
      card.hidden = !(matchesCategory && matchesSearch && matchesTechnology);
      if (!card.hidden) visible += 1;
    });

    updateGroupLabels();
    const technologyLabel = activeTechnology ? " using " + activeTechnology.toUpperCase() : "";
    status.textContent = "Showing " + visible + " of " + cards.length + " projects" + technologyLabel + ".";
    if (emptyState) emptyState.hidden = visible !== 0;
    if (techSelection) techSelection.hidden = !activeTechnology;
    if (techSelectionName) techSelectionName.textContent = activeTechnology.toUpperCase();
    explorer.querySelectorAll("[data-tech-filter]").forEach((tag) => {
      tag.setAttribute("aria-pressed", String((tag.dataset.techFilter || "").trim().toLowerCase() === activeTechnology));
    });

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

  explorer.addEventListener("click", (event) => {
    const tag = event.target.closest("[data-tech-filter]");
    if (!tag || !explorer.contains(tag)) return;
    activeTechnology = (tag.dataset.techFilter || "").trim().toLowerCase();
    applyFilters();
  });

  clearTech?.addEventListener("click", () => {
    activeTechnology = "";
    applyFilters();
  });

  search.addEventListener("input", applyFilters);
  reset?.addEventListener("click", () => {
    search.value = "";
    activeFilter = "all";
    activeTechnology = "";
    applyFilters();
    search.focus();
  });

  applyFilters();
})();