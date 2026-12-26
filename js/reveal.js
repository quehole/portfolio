/* Scroll reveals: progressive enhancement, one-time observation, reduced-motion safe. */
(() => {
    "use strict";

    const footerElements = [...document.querySelectorAll(
        ".site-footer .footer-brand, .site-footer .footer-link-group, .site-footer .footer-contact, .site-footer .footer-bottom"
    )];
    footerElements.forEach((element) => element.classList.add("reveal"));
    const elements = [...document.querySelectorAll(".reveal")];
    if (!elements.length) return;

    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let observer = null;

    const reveal = (element) => {
        element.classList.add("active");
        element.style.removeProperty("--reveal-delay");
        element.style.removeProperty("--reveal-offset");

        if (!element.classList.contains("reveal-pending")) return;
        const clearPending = () => element.classList.remove("reveal-pending");
        const fallback = window.setTimeout(clearPending, 800);
        element.addEventListener("transitionend", () => {
            window.clearTimeout(fallback);
            clearPending();
        }, { once: true });
    };

    const revealAll = () => {
        observer?.disconnect();
        observer = null;
        elements.forEach((element) => {
            element.classList.remove("reveal-pending");
            element.classList.add("active");
            element.style.removeProperty("--reveal-delay");
            element.style.removeProperty("--reveal-offset");
        });
    };

    const observePending = () => {
        if (motionPreference?.matches || !("IntersectionObserver" in window)) {
            revealAll();
            return;
        }

        if (!observer) {
            observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    reveal(entry.target);
                    observer.unobserve(entry.target);
                });
            }, {
                root: null,
                rootMargin: "0px 0px -8% 0px",
                threshold: 0.08
            });
        }

        elements.forEach((element) => {
            if (element.classList.contains("active")) return;
            element.classList.add("reveal-pending");
            observer.observe(element);
        });
    };

    try {
        observePending();
        motionPreference?.addEventListener?.("change", (event) => {
            if (event.matches) revealAll();
            else observePending();
        });
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden && !observer && !motionPreference?.matches) observePending();
        });
    } catch {
        revealAll();
    }
})();
