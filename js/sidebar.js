(() => {
  "use strict";
  const sidebar = document.getElementById("site-sidebar"), toggle = document.getElementById("sidebar-toggle");
  const backdrop = document.getElementById("sidebar-backdrop");
  if (!sidebar || !toggle || !backdrop || toggle.dataset.bound === "true") return;
  toggle.dataset.bound = "true";
  toggle.setAttribute("aria-label", "Open Control Panel");
  toggle.setAttribute("title", "Open Control Panel");
  const clock = sidebar.querySelector("#clock");
  const dateLabel = sidebar.querySelector("#sidebar-date");
  if (clock || dateLabel) {
    const updateLocalTime = () => {
      const now = new Date();
      if (clock) clock.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
      }).format(now);
      if (dateLabel) dateLabel.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka", weekday: "long", day: "2-digit", month: "long", year: "numeric"
      }).format(now).toUpperCase().replace(",", " /");
    };
    updateLocalTime();
    window.setInterval(updateLocalTime, 1000);
  }
  const toolsDisclosure = sidebar.querySelector(".sidebar-tools-disclosure");
  const mobileLayout = window.matchMedia("(max-width: 850px)");
  const syncSidebarLayout = () => {
    if (!toolsDisclosure) return;
    if (mobileLayout.matches) toolsDisclosure.removeAttribute("open");
    else toolsDisclosure.setAttribute("open", "");
  };
  syncSidebarLayout();
  mobileLayout.addEventListener?.("change", syncSidebarLayout);
  const closeButton = sidebar.querySelector("#sidebar-close");
  if (closeButton) {
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close Control Panel");
    closeButton.setAttribute("title", "Close");
    closeButton.innerHTML = '<span class="sidebar-close-icon" aria-hidden="true"><i></i><i></i></span>';
  }
  const currentPage = document.body.dataset.page;
  sidebar.querySelectorAll(".sidebar-mobile-nav [data-page]").forEach(link => {
    if (link.dataset.page === currentPage) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const selector = 'a[href],button:not([disabled]),summary,input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const open = () => { backdrop.hidden=false; sidebar.inert=false; sidebar.classList.add("is-open"); backdrop.classList.add("is-open"); sidebar.setAttribute("aria-hidden","false"); toggle.setAttribute("aria-expanded","true"); toggle.setAttribute("aria-label","Close Control Panel"); toggle.setAttribute("title","Close Control Panel"); document.body.classList.add("sidebar-open"); const first=sidebar.querySelector(selector); if(first) first.focus(); };
  const shut = (restore=true) => { sidebar.classList.remove("is-open"); backdrop.classList.remove("is-open"); sidebar.setAttribute("aria-hidden","true"); sidebar.inert=true; toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Open Control Panel"); toggle.setAttribute("title","Open Control Panel"); backdrop.hidden=true; document.body.classList.remove("sidebar-open"); if(restore) toggle.focus(); };
  toggle.addEventListener("click",()=>toggle.getAttribute("aria-expanded")==="true"?shut(false):open());
  sidebar.addEventListener("click", event => {
    const close = event.target.closest("#sidebar-close");
    if (!close) return;
    event.preventDefault();
    event.stopPropagation();
    shut();
  });
  backdrop.addEventListener("click",()=>shut());
  sidebar.querySelectorAll("a[href]").forEach(a=>a.addEventListener("click",()=>shut(false)));
  document.addEventListener("keydown",e=>{ if(!sidebar.classList.contains("is-open"))return; if(e.key==="Escape"){e.preventDefault();shut();return;} if(e.key!=="Tab")return; const items=[...sidebar.querySelectorAll(selector)].filter(el=>el.getClientRects().length); if(!items.length)return; if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();} else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();} });
  const handlePageScrollShortcut = event => {
    const key = event.key.toLowerCase();
    if (key !== "j" && key !== "k") return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;

    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]')) return;
    if (sidebar.classList.contains("is-open") || document.body.classList.contains("sidebar-open")) return;

    const modalOpen = [...document.querySelectorAll('[aria-modal="true"], dialog[open]')].some(element =>
      element !== sidebar &&
      element.getAttribute("aria-hidden") !== "true" &&
      getComputedStyle(element).display !== "none" &&
      getComputedStyle(element).visibility !== "hidden"
    );
    if (modalOpen) return;

    event.preventDefault();
    const distance = Math.max(240, Math.round(window.innerHeight * 0.8));
    const previousBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, window.scrollY + (key === "j" ? distance : -distance)));
    document.documentElement.style.scrollBehavior = previousBehavior;
  };
  window.addEventListener("keydown", handlePageScrollShortcut, true);

})();