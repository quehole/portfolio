/* Reversible scroll reveals. Kept independent from core.js so unrelated UI errors cannot disable it. */
(() => {
    const elements = Array.from(document.querySelectorAll(".reveal"));
    if (!elements.length) return;

    elements.forEach((element, index) => {
        element.style.setProperty("--reveal-delay", `${(index % 4) * 55}ms`);
    });

    const setVisibility = (element, visible) => {
        element.classList.toggle("active", visible);
    };

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                setVisibility(entry.target, entry.isIntersecting);
            });
        }, {
            root: null,
            rootMargin: "-7% 0px -7% 0px",
            threshold: 0
        });

        elements.forEach((element) => observer.observe(element));
    } else {
        const update = () => {
            const topLimit = window.innerHeight * 0.93;
            const bottomLimit = window.innerHeight * 0.07;
            elements.forEach((element) => {
                const rect = element.getBoundingClientRect();
                setVisibility(element, rect.bottom > bottomLimit && rect.top < topLimit);
            });
        };
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        update();
    }
})();
