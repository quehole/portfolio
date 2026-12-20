/* Content is available immediately. Keep the active class for non-reveal interactions. */
(() => {
    "use strict";
    document.querySelectorAll(".reveal").forEach((element) => {
        element.classList.add("active");
        element.style.removeProperty("--reveal-delay");
        element.style.removeProperty("--reveal-offset");
    });
})();
