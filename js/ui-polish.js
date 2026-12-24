(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const initTilt = () => {
    if (reducedMotion.matches || !finePointer.matches) return;
    const cards = document.querySelectorAll(
      ".project-os-card, .service-card, .stack-card, .interest-card, .setup-card, .building-card, .presence-card, .github-stat, .esports-surface, .roblox-profile-card"
    );

    cards.forEach((card) => {
      if (card.dataset.qfTiltReady) return;
      card.dataset.qfTiltReady = "true";
      card.classList.add("qf-tilt-card");
      let frame = 0;
      let point = null;

      const render = () => {
        frame = 0;
        if (!point) return;
        const rect = card.getBoundingClientRect();
        const x = (point.x - rect.left) / rect.width;
        const y = (point.y - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 4.2;
        const rotateX = (0.5 - y) * 4.2;
        card.style.setProperty("--qf-tilt-x", rotateX.toFixed(2) + "deg");
        card.style.setProperty("--qf-tilt-y", rotateY.toFixed(2) + "deg");
        card.style.setProperty("--qf-glare-x", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--qf-glare-y", (y * 100).toFixed(1) + "%");
      };

      card.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        point = { x: event.clientX, y: event.clientY };
        if (!frame) frame = requestAnimationFrame(render);
      }, { passive: true });

      const reset = () => {
        point = null;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        card.style.setProperty("--qf-tilt-x", "0deg");
        card.style.setProperty("--qf-tilt-y", "0deg");
        card.style.setProperty("--qf-glare-opacity", "0");
      };
      card.addEventListener("pointerenter", () => card.style.setProperty("--qf-glare-opacity", "1"), { passive: true });
      card.addEventListener("pointerleave", reset, { passive: true });
      card.addEventListener("pointercancel", reset, { passive: true });
    });
  };

  const animateDigits = (element) => {
    if (!element || element.dataset.qfDigitsReady === "true") return;
    const raw = element.textContent.trim();
    if (!raw || !/\d/.test(raw) || raw === "--" || raw.includes("Loading")) return;
    element.dataset.qfDigitsReady = "true";
    element.setAttribute("aria-label", raw);
    const fragment = document.createDocumentFragment();
    [...raw].forEach((character, index) => {
      const span = document.createElement("span");
      span.className = /\d/.test(character) ? "qf-digit" : "qf-digit-separator";
      span.textContent = character;
      span.setAttribute("aria-hidden", "true");
      if (/\d/.test(character)) span.style.setProperty("--qf-digit-index", String(Math.min(index, 8)));
      fragment.appendChild(span);
    });
    element.replaceChildren(fragment);
    element.classList.add("qf-digits-ready");
  };

  const initDigits = () => {
    const selectors = [
      "#github-repos", "#github-followers", "#github-following", "#github-account-age",
      "#os-project-count", "#os-active-count", ".minecraft-achievement-number",
      ".roblox-profile-stats strong", ".esports-valorant-stats strong"
    ];
    const scan = (root = document) => root.querySelectorAll(selectors.join(",")).forEach(animateDigits);
    scan();
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        const target = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
        if (target?.matches?.(selectors.join(",")) && !target.querySelector(".qf-digit")) {
          target.dataset.qfDigitsReady = "";
          animateDigits(target);
        } else if (target?.closest) {
          const parent = target.closest(selectors.join(","));
          if (parent) {
            parent.dataset.qfDigitsReady = "";
            animateDigits(parent);
          }
        }
        record.addedNodes?.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) scan(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  };

  const initIconTransitions = () => {
    const controls = document.querySelectorAll(
      ".theme-toggle, .sound-toggle, .sidebar-toggle, .sidebar-close, button[aria-expanded], button[aria-pressed]"
    );
    controls.forEach((control) => {
      control.classList.add("qf-icon-transition");
      const observer = new MutationObserver(() => {
        control.classList.remove("qf-icon-swapping");
        void control.offsetWidth;
        control.classList.add("qf-icon-swapping");
        window.setTimeout(() => control.classList.remove("qf-icon-swapping"), 360);
      });
      observer.observe(control, { attributes: true, attributeFilter: ["aria-expanded", "aria-pressed"] });
    });
  };

  const initTextReveal = () => {
    const items = document.querySelectorAll(
      ".section-header h2, .profile-statement .large-copy, .journey-intro, .interests-intro, .hardware-intro, .contact-intro, .proof-intro"
    );
    if (!items.length) return;
    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("qf-text-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("qf-text-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    items.forEach((item) => {
      item.classList.add("qf-text-reveal");
      observer.observe(item);
    });
  };

  const initInputs = () => {
    document.querySelectorAll("input, textarea").forEach((input) => {
      input.addEventListener("search", () => {
        if (input.value) return;
        const wrap = input.closest(".repo-search, .palette-search-wrap, .enquiry-field, .project-terminal-input") || input.parentElement;
        wrap?.classList.remove("qf-input-clearing");
        if (!wrap) return;
        void wrap.offsetWidth;
        wrap.classList.add("qf-input-clearing");
        window.setTimeout(() => wrap.classList.remove("qf-input-clearing"), 380);
      });
    });

    const email = document.getElementById("enquiry-email");
    const field = email?.closest(".enquiry-field");
    if (email && field) {
      const check = document.createElement("span");
      check.className = "qf-field-check";
      field.classList.add("qf-has-check");
      check.setAttribute("aria-hidden", "true");
      check.innerHTML = '<svg viewBox="0 0 20 20" focusable="false"><path d="m4 10.5 4 4 8-9"></path></svg>';
      field.appendChild(check);
      const sync = () => {
        field.classList.toggle("qf-field-valid", email.validity.valid && email.value.trim().length > 0);
        if (email.classList.contains("is-invalid")) {
          field.classList.remove("qf-field-valid");
          field.classList.add("qf-field-error");
        } else {
          field.classList.remove("qf-field-error");
        }
      };
      email.addEventListener("input", sync);
      email.addEventListener("blur", sync);
    }
  };

  const initContactFeedback = () => {
    const form = document.getElementById("contact-form");
    const submit = document.getElementById("contact-submit");
    const status = document.getElementById("contact-form-status");
    const email = document.getElementById("enquiry-email");
    if (!form || !submit) return;

    form.addEventListener("submit", () => {
      if (!email?.value.trim() || !email.validity.valid) {
        email?.classList.add("qf-error-shake");
        window.setTimeout(() => email?.classList.remove("qf-error-shake"), 420);
        return;
      }
      submit.classList.add("qf-state-swapping");
      const label = submit.childNodes[0];
      if (label?.nodeType === Node.TEXT_NODE) label.textContent = "OPENING EMAIL DRAFT ";
      submit.setAttribute("aria-label", "Opening email draft");
    });

    if (status) {
      const observer = new MutationObserver(() => {
        if (!status.textContent.trim()) { status.classList.remove("qf-toast-enter"); status.classList.add("qf-toast-exit"); return; }
        status.classList.remove("qf-toast-exit", "qf-toast-enter");
        void status.offsetWidth;
        status.classList.add("qf-toast-enter");
      });
      observer.observe(status, { childList: true, characterData: true, subtree: true });
    }
  };

  const initDisclosureMotion = () => {
    document.querySelectorAll("details").forEach((details) => {
      details.classList.add("qf-disclosure");
      const summary = details.querySelector(":scope > summary");
      summary?.addEventListener("click", () => {
        details.classList.toggle("qf-opening", !details.open);
        window.setTimeout(() => details.classList.remove("qf-opening"), 420);
      });
    });
  };

  const initLinkArrows = () => {
    document.querySelectorAll(
      ".footer-cta-link, .build-plan-more, .proof-links a, .project-os-actions a, .activity-event-link, .contact-side a"
    ).forEach((link) => {
      const arrow = link.querySelector("b, span[aria-hidden='true']");
      if (arrow) arrow.classList.add("qf-link-arrow");
    });
  };

  const initChoiceChecks = () => {
    document.querySelectorAll(".enquiry-option, .project-tech-filter").forEach((control) => {
      control.classList.add("qf-choice-control");
      if (control.matches(".project-tech-filter")) {
        const observer = new MutationObserver(() => {
          control.classList.toggle("qf-choice-active", control.getAttribute("aria-pressed") === "true");
        });
        observer.observe(control, { attributes: true, attributeFilter: ["aria-pressed"] });
        control.classList.toggle("qf-choice-active", control.getAttribute("aria-pressed") === "true");
      } else {
        control.addEventListener("click", () => {
          control.classList.add("qf-choice-active");
        });
      }
    });
  };


  const initHeaderAutoHide = () => {
    const header = document.querySelector(".site-nav");
    if (!header || header.dataset.qfAutoHideReady === "true") return;
    header.dataset.qfAutoHideReady = "true";

    const TOP_REVEAL = 56;
    const HIDE_DISTANCE = 14;
    const REVEAL_DISTANCE = 6;
    let prefersReducedMotion = reducedMotion.matches;
    let isHidden = false;
    let previousY = Math.max(0, window.scrollY || 0);
    let direction = 0;
    let directionDistance = 0;
    let hidePending = false;
    let scrollFrame = 0;
    let focusFrame = 0;

    const setHidden = (nextHidden) => {
      if (nextHidden && header.contains(document.activeElement)) {
        hidePending = true;
        return;
      }
      if (isHidden === nextHidden) {
        if (!nextHidden) hidePending = false;
        return;
      }

      isHidden = nextHidden;
      header.classList.toggle("is-scroll-hidden", isHidden);
      if (isHidden) header.setAttribute("inert", "");
      else {
        header.removeAttribute("inert");
        hidePending = false;
      }
    };

    const updateFromScroll = () => {
      scrollFrame = 0;
      const currentY = Math.max(0, window.scrollY || 0);
      const delta = currentY - previousY;
      previousY = currentY;

      if (prefersReducedMotion) return;
      if (currentY <= TOP_REVEAL) {
        direction = 0;
        directionDistance = 0;
        hidePending = false;
        setHidden(false);
        return;
      }
      if (Math.abs(delta) < 1) return;

      const nextDirection = Math.sign(delta);
      if (nextDirection !== direction) {
        direction = nextDirection;
        directionDistance = 0;
      }
      directionDistance += delta;

      if (nextDirection > 0 && directionDistance >= HIDE_DISTANCE) {
        hidePending = true;
        setHidden(true);
      } else if (nextDirection < 0 && directionDistance <= -REVEAL_DISTANCE) {
        hidePending = false;
        setHidden(false);
      }
    };

    const onScroll = () => {
      if (prefersReducedMotion || scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(updateFromScroll);
    };

    const onFocusOut = () => {
      if (!hidePending || focusFrame || prefersReducedMotion) return;
      focusFrame = window.requestAnimationFrame(() => {
        focusFrame = 0;
        if (window.scrollY > TOP_REVEAL && !header.contains(document.activeElement)) {
          setHidden(true);
        }
      });
    };

    const onPageShow = () => {
      previousY = Math.max(0, window.scrollY || 0);
      if (previousY <= TOP_REVEAL) {
        direction = 0;
        directionDistance = 0;
        hidePending = false;
        setHidden(false);
      }
    };

    const onMotionChange = (event) => {
      prefersReducedMotion = event.matches;
      previousY = Math.max(0, window.scrollY || 0);
      direction = 0;
      directionDistance = 0;
      if (prefersReducedMotion) {
        hidePending = false;
        setHidden(false);
      }
    };

    const cleanup = () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      if (focusFrame) window.cancelAnimationFrame(focusFrame);
      scrollFrame = 0;
      focusFrame = 0;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", onPageHide);
      header.removeEventListener("focusout", onFocusOut);
      if (typeof reducedMotion.removeEventListener === "function") {
        reducedMotion.removeEventListener("change", onMotionChange);
      } else {
        reducedMotion.removeListener?.(onMotionChange);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pageshow", onPageShow);
    const onPageHide = (event) => {
      if (!event.persisted) cleanup();
    };

    window.addEventListener("pagehide", onPageHide);
    header.addEventListener("focusout", onFocusOut);
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", onMotionChange);
    } else {
      reducedMotion.addListener?.(onMotionChange);
    }
  };

  const init = () => {
    initHeaderAutoHide();
    initTilt();
    initDigits();
    initIconTransitions();
    initTextReveal();
    initInputs();
    initContactFeedback();
    initDisclosureMotion();
    initLinkArrows();
    initChoiceChecks();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
