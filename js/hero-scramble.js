(() => {
  "use strict";
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const lines = [...document.querySelectorAll("[data-scramble-text]")];
  if (!lines.length || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  lines.forEach((line, lineIndex) => {
    const finalText = line.dataset.scrambleText || line.textContent;
    const nodes = [...finalText].map((character, index) => {
      const span = document.createElement("span");
      span.className = "hero-scramble-char";
      span.setAttribute("aria-hidden", "true");
      span.textContent = character === " " ? "\u00a0" : alphabet[Math.floor(Math.random() * alphabet.length)];
      span.dataset.final = character;
      span.dataset.index = String(index);
      return span;
    });
    line.replaceChildren(...nodes);
    const start = performance.now() + lineIndex * 180;
    const duration = 1250;
    const tick = (now) => {
      const progress = Math.max(0, Math.min(1, (now - start) / duration));
      const resolved = Math.floor(progress * nodes.length);
      nodes.forEach((node, index) => {
        if (index < resolved || progress >= 1) {
          node.textContent = node.dataset.final === " " ? "\u00a0" : node.dataset.final;
          node.classList.add("is-resolved");
        } else if (node.dataset.final !== " ") {
          node.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
        }
      });
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Downward parallax keeps the name responsive as the hero moves out of view.
  const hero = document.querySelector(".page-main > .hero");
  const heading = hero?.querySelector(".hero-statement");
  if (hero && heading) {
    const coarsePointer = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    const maxTravel = coarsePointer ? 34 : 52;
    let scrollFrame = 0;
    const updateScrollMotion = () => {
      scrollFrame = 0;
      const travelRange = Math.max(1, hero.offsetHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / travelRange));
      heading.style.setProperty("--hero-name-scroll-y", (progress * maxTravel).toFixed(2) + "px");
    };
    const queueScrollMotion = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
    };
    window.addEventListener("scroll", queueScrollMotion, { passive: true });
    window.addEventListener("resize", queueScrollMotion, { passive: true });
    window.addEventListener("pageshow", queueScrollMotion);
    updateScrollMotion();
  }
})();