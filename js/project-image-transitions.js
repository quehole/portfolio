(() => {
  "use strict";

  const selector = [
    ".case-main[data-project-file] .case-hero .case-brand-logo",
    ".case-main[data-project-file] .qf-case-gallery img"
  ].join(", ");

  const canTransition = () =>
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const boot = () => {
    const main = document.querySelector(".case-main[data-project-file]");
    const dialog = document.querySelector("dialog.qf-image-viewer");
    const dialogImage = dialog?.querySelector("img");
    const closeButton = dialog?.querySelector(".qf-image-viewer-close");
    if (!main || !dialog || !dialogImage || !closeButton) return;

    let activeTrigger = null;
    let transitionVersion = 0;

    const cleanupTransitionName = () => {
      main.querySelectorAll('[style*="view-transition-name"]').forEach(element => {
        if (element.style.viewTransitionName === "qf-project-viewer") {
          element.style.removeProperty("view-transition-name");
        }
      });
      dialogImage.style.removeProperty("view-transition-name");
    };

    const runTransition = (trigger, update) => {
      if (!canTransition() || !trigger?.isConnected) {
        update();
        return null;
      }

      trigger.style.viewTransitionName = "qf-project-viewer";
      dialogImage.style.viewTransitionName = "qf-project-viewer";

      let transition;
      try {
        transition = document.startViewTransition(update);
      } catch {
        cleanupTransitionName();
        update();
        return null;
      }

      const version = ++transitionVersion;
      transition.finished.catch(() => {}).finally(() => {
        if (version === transitionVersion) cleanupTransitionName();
      });
      return transition;
    };

    const openArtwork = async artwork => {
      if (dialog.open || !artwork || artwork.hidden) return;
      const source = artwork.currentSrc || artwork.src;
      if (!source) return;

      activeTrigger = artwork;
      dialogImage.src = source;
      dialogImage.alt = artwork.alt || "Project artwork";
      const caption = dialog.querySelector("figcaption");
      if (caption) caption.textContent = artwork.alt || "Project artwork";

      try {
        if (typeof dialogImage.decode === "function") await dialogImage.decode();
      } catch {}

      const transition = runTransition(artwork, () => dialog.showModal());
      if (transition?.updateCallbackDone) {
        try { await transition.updateCallbackDone; } catch {}
      }
      closeButton.focus({ preventScroll: true });
    };

    const closeArtwork = () => {
      if (!dialog.open) return;
      runTransition(activeTrigger, () => dialog.close());
    };

    document.addEventListener("click", event => {
      const artwork = event.target instanceof Element ? event.target.closest(selector) : null;
      if (!artwork || dialog.open || !canTransition()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void openArtwork(artwork);
    }, true);

    document.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const artwork = event.target instanceof Element ? event.target.closest(selector) : null;
      if (!artwork || dialog.open || !canTransition()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void openArtwork(artwork);
    }, true);

    dialog.addEventListener("click", event => {
      if (event.target.closest?.(".qf-image-viewer-close") || event.target === dialog) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeArtwork();
      }
    }, true);

    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      closeArtwork();
    }, true);

    dialog.addEventListener("close", () => {
      if (activeTrigger?.isConnected) activeTrigger.focus({ preventScroll: true });
      activeTrigger = null;
    });
  };

  if (document.readyState === "loading" || document.readyState === "interactive") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
