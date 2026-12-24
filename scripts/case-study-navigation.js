(() => {
  "use strict";

  const main = document.querySelector(".case-main[data-project-file]");
  if (!main) return;

  const headings = [...main.querySelectorAll(".case-block h2, .case-showcase h2, .qf-case-gallery h2")]
    .filter((heading) => !/^(related projects|related pages)$/i.test(heading.textContent.trim()));

  if (headings.length < 2) return;

  const slugify = (value) => value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "section";

  const usedIds = new Set();
  headings.forEach((heading, index) => {
    if (!heading.id) {
      const base = "case-section-" + slugify(heading.textContent);
      let id = base;
      let suffix = 2;
      while (usedIds.has(id) || document.getElementById(id)) {
        id = base + "-" + suffix++;
      }
      heading.id = id;
    }
    usedIds.add(heading.id);
    heading.tabIndex = -1;
    heading.dataset.caseSectionHeading = String(index);
  });

  const nav = document.createElement("nav");
  nav.className = "case-section-nav";
  nav.setAttribute("aria-label", "Project sections");

  const list = document.createElement("div");
  list.className = "case-section-nav-links";
  headings.forEach((heading) => {
    const link = document.createElement("a");
    link.href = "#" + heading.id;
    link.textContent = heading.textContent.trim();
    link.addEventListener("click", (event) => {
      event.preventDefault();
      heading.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", "#" + heading.id);
      heading.focus({ preventScroll: true });
    });
    list.append(link);
  });

  nav.append(list);
  const hero = main.querySelector(".case-hero");
  if (hero) hero.insertAdjacentElement("afterend", nav);
  else main.insertAdjacentElement("afterbegin", nav);

  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      list.querySelectorAll("a").forEach((link) => {
        if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-22% 0px -68% 0px", threshold: 0 });

  headings.forEach((heading) => observer.observe(heading));
})();