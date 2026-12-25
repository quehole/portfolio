(() => {
  "use strict";

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const initHomeMotion = () => {
    const body = document.body;
    if (!body || body.dataset.page !== "home") return () => {};

    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (motionPreference?.matches) return () => {};

    const projectMedia = document.querySelector(
      ".home-selected-work [data-project-id="finda"] .home-project-media"
    );
    const projectImage = projectMedia?.querySelector("img");
    const panelSections = [
      ...document.querySelectorAll(".home-focus-section, .beyond-section")
    ];
    const activitySection = document.querySelector(".home-activity-section");

    if (!projectMedia && !panelSections.length && !activitySection) return () => {};

    body.classList.add("qf-home-motion-ready");
    panelSections.forEach(section => section.classList.add("qf-scroll-panel"));
    activitySection?.classList.add("qf-scroll-blend");

    let takeover = null;
    let takeoverImage = null;
    let frame = 0;
    let destroyed = false;
    let panelObserver = null;
    let resizeObserver = null;
    let syncTakeoverImage = null;

    const resetTakeover = () => {
      takeover?.classList.remove("is-visible");
      projectMedia?.classList.remove("qf-takeover-source-active");
      if (takeover) {
        takeover.style.opacity = "0";
        takeover.style.clipPath = "inset(100% 100% 0 0 round 16px)";
      }
    };

    const update = () => {
      frame = 0;
      if (destroyed || document.hidden) return;

      if (!takeover || !projectMedia || !projectImage?.naturalWidth ||
          !takeoverImage?.complete || !takeoverImage.naturalWidth) {
        resetTakeover();
        return;
      }

      const viewportWidth = Math.max(1, window.innerWidth);
      const viewportHeight = Math.max(1, window.innerHeight);
      if (viewportWidth <= 760) {
        resetTakeover();
        return;
      }

      const rect = projectMedia.getBoundingClientRect();
      const expansionStart = viewportHeight * 0.76;
      const releaseDistance = viewportHeight * 0.2;
      const active = rect.top < expansionStart &&
        rect.top > -releaseDistance &&
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.left < viewportWidth;

      if (!active) {
        resetTakeover();
        return;
      }

      const progress = clamp((expansionStart - rect.top) / expansionStart, 0, 1);
      const release = clamp((-rect.top) / releaseDistance, 0, 1);
      const remaining = 1 - progress;

      const top = clamp(rect.top * remaining, 0, viewportHeight);
      const right = clamp((viewportWidth - rect.right) * remaining, 0, viewportWidth);
      const bottom = clamp((viewportHeight - rect.bottom) * remaining, 0, viewportHeight);
      const left = clamp(rect.left * remaining, 0, viewportWidth);
      const radius = Math.max(0, 16 * remaining);

      takeover.style.clipPath =
        "inset(" +
        top.toFixed(2) + "px " +
        right.toFixed(2) + "px " +
        bottom.toFixed(2) + "px " +
        left.toFixed(2) + "px round " +
        radius.toFixed(2) + "px)";
      takeover.style.opacity = (1 - release).toFixed(3);
      takeover.classList.add("is-visible");
      projectMedia.classList.add("qf-takeover-source-active");
    };

    const requestUpdate = () => {
      if (frame || destroyed) return;
      frame = window.requestAnimationFrame(update);
    };

    if (projectMedia && projectImage) {
      takeover = document.createElement("div");
      takeover.className = "qf-scroll-takeover";
      takeover.setAttribute("aria-hidden", "true");
      takeover.setAttribute("role", "presentation");
      takeover.inert = true;

      takeoverImage = document.createElement("img");
      takeoverImage.alt = "";
      takeoverImage.decoding = "async";
      takeoverImage.draggable = false;
      takeoverImage.addEventListener("load", requestUpdate);
      takeoverImage.addEventListener("error", requestUpdate);
      takeover.append(takeoverImage);
      document.body.append(takeover);

      syncTakeoverImage = () => {
        if (!projectImage.naturalWidth || !takeoverImage || takeoverImage.src) return;
        const sourceStyle = getComputedStyle(projectImage);
        takeoverImage.style.objectFit = sourceStyle.objectFit || "cover";
        takeoverImage.style.objectPosition = sourceStyle.objectPosition || "center";
        takeoverImage.src = projectImage.currentSrc || projectImage.src;
      };

      if (projectImage.complete && projectImage.naturalWidth) syncTakeoverImage();
      else projectImage.addEventListener("load", syncTakeoverImage, { once: true });
      projectImage.addEventListener("error", requestUpdate, { once: true });
    }

    if ("IntersectionObserver" in window) {
      panelObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
        });
      }, { rootMargin: "-12% 0px -22% 0px", threshold: 0 });

      panelSections.forEach(section => panelObserver.observe(section));
      if (activitySection) panelObserver.observe(activitySection);
    } else {
      panelSections.forEach(section => section.classList.add("is-in-view"));
      activitySection?.classList.add("is-in-view");
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        resetTakeover();
      } else {
        requestUpdate();
      }
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    window.addEventListener("pageshow", requestUpdate);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(requestUpdate);
      const main = document.querySelector("main");
      if (main) resizeObserver.observe(main);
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
      projectImage?.removeEventListener("load", syncTakeoverImage);
      projectImage?.removeEventListener("error", requestUpdate);
      takeoverImage?.removeEventListener("load", requestUpdate);
      takeoverImage?.removeEventListener("error", requestUpdate);
      panelObserver?.disconnect();
      resizeObserver?.disconnect();
      takeover?.remove();
      projectMedia?.classList.remove("qf-takeover-source-active");
      panelSections.forEach(section => section.classList.remove("qf-scroll-panel", "is-in-view"));
      activitySection?.classList.remove("qf-scroll-blend", "is-in-view");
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
