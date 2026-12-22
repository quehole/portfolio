(() => {
    const portrait = document.querySelector("[data-visor-reveal]");
    if (!portrait) return;

    const toggle = portrait.querySelector("[data-visor-toggle]");
    if (!toggle) return;

    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hoverActive = false;
    let pinnedOpen = false;
    let focused = false;

    const render = () => {
        const revealed = pinnedOpen || hoverActive || focused;
        portrait.classList.toggle("is-revealed", revealed);
        toggle.setAttribute("aria-pressed", String(pinnedOpen));
        toggle.setAttribute("aria-label", pinnedOpen ? "Close visor" : "Reveal portrait");
    };

    if (canHover.matches) {
        portrait.addEventListener("pointerenter", (event) => {
            if (event.pointerType === "mouse" || event.pointerType === "pen") {
                hoverActive = true;
                render();
            }
        });

        portrait.addEventListener("pointerleave", (event) => {
            if (event.pointerType === "mouse" || event.pointerType === "pen") {
                hoverActive = false;
                render();
            }
        });
    }

    toggle.addEventListener("click", () => {
        pinnedOpen = !pinnedOpen;
        render();
    });

    toggle.addEventListener("focus", () => {
        focused = true;
        render();
    });

    toggle.addEventListener("blur", () => {
        focused = false;
        render();
    });

    if (reducedMotion.matches) {
        portrait.classList.add("motion-reduced");
    }

    render();
})();
