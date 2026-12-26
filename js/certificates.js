(() => {
  "use strict";
  const list = document.getElementById("certificates-list");
  const status = document.getElementById("certificates-status");
  const count = document.getElementById("certificate-count");
  const viewer = document.getElementById("certificate-viewer");
  const viewerTitle = document.getElementById("certificate-viewer-title");
  const viewerContent = document.getElementById("certificate-viewer-content");
  const viewerClose = document.getElementById("certificate-viewer-close");
  const viewerDownload = document.getElementById("certificate-viewer-download");
  if (!list || !status || !count || !viewer || !viewerTitle || !viewerContent || !viewerClose || !viewerDownload) return;

  const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);
  let records = [];
  let returnFocus = null;

  function isValidRecord(record) {
    if (!record || typeof record !== "object") return false;
    const safeId = typeof record.id === "string" && /^[a-z0-9][a-z0-9-]*$/.test(record.id);
    const safeFile = typeof record.file === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(record.file) && !record.file.includes("..");
    const date = typeof record.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(record.eventDate) &&
      Number.isFinite(Date.parse(record.eventDate + "T00:00:00Z"));
    return safeId && safeFile && date && allowedTypes.has(record.mediaType) &&
      ["title", "award", "program", "issuer", "alt"].every(key =>
        typeof record[key] === "string" && record[key].trim().length > 0
      );
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("en", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
    }).format(new Date(value + "T00:00:00Z"));
  }

  function addDetail(listElement, label, value) {
    if (!value) return;
    const row = document.createElement("div");
    row.className = "certificate-detail";
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    row.append(term, description);
    listElement.append(row);
  }

  function createEntry(record) {
    const article = document.createElement("article");
    article.className = "certificate-entry certificate-entry-reveal";
    article.dataset.certificateId = record.id;

    const visual = document.createElement("div");
    visual.className = "certificate-visual";
    const preview = document.createElement("button");
    preview.className = "certificate-preview";
    preview.type = "button";
    preview.dataset.certificateOpen = record.id;
    preview.setAttribute("aria-label", "Open full-size " + record.title + " for " + record.program);

    if (record.mediaType === "application/pdf") {
      const pdfPreview = document.createElement("span");
      pdfPreview.className = "certificate-pdf-preview";
      const mark = document.createElement("span");
      mark.className = "certificate-pdf-mark";
      mark.textContent = "PDF";
      const label = document.createElement("span");
      label.textContent = "OPEN ORIGINAL DOCUMENT";
      pdfPreview.append(mark, label);
      preview.append(pdfPreview);
    } else {
      const image = document.createElement("img");
      image.src = record.src;
      image.alt = record.alt;
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        preview.classList.add("is-unavailable");
        preview.disabled = true;
        const fallback = document.createElement("span");
        fallback.className = "certificate-preview-fallback";
        fallback.textContent = "Certificate preview unavailable";
        preview.replaceChildren(fallback);
      }, { once: true });
      preview.append(image);
    }
    visual.append(preview);

    const information = document.createElement("div");
    information.className = "certificate-information";
    const award = document.createElement("p");
    award.className = "certificate-award";
    award.textContent = record.award;
    const title = document.createElement("h2");
    title.textContent = record.title;
    const program = document.createElement("p");
    program.className = "certificate-program";
    program.textContent = record.program;
    const recipient = document.createElement("p");
    recipient.className = "certificate-recipient";
    recipient.textContent = "Awarded to Abdullah Al Masud";
    const details = document.createElement("dl");
    details.className = "certificate-details";
    addDetail(details, "Organization", record.issuer);
    addDetail(details, "Event date", formatDate(record.eventDate));
    addDetail(details, "Location", record.location);
    addDetail(details, "Reference", record.reference);

    const actions = document.createElement("div");
    actions.className = "certificate-actions";
    const view = document.createElement("button");
    view.type = "button";
    view.dataset.certificateOpen = record.id;
    view.textContent = "View full-size";
    const download = document.createElement("a");
    download.href = record.src;
    download.download = record.file;
    download.textContent = "Download original";
    actions.append(view, download);
    information.append(award, title, program, recipient, details, actions);
    article.append(visual, information);
    return article;
  }

  function openViewer(record, trigger) {
    if (!record) return;
    returnFocus = trigger;
    viewerTitle.textContent = record.title;
    viewerContent.replaceChildren();
    if (record.mediaType === "application/pdf") {
      const documentFrame = document.createElement("iframe");
      documentFrame.src = record.src;
      documentFrame.title = record.title;
      documentFrame.loading = "lazy";
      documentFrame.referrerPolicy = "no-referrer";
      viewerContent.append(documentFrame);
    } else {
      const image = document.createElement("img");
      image.src = record.src;
      image.alt = record.alt;
      image.decoding = "async";
      viewerContent.append(image);
    }
    viewerDownload.href = record.src;
    viewerDownload.download = record.file;
    viewerDownload.setAttribute("aria-label", "Download original certificate file " + record.file);
    viewer.showModal();
    viewerClose.focus();
  }

  list.addEventListener("click", event => {
    const trigger = event.target.closest("[data-certificate-open]");
    if (!trigger || trigger.disabled) return;
    openViewer(records.find(item => item.id === trigger.dataset.certificateOpen), trigger);
  });
  viewerClose.addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    viewerContent.replaceChildren();
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
    returnFocus = null;
  });

  function revealEntries() {
    const entries = [...list.querySelectorAll(".certificate-entry-reveal")];
    const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!entries.length) return;

    const showAll = () => entries.forEach(entry => entry.classList.add("is-visible"));
    if (motionPreference?.matches || !("IntersectionObserver" in window)) {
      showAll();
      return;
    }

    const observer = new IntersectionObserver((observed, activeObserver) => {
      observed.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    entries.forEach(entry => observer.observe(entry));
    motionPreference?.addEventListener?.("change", event => {
      if (!event.matches) return;
      showAll();
      observer.disconnect();
    }, { once: true });
  }

  async function loadCertificates() {
    try {
      const response = await fetch("../assets/certificates/manifest.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("Certificate manifest request failed: " + response.status);
      const manifest = await response.json();
      if (!manifest || !Array.isArray(manifest.certificates)) throw new Error("Certificate manifest has no records array.");
      records = manifest.certificates.filter(isValidRecord).map(record => ({
        id: record.id,
        title: record.title.trim(),
        award: record.award.trim(),
        program: record.program.trim(),
        issuer: record.issuer.trim(),
        eventDate: record.eventDate,
        location: typeof record.location === "string" ? record.location.trim() : "",
        reference: typeof record.reference === "string" ? record.reference.trim() : "",
        file: record.file,
        mediaType: record.mediaType,
        alt: record.alt.trim(),
        src: "../assets/certificates/" + encodeURIComponent(record.file)
      })).sort((a, b) => Date.parse(b.eventDate) - Date.parse(a.eventDate));
      count.textContent = records.length + (records.length === 1 ? " certificate" : " certificates");
      if (!records.length) {
        status.textContent = "No certificates are available yet.";
        return;
      }
      status.hidden = true;
      const fragment = document.createDocumentFragment();
      records.forEach(record => fragment.append(createEntry(record)));
      list.append(fragment);
      revealEntries();
    } catch (error) {
      count.textContent = "Unavailable";
      status.textContent = "Certificate records could not be loaded.";
      console.error("Unable to load certificate records.", error);
    }
  }
  loadCertificates();
})();
