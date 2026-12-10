/* Direction-aware, reversible scroll reveals. */
(() => {
    "use strict";

    const elements = Array.from(document.querySelectorAll(".reveal"));
    if (!elements.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
        elements.forEach((element) => element.classList.add("active"));
        return;
    }

    let lastScrollY = window.scrollY;
    let scrollDirection = "down";
    let scrollFrame = 0;

    const updateDirection = () => {
        scrollFrame = 0;
        const currentY = window.scrollY;
        if (Math.abs(currentY - lastScrollY) > 2) {
            scrollDirection = currentY < lastScrollY ? "up" : "down";
            lastScrollY = currentY;
        }
    };

    window.addEventListener("scroll", () => {
        if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateDirection);
    }, { passive: true });

    elements.forEach((element, index) => {
        element.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
        element.style.setProperty("--reveal-offset", "34px");
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            const element = entry.target;
            const entering = entry.isIntersecting;

            if (entering) {
                element.style.setProperty("--reveal-offset", scrollDirection === "up" ? "-34px" : "34px");
                element.classList.add("active");
            } else {
                element.style.setProperty("--reveal-offset", scrollDirection === "up" ? "34px" : "-34px");
                element.classList.remove("active");
            }
        });
    }, {
        root: null,
        rootMargin: "-8% 0px -8% 0px",
        threshold: 0
    });

    elements.forEach((element) => observer.observe(element));
})();
