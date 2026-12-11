

/* ------------------------------
   GitHub repository filtering
------------------------------ */
(function initRepoSearch() {
    const input = document.getElementById("repo-search");
    const list = document.getElementById("github-repo-list");
    if (!input || !list) return;
    input.addEventListener("input", () => {
        const query = input.value.trim().toLowerCase();
        [...list.querySelectorAll(".repo-item")].forEach(item => {
            item.style.display = !query || item.textContent.toLowerCase().includes(query) ? "" : "none";
        });
    });
})();

/* ------------------------------
   Mobile navigation
------------------------------ */
(function initMobileMenu() {
    const menu = document.getElementById("mobile-menu");
    const openButton = document.getElementById("mobile-menu-trigger");
    const closeButton = document.getElementById("mobile-menu-close");
    if (!menu || !openButton) return;
    let previousFocus = null;
    const close = () => {
        if (!menu.classList.contains("open")) return;
        menu.classList.remove("open");
        menu.setAttribute("aria-hidden","true");
        openButton.setAttribute("aria-expanded","false");
        document.body.classList.remove("modal-open");
        previousFocus?.focus?.();
    };
    const open = () => {
        previousFocus = document.activeElement;
        menu.classList.add("open");
        menu.setAttribute("aria-hidden","false");
        openButton.setAttribute("aria-expanded","true");
        document.body.classList.add("modal-open");
        closeButton?.focus();
    };
    openButton.addEventListener("click", open);
    closeButton?.addEventListener("click", close);
    menu.querySelectorAll("[data-mobile-menu-close], .mobile-menu-links a").forEach(el => el.addEventListener("click", close));
    window.addEventListener("keydown", e => {
        if (!menu.classList.contains("open")) return;
        if (e.key === "Escape") { e.preventDefault(); close(); }
        if (e.key === "Tab") {
            const focusable = [...menu.querySelectorAll('a[href],button:not([disabled])')].filter(el => el.offsetParent !== null);
            if (!focusable.length) return;
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });
})();


/* ------------------------------
   v21 architecture graph
------------------------------ */
