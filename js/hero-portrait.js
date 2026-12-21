(() => {
    const portrait = document.querySelector("[data-helmet-toggle]");
    if (!portrait) return;

    const setHelmetState = (active) => {
        portrait.classList.toggle("is-helmet", active);
        portrait.setAttribute("aria-pressed", String(active));
        portrait.setAttribute("aria-label", active ? "Show original portrait" : "Reveal helmet portrait");
    };

    portrait.addEventListener("click", () => {
        setHelmetState(!portrait.classList.contains("is-helmet"));
    });

    portrait.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse" || event.pointerType === "pen") {
            setHelmetState(false);
        }
    });

    portrait.addEventListener("blur", () => setHelmetState(false));
})();
