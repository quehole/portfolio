/* Small, pause-aware identity rotator for the homepage hero. */
(() => {
    "use strict";

    const slot = document.getElementById("hero-role-rotator");
    if (!slot) return;

    const roles = [
        "Full-stack developer",
        "Cybersecurity analyst",
        "Self-taught programmer",
        "Esports manager",
        "Gaming creator"
    ];
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (reducedMotion?.matches) return;

    let index = 0;
    let timer = 0;
    let transitionTimer = 0;
    let paused = document.hidden;

    const stop = () => {
        window.clearTimeout(timer);
        window.clearTimeout(transitionTimer);
        timer = 0;
        transitionTimer = 0;
    };

    const schedule = () => {
        stop();
        if (paused || reducedMotion?.matches) return;
        timer = window.setTimeout(advance, 2800);
    };

    const advance = () => {
        if (paused || reducedMotion?.matches) return;
        slot.classList.add("is-changing");
        transitionTimer = window.setTimeout(() => {
            index = (index + 1) % roles.length;
            slot.textContent = roles[index];
            slot.classList.remove("is-changing");
            schedule();
        }, 220);
    };

    document.addEventListener("visibilitychange", () => {
        paused = document.hidden;
        if (paused) stop();
        else schedule();
    });

    reducedMotion?.addEventListener?.("change", (event) => {
        if (event.matches) {
            stop();
            slot.classList.remove("is-changing");
        } else {
            schedule();
        }
    });

    schedule();
})();
