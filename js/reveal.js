/* Scroll reveals: progressive enhancement, one-time observation, reduced-motion safe. */
(() => {
    "use strict";

    const elements = [...document.querySelectorAll(".reveal")];
    if (!elements.length) return;

    const root = document.documentElement;
    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let observer = null;

    const reveal = (element) => {
        element.classList.remove("reveal-pending");
        element.classList.add("active");
        element.style.removeProperty("--reveal-delay");
        element.style.removeProperty("--reveal-offset");
    };

    const revealAll = () => {
        observer?.disconnect();
        observer = null;
        elements.forEach(reveal);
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
            if (document.hidden) return;
            /* Re-evaluate after background-tab restoration without restarting revealed items. */
            if (!observer && !motionPreference?.matches) observePending();
        });
    } catch {
        revealAll();
    }
})();
