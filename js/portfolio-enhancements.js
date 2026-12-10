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


  const interactiveOrb = document.getElementById("interactive-orb");
  if (interactiveOrb) {
    const resetOrbTilt = () => {
      interactiveOrb.style.setProperty("--orb-tilt-x", "0deg");
      interactiveOrb.style.setProperty("--orb-tilt-y", "0deg");
      interactiveOrb.style.setProperty("--orb-pointer-x", "0px");
      interactiveOrb.style.setProperty("--orb-pointer-y", "0px");
    };

    interactiveOrb.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || reducedMotion) return;
      const bounds = interactiveOrb.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      interactiveOrb.style.setProperty("--orb-tilt-y", `${(x * 15).toFixed(2)}deg`);
      interactiveOrb.style.setProperty("--orb-tilt-x", `${(-y * 15).toFixed(2)}deg`);
      interactiveOrb.style.setProperty("--orb-pointer-x", `${(x * 12).toFixed(1)}px`);
      interactiveOrb.style.setProperty("--orb-pointer-y", `${(y * 12).toFixed(1)}px`);
    });

    interactiveOrb.addEventListener("pointerleave", resetOrbTilt);
    interactiveOrb.addEventListener("click", () => {
      const energized = interactiveOrb.classList.toggle("is-awake");
      interactiveOrb.setAttribute("aria-pressed", String(energized));
      interactiveOrb.title = energized ? "Click to calm" : "Click to energize";
    });
    interactiveOrb.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        interactiveOrb.click();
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