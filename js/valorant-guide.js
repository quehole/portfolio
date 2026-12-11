(function initValorantGuide() {
    const modal = document.getElementById("valorant-guide-modal");
    const trigger = document.getElementById("valorant-guide-open");
    const dialog = modal?.querySelector(".valorant-guide-dialog");
    if (!modal || !trigger || !dialog) return;

    let previousFocus = null;
    const closeButton = modal.querySelector(".valorant-guide-close");
    const syncHeader = () => {
        const faded = dialog.scrollTop > 18;
        dialog.classList.toggle("header-faded", faded);
        closeButton?.setAttribute("tabindex", faded ? "-1" : "0");
    };
    const isOpen = () => modal.classList.contains("open");

    dialog.addEventListener("scroll", syncHeader, { passive: true });
    const focusable = () => [...dialog.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
    )].filter(element => element.getClientRects().length > 0);

    const open = () => {
        if (isOpen()) return;
        previousFocus = document.activeElement;
        dialog.scrollTop = 0;
        dialog.classList.remove("header-faded");
        closeButton?.setAttribute("tabindex", "0");
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        trigger.setAttribute("aria-expanded", "true");
        document.body.classList.add("modal-open");
        closeButton?.focus();
    };

    const close = () => {
        if (!isOpen()) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        trigger.setAttribute("aria-expanded", "false");
        document.body.classList.remove("modal-open");
        if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
        previousFocus = null;
    };

    trigger.addEventListener("click", open);
    modal.querySelectorAll("[data-valorant-guide-close]").forEach(button => button.addEventListener("click", close));

    document.addEventListener("keydown", event => {
        if (!isOpen()) return;
        if (event.key === "Escape") {
            event.preventDefault();
            close();
            return;
        }
        if (event.key !== "Tab") return;
        const items = focusable();
        if (!items.length) {
            event.preventDefault();
            dialog.focus();
            return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
            event.preventDefault();
            first.focus();
        }
    });
})();