(() => {
  "use strict";

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  // Restrained magnetic response for primary actions on fine-pointer devices.
  if (!reducedMotion && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".button, .footer-cta-link, .project-link").forEach((control) => {
      const strength = control.matches(".footer-cta-link") ? 0.16 : 0.12;
      control.addEventListener("pointermove", (event) => {
        const rect = control.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        control.style.setProperty("--magnetic-x", (dx * strength).toFixed(2) + "px");
        control.style.setProperty("--magnetic-y", (dy * strength).toFixed(2) + "px");
      });
      control.addEventListener("pointerleave", () => {
        control.style.setProperty("--magnetic-x", "0px");
        control.style.setProperty("--magnetic-y", "0px");
      });
      control.addEventListener("pointercancel", () => {
        control.style.setProperty("--magnetic-x", "0px");
        control.style.setProperty("--magnetic-y", "0px");
      });
    });
  }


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


  /* Page transitions and restrained parallax. */
  if (!reducedMotion) {
    /* Subtle hero parallax: the text and its background move at different rates. */
    const hero = document.querySelector(".page-main > .hero");
    const heroCopy = hero?.querySelector(".hero-copy");
    const heroIndex = hero?.querySelector(".hero-index");
    if (hero) {
      let parallaxFrame = 0;
      const coarsePointer = window.matchMedia("(hover: none), (pointer: coarse)").matches;
      const foregroundTravel = coarsePointer ? 10 : 22;
      const backgroundTravel = coarsePointer ? 5 : 12;
      const updateParallax = () => {
        parallaxFrame = 0;
        const rect = hero.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, -rect.top / Math.max(1, rect.height)));
        hero.style.setProperty("--hero-backdrop-y", `${progress * -backgroundTravel}px`);
        if (heroCopy) heroCopy.style.setProperty("--hero-parallax-y", `${progress * foregroundTravel}px`);
        if (heroIndex) heroIndex.style.setProperty("--hero-parallax-y", `${progress * 28}px`);
      };
      window.addEventListener("scroll", () => {
        if (!parallaxFrame) parallaxFrame = requestAnimationFrame(updateParallax);
      }, { passive: true });
      window.addEventListener("resize", () => {
        if (!parallaxFrame) parallaxFrame = requestAnimationFrame(updateParallax);
      }, { passive: true });
      updateParallax();
    }
  }

/* Cursor-driven 3D depth for the hero, kept deliberately subtle. */
  const depthHero = document.querySelector(".hero");
  const depthCopy = depthHero?.querySelector(".hero-copy");
  const depthPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (depthHero && depthCopy && depthPointer && !reducedMotion) {
    let depthFrame = 0, pointerX = 0, pointerY = 0;
    const updateDepth = () => {
      depthFrame = 0;
      const bounds = depthHero.getBoundingClientRect();
      const nx = Math.max(-1,Math.min(1,(pointerX-bounds.left)/Math.max(1,bounds.width)*2-1));
      const ny = Math.max(-1,Math.min(1,(pointerY-bounds.top)/Math.max(1,bounds.height)*2-1));
      depthCopy.style.setProperty("--hero-rotate-y", `${nx*2.1}deg`);
      depthCopy.style.setProperty("--hero-rotate-x", `${-ny*1.35}deg`);
    };
    depthHero.addEventListener("pointermove",(event)=>{ pointerX=event.clientX; pointerY=event.clientY; if(!depthFrame) depthFrame=requestAnimationFrame(updateDepth); },{passive:true});
    depthHero.addEventListener("pointerleave",()=>{ depthCopy.style.setProperty("--hero-rotate-x","0deg"); depthCopy.style.setProperty("--hero-rotate-y","0deg"); });
  }
  const countValues = document.querySelectorAll("[data-count]");
  if (countValues.length && !reducedMotion) {
    const countObserver = new IntersectionObserver((entries,observer)=>{
      entries.forEach((entry)=>{
        if(!entry.isIntersecting) return;
        const node=entry.target,target=Number(node.dataset.count);
        if(!Number.isFinite(target)){observer.unobserve(node);return;}
        const decimals=Math.max(0,Math.min(3,Number(node.dataset.decimals)||0)),suffix=node.dataset.suffix||"",start=performance.now(),duration=900;
        const tick=(now)=>{const p=Math.min(1,(now-start)/duration),eased=1-Math.pow(1-p,3);node.textContent=(target*eased).toFixed(decimals)+suffix;if(p<1)requestAnimationFrame(tick);};
        requestAnimationFrame(tick);observer.unobserve(node);
      });
    },{threshold:.55});
    countValues.forEach((node)=>countObserver.observe(node));
  }


  /* Project archive views: a reliable grid by default, with an optional draggable canvas. */
  const explorer = document.getElementById("project-explorer-grid");
  const galleryView = document.getElementById("project-gallery-view");
  const galleryCanvas = document.getElementById("project-gallery-canvas");
  const galleryReset = document.getElementById("project-gallery-reset");
  const galleryHint = document.getElementById("project-gallery-hint");
  const galleryPrev = document.getElementById("project-gallery-prev");
  const galleryNext = document.getElementById("project-gallery-next");

  if (explorer && galleryView) {
    const canvasWorld = document.createElement("div");
    canvasWorld.className = "project-canvas-world";
    const galleryCards = [...explorer.querySelectorAll(".project-os-card")];
    let canvasWrapped = false;
    let canvasActive = false;
    let canvasDragStart = null;
    let canvasPanStart = { x:0, y:0 };
    let canvasPan = { x:0, y:0 };

    const visibleCards = () => galleryCards.filter((card) => !card.hidden);

    const wrapCanvasContent = () => {
      if (canvasWrapped) return;
      while (explorer.firstChild) canvasWorld.appendChild(explorer.firstChild);
      explorer.appendChild(canvasWorld);
      canvasWrapped = true;
    };

    const unwrapCanvasContent = () => {
      if (!canvasWrapped) return;
      while (canvasWorld.firstChild) explorer.insertBefore(canvasWorld.firstChild, canvasWorld);
      canvasWorld.remove();
      canvasWrapped = false;
    };

    const setPan = (x, y) => {
      const maxX = Math.min(0, explorer.clientWidth - canvasWorld.offsetWidth);
      const maxY = Math.min(0, explorer.clientHeight - canvasWorld.offsetHeight);
      canvasPan = {
        x:Math.max(maxX, Math.min(0, x)),
        y:Math.max(maxY, Math.min(0, y))
      };
      explorer.style.setProperty("--canvas-pan-x", canvasPan.x + "px");
      explorer.style.setProperty("--canvas-pan-y", canvasPan.y + "px");
    };

    const layoutCanvas = () => {
      const cards = visibleCards();
      const mobile = window.matchMedia("(max-width: 760px)").matches;
      const columns = mobile ? 3 : Math.min(6, Math.max(3, Math.ceil(Math.sqrt(cards.length * 1.45))));
      const cardWidth = mobile ? 226 : 270;
      const pitchX = mobile ? 258 : 310;
      const pitchY = mobile ? 382 : 420;
      const rows = Math.ceil(cards.length / columns);
      const width = Math.max(explorer.clientWidth, 90 + columns * pitchX);
      const height = Math.max(explorer.clientHeight, 70 + rows * pitchY);

      canvasWorld.style.width = width + "px";
      canvasWorld.style.height = height + "px";

      cards.forEach((card, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        const x = 52 + column * pitchX + (row % 2 ? 24 : 0);
        const y = 42 + row * pitchY + (column % 2 ? 18 : 0);
        card.style.setProperty("--canvas-x", x + "px");
        card.style.setProperty("--canvas-y", y + "px");
        card.style.setProperty("--canvas-width", cardWidth + "px");
        card.style.setProperty("--canvas-tilt", ((index % 3) - 1) * .65 + "deg");
        card.setAttribute("aria-roledescription", "project in draggable gallery");
      });

      galleryCards.filter((card) => card.hidden).forEach((card) => {
        card.style.removeProperty("--canvas-x");
        card.style.removeProperty("--canvas-y");
        card.removeAttribute("aria-roledescription");
      });

      setPan(canvasPan.x, canvasPan.y);
    };

    const setGridMode = () => {
      canvasActive = false;
      explorer.classList.remove("is-infinite-gallery", "is-canvas-dragging", "is-carousel", "is-flat-gallery");
      unwrapCanvasContent();
      explorer.removeAttribute("tabindex");
      explorer.removeAttribute("aria-label");
      explorer.removeAttribute("role");
      explorer.style.removeProperty("--canvas-pan-x");
      explorer.style.removeProperty("--canvas-pan-y");
      galleryView.setAttribute("aria-pressed", "true");
      galleryView.textContent = "Grid view";
      galleryCanvas?.setAttribute("aria-pressed", "false");
      if (galleryReset) galleryReset.hidden = true;
      if (galleryHint) galleryHint.textContent = "Browse the project archive";
      const navigation = document.querySelector(".project-gallery-navigation");
      if (navigation) navigation.hidden = true;
    };

    const setCanvasMode = () => {
      if (canvasActive) return;
      canvasActive = true;
      wrapCanvasContent();
      explorer.classList.add("is-infinite-gallery");
      explorer.setAttribute("tabindex", "0");
      explorer.setAttribute("role", "region");
      explorer.setAttribute("aria-label", "Draggable project gallery. Use arrow keys to pan and Home to reset.");
      galleryView.setAttribute("aria-pressed", "false");
      galleryView.textContent = "View as grid";
      galleryCanvas?.setAttribute("aria-pressed", "true");
      if (galleryReset) galleryReset.hidden = false;
      if (galleryHint) galleryHint.textContent = "Drag to explore";
      const navigation = document.querySelector(".project-gallery-navigation");
      if (navigation) navigation.hidden = false;
      layoutCanvas();
    };

    galleryView.addEventListener("click", setGridMode);
    galleryCanvas?.addEventListener("click", setCanvasMode);
    galleryReset?.addEventListener("click", () => setPan(0, 0));
    galleryPrev?.addEventListener("click", () => {
      if (canvasActive) setPan(canvasPan.x + explorer.clientWidth * .72, canvasPan.y);
    });
    galleryNext?.addEventListener("click", () => {
      if (canvasActive) setPan(canvasPan.x - explorer.clientWidth * .72, canvasPan.y);
    });

    explorer.addEventListener("pointerdown", (event) => {
      if (!canvasActive || event.button !== 0 || event.target.closest("a, button, input, [data-tech-filter]")) return;
      canvasDragStart = { x:event.clientX, y:event.clientY };
      canvasPanStart = { ...canvasPan };
      explorer.classList.add("is-canvas-dragging");
      explorer.setPointerCapture(event.pointerId);
    });

    explorer.addEventListener("pointermove", (event) => {
      if (!canvasActive || !canvasDragStart) return;
      setPan(
        canvasPanStart.x + event.clientX - canvasDragStart.x,
        canvasPanStart.y + event.clientY - canvasDragStart.y
      );
    });

    const endCanvasDrag = () => {
      canvasDragStart = null;
      explorer.classList.remove("is-canvas-dragging");
    };
    explorer.addEventListener("pointerup", endCanvasDrag);
    explorer.addEventListener("pointercancel", endCanvasDrag);
    explorer.addEventListener("lostpointercapture", endCanvasDrag);

    explorer.addEventListener("keydown", (event) => {
      if (!canvasActive || event.target !== explorer) return;
      const step = 90;
      if (event.key === "ArrowLeft") setPan(canvasPan.x + step, canvasPan.y);
      else if (event.key === "ArrowRight") setPan(canvasPan.x - step, canvasPan.y);
      else if (event.key === "ArrowUp") setPan(canvasPan.x, canvasPan.y + step);
      else if (event.key === "ArrowDown") setPan(canvasPan.x, canvasPan.y - step);
      else if (event.key === "Home") setPan(0, 0);
      else return;
      event.preventDefault();
    });

    window.addEventListener("resize", () => {
      if (canvasActive) layoutCanvas();
    });

    const filterObserver = new MutationObserver(() => {
      if (canvasActive) layoutCanvas();
    });
    filterObserver.observe(explorer, { subtree:true, attributes:true, attributeFilter:["hidden"] });

    setGridMode();
  }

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

  let searchDebounce = 0;
  search.addEventListener("input", () => {
    window.clearTimeout(searchDebounce);
    searchDebounce = window.setTimeout(applyFilters, 140);
  });
  reset?.addEventListener("click", () => {
    search.value = "";
    activeFilter = "all";
    activeTechnology = "";
    applyFilters();
    search.focus();
  });

  applyFilters();
})();