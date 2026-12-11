(() => {
    const button = document.getElementById("focus-toggle");
    if (!button) return;

    const storageKey = "quehole-focus-mode";
    const setFocusMode = (enabled) => {
        document.body.classList.toggle("focus-mode", enabled);
        button.setAttribute("aria-pressed", String(enabled));
        button.setAttribute("aria-label", enabled ? "Disable focus mode" : "Enable focus mode");
        button.title = enabled ? "Focus mode is on — turn off" : "Focus mode";
    };

    try {
        setFocusMode(sessionStorage.getItem(storageKey) === "on");
    } catch {
        setFocusMode(false);
    }

    button.addEventListener("click", () => {
        const enabled = !document.body.classList.contains("focus-mode");
        setFocusMode(enabled);
        try {
            if (enabled) sessionStorage.setItem(storageKey, "on");
            else sessionStorage.removeItem(storageKey);
        } catch {
            // Focus Mode still works for the current page if storage is unavailable.
        }
    });
})();
