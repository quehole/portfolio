(() => {
  "use strict";
  const showcase = document.getElementById("home-work-showcase");
  if (!showcase) return;
  const rows = [...showcase.querySelectorAll("[data-showcase-project]")];
  const preview = showcase.querySelector(".home-work-preview");
  const image = document.getElementById("home-work-preview-image");
  const title = document.getElementById("home-work-preview-title");
  const type = document.getElementById("home-work-preview-type");
  const number = document.getElementById("home-work-preview-number");
  if (!rows.length || !preview || !image || !title || !type || !number) return;

  const select = (row) => {
    const index = rows.indexOf(row);
    if (index < 0) return;
    rows.forEach((item) => {
      const active = item === row;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-current", active ? "true" : "false");
    });
    const nextSrc = row.dataset.preview;
    if (image.getAttribute("src") !== nextSrc) {
      preview.classList.add("is-changing");
      const nextImage = new Image();
      nextImage.onload = () => {
        image.src = nextSrc;
        image.alt = row.dataset.previewAlt || "";
        preview.classList.remove("is-changing");
      };
      nextImage.onerror = () => preview.classList.remove("is-changing");
      nextImage.src = nextSrc;
    } else {
      image.alt = row.dataset.previewAlt || "";
    }
    title.textContent = row.querySelector("strong")?.textContent.trim() || "Project";
    type.textContent = row.querySelector(".home-work-category")?.textContent.trim() || "";
    number.textContent = String(index + 1).padStart(2, "0") + " / " + String(rows.length).padStart(2, "0");
  };

  rows.forEach((row) => {
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") select(row);
    });
    row.addEventListener("focus", () => select(row));
  });
  select(rows[0]);
})();