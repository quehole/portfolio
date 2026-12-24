(() => {
  "use strict";

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const initHomeMotion = () => {
    const body = document.body;
    if (!body || body.dataset.page !== "home") return () => {};

    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (motionPreference?.matches) return () => {};

    const hero = document.querySelector(".hero-editorial");
    const heroTitle = hero?.querySelector(".hero-statement");
    const projectMedia = document.querySelector(".home-selected-work .home-project-card-lead .home-project-media");
    const projectImage = projectMedia?.querySelector("img");
    const panelSections = [...document.querySelectorAll(".home-focus-section, .beyond-section")];
    const activitySection = document.querySelector(".home-activity-section");

    if (!hero && !projectMedia && !panelSections.length && !activitySection) return () => {};

    body.classList.add("qf-home-motion-ready");
    panelSections.forEach(section => section.classList.add("qf-scroll-panel"));
    activitySection?.classList.add("qf-scroll-blend");

    let takeover = null;
    if (projectMedia && projectImage) {
      takeover = document.createElement("div");
      takeover.className = "qf-scroll-takeover";
      takeover.setAttribute("aria-hidden", "true");
      takeover.setAttribute("role", "presentation");

      const image = document.createElement("img");
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      image.src = projectImage.currentSrc || projectImage.src;
      takeover.append(image);
      document.body.append(takeover);
    }

    let frame = 0;
    let destroyed = false;

    const resetTakeover = () => {
      takeover?.classList.remove("is-visible");
      projectMedia?.classList.remove("qf-takeover-source-active");
      if (takeover) {
        takeover.style.opacity = "0";
        takeover.style.width = "1px";
        takeover.style.height = "1px";
      }
    };

    const update = () => {
      frame = 0;
      if (destroyed || document.hidden) return;

      const viewportHeight = Math.max(1, window.innerHeight);
      const viewportWidth = Math.max(1, window.innerWidth);
      const mobile = viewportWidth <= 760;

      if (hero && heroTitle) {
        const rect = hero.getBoundingClientRect();
        const progress = clamp((-rect.top) / (viewportHeight * .66), 0, 1);
        const scale = 1 + progress * (mobile ? .055 : .14);
        heroTitle.style.setProperty("--qf-hero-scale", scale.toFixed(3));
        heroTitle.style.setProperty("--qf-hero-translate", (-18 * progress).toFixed(1) + "px");
      }

      panelSections.forEach((section, index) => {
        const rect = section.getBoundingClientRect();
        const start = viewportHeight * .84;
        const finish = viewportHeight * .22;
        const progress = clamp((start - rect.top) / (start - finish), 0, 1);
        section.style.setProperty("--qf-panel-scale", (0.972 + progress * .028).toFixed(3));
        section.style.setProperty("--qf-panel-opacity", (.19 + progress * .23).toFixed(3));
        section.style.setProperty("--qf-panel-radius", Math.round((index === 0 ? 30 : 24) - progress * 9) + "px");
        section.style.setProperty("--qf-panel-shadow", (progress * .075).toFixed(3));
      });

      if (activitySection) {
        const rect = activitySection.getBoundingClientRect();
        const progress = clamp((viewportHeight * .9 - rect.top) / (viewportHeight * .7), 0, 1);
        activitySection.style.setProperty("--qf-blend-opacity", (.22 + progress * .2).toFixed(3));
      }

      if (!takeover || !projectMedia || !projectImage || mobile) {
        resetTakeover();
        return;
      }

      const rect = projectMedia.getBoundingClientRect();
      const expansionDistance = viewportHeight * .76;
      const releaseDistance = viewportHeight * .2;
      const progress = clamp((expansionDistance - rect.top) / expansionDistance, 0, 1);
      const release = clamp((-rect.top) / releaseDistance, 0, 1);
      const active = rect.top < expansionDistance && rect.top > -releaseDistance && rect.bottom > 0;

      if (!active) {
        resetTakeover();
        return;
      }

      const left = rect.left * (1 - progress);
      const top = rect.top * (1 - progress);
      const width = rect.width + (viewportWidth - rect.width) * progress;
      const height = rect.height + (viewportHeight - rect.height) * progress;
      const radius = Math.max(0, 16 * (1 - progress));

      takeover.style.left = left.toFixed(2) + "px";
      takeover.style.top = top.toFixed(2) + "px";
      takeover.style.width = width.toFixed(2) + "px";
      takeover.style.height = height.toFixed(2) + "px";
      takeover.style.borderRadius = radius.toFixed(2) + "px";
      takeover.style.opacity = (1 - release).toFixed(3);
      takeover.classList.add("is-visible");
      projectMedia.classList.add("qf-takeover-source-active");
    };

    const requestUpdate = () => {
      if (frame || destroyed) return;
      frame = window.requestAnimationFrame(update);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
      } else {
        requestUpdate();
      }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    window.addEventListener("pageshow", requestUpdate);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(requestUpdate) : null;
    if (resizeObserver) {
      resizeObserver.observe(document.querySelector("main") || body);
      if (projectMedia) resizeObserver.observe(projectMedia);
    }

    requestUpdate();

    return () => {
      destroyed = true;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      window.removeEventListener("pageshow", requestUpdate);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver?.disconnect();
      takeover?.remove();
      projectMedia?.classList.remove("qf-takeover-source-active");
      panelSections.forEach(section => {
        section.classList.remove("qf-scroll-panel");
        ["--qf-panel-scale", "--qf-panel-opacity", "--qf-panel-radius", "--qf-panel-shadow"].forEach(property => section.style.removeProperty(property));
      });
      activitySection?.classList.remove("qf-scroll-blend");
      activitySection?.style.removeProperty("--qf-blend-opacity");
      heroTitle?.style.removeProperty("--qf-hero-scale");
      heroTitle?.style.removeProperty("--qf-hero-translate");
      body.classList.remove("qf-home-motion-ready");
    };
  };

  const boot = () => {
    let cleanup = () => {};
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const start = () => {
      cleanup();
      cleanup = initHomeMotion();
    };

    start();
    preference?.addEventListener?.("change", start);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
