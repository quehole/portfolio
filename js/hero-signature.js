(() => {
  "use strict";

  const hero = document.querySelector("body[data-page='home'] .hero-editorial");
  if (!hero) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const bounds = hero.getBoundingClientRect();
    const travel = Math.max(bounds.height * 0.72, 1);
    const progress = Math.min(1, Math.max(0, -bounds.top / travel));

    hero.style.setProperty("--hero-name-scroll-y", `${(-progress * 19).toFixed(2)}px`);
    hero.style.setProperty("--hero-art-scroll-y", `${(progress * 10).toFixed(2)}px`);
  };

  const scheduleUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  update();
})();
