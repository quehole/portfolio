(function initCaseStudies() {
    const modal = document.getElementById("case-study-modal");
    if (!modal) return;
    const title = document.getElementById("case-study-title");
    const route = document.getElementById("case-study-route");
    const summary = document.getElementById("case-study-summary");
    const type = document.getElementById("case-study-type");
    const status = document.getElementById("case-study-status");
    const stack = document.getElementById("case-study-stack");
    const focus = document.getElementById("case-study-focus");
    const build = document.getElementById("case-study-build");
    const link = document.getElementById("case-study-link");
    let previousFocus = null;
    const closeButton = document.getElementById("case-study-close");
    const focusableIn = container => [...container.querySelectorAll(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )].filter(element => element.getClientRects().length > 0);
    const projects = {
        szh: { title:"SZH", route:"casefile://szh", summary:"A project space for interactive web work, systems and experiments.", type:"Web / systems project", status:"Active", stack:"Web / Systems / Interaction", focus:"Experimental digital products", build:"A platform and project space for exploring interactive web work, systems and new ideas.", link:"https://quehole.github.io/szh-website/" },
        pretend: { title:"Pretend", route:"casefile://pretend", summary:"A multifunctional Discord bot built as a practical system for communities, automation and everyday server tools.", type:"Discord bot", status:"Active development", stack:"Discord / Bot Systems / Automation", focus:"Community tooling", build:"A multifunctional bot system designed around useful server tools, automation and extensible Discord workflows.", link:"https://quehole.github.io/pretend/" }
    };
    const close = () => {
        if (!modal.classList.contains("open")) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden","true");
        document.body.classList.remove("modal-open");
        if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
        previousFocus = null;
    };
    const open = (key) => {
        const data = projects[key]; if (!data) return;
        previousFocus = document.activeElement;
        title.textContent=data.title; route.textContent=data.route; summary.textContent=data.summary; type.textContent=data.type; status.textContent=data.status; stack.textContent=data.stack; focus.textContent=data.focus; build.textContent=data.build; link.href=data.link;
        modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); document.body.classList.add("modal-open");
        closeButton?.focus();
        window.dispatchEvent(new CustomEvent("portfolio:log", { detail:{ code:"CASE", message:`opened ${data.title.toLowerCase()} case file` } }));
    };
    document.querySelectorAll(".project-terminal-link[data-project]").forEach(btn => btn.addEventListener("click", () => open(btn.dataset.project)));
    [document.getElementById("case-study-close"), document.getElementById("case-study-close-bottom")].forEach(btn => btn?.addEventListener("click", close));
    modal.querySelectorAll("[data-case-close]").forEach(el => el.addEventListener("click", close));
    window.addEventListener("keydown", event => {
        if (!modal.classList.contains("open")) return;
        if (event.key === "Escape") {
            event.preventDefault();
            close();
            return;
        }
        if (event.key !== "Tab") return;
        const items = focusableIn(modal);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
            event.preventDefault();
            first.focus();
        }
    });
})();

/* ------------------------------
   Lab inspector
------------------------------ */
(function initLabInspector() {
    const inspector = document.getElementById("lab-inspector");
    const title = document.getElementById("lab-inspector-title");
    const label = document.getElementById("lab-inspector-label");
    const copy = document.getElementById("lab-inspector-copy");
    const close = document.getElementById("lab-inspector-close");
    if (!inspector || !title || !copy) return;
    const data = {
        liquid: ["LAB / 001", "LIQUID INTERFACE", "This experiment explores the portfolio's glass-like orb as part of the visual identity. Pointer movement and page scrolling drive subtle position changes, while layered gradients and wireframe details create depth without turning the page into a distraction."],
        discord: ["LAB / 002", "DISCORD SYSTEMS", "A space for patterns used in Discord-connected tools: live presence, event-driven bot behavior, command interactions, and small automation flows. The goal is to connect activity and useful actions to a responsive interface."],
        terminal: ["LAB / 003", "TERMINAL UI", "The embedded shell accepts commands such as help, projects, skills, status, lab, activity, playground, and cat. It provides a keyboard-first way to navigate portfolio content and inspect available project and system information, all within the browser."],
        audio: ["LAB / 004", "AUDIO REACTIVITY", "The orb listens for a portfolio:audio-level event and stores the normalized level in a CSS custom property. This provides the visual endpoint for audio-reactive effects when an audio source supplies a level."],
    };
    document.querySelectorAll(".lab-expand").forEach((button) => button.addEventListener("click", () => {
        const item = data[button.dataset.lab];
        if (!item) return;
        [label.textContent, title.textContent, copy.textContent] = item;
        inspector.classList.add("open");
        inspector.setAttribute("aria-hidden", "false");
        inspector.scrollIntoView({ behavior:"smooth", block:"nearest" });
    }));
    close?.addEventListener("click", () => { inspector.classList.remove("open"); inspector.setAttribute("aria-hidden", "true"); });
})();

/* ------------------------------
   Project case file terminal
------------------------------ */
(function initProjectTerminal() {
    const modal = document.getElementById("project-terminal");
    const body = document.getElementById("project-terminal-body");
    const input = document.getElementById("project-terminal-input");
    const close = document.getElementById("project-terminal-close");
    if (!modal || !body || !input) return;

    const focusableIn = container => [...container.querySelectorAll(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )].filter(element => element.getClientRects().length > 0);

    const data = {
        overview: ["SZH", "Project space for interactive web work, systems and experiments."],
        architecture: ["SYSTEM", "Web interface → application logic → supporting services. Architecture evolves with each project."],
        technology: ["STACK", "Web / Systems / Development / Interactive UI"],
        website: ["URL", "https://quehole.github.io/szh-website/"],
        help: ["COMMANDS", "overview · architecture · technology · website · help · clear"]
    };

    let terminalPreviousFocus = null;
    const open = () => {
        terminalPreviousFocus = document.activeElement;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden","false");
        body.innerHTML = '<div>casefile loaded: <strong>SZH</strong></div><div class="terminal-muted">Type <strong>help</strong> to inspect the project.</div>';
        input.value = "";
        setTimeout(() => input.focus(), 50);
    };
    const shut = () => {
        if (!modal.classList.contains("open")) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden","true");
        if (terminalPreviousFocus && typeof terminalPreviousFocus.focus === "function") terminalPreviousFocus.focus();
        terminalPreviousFocus = null;
    };
    document.querySelectorAll(".project-terminal-link[data-project='szh']").forEach((button) => button.addEventListener("click", open));
    close.addEventListener("click", shut);
    modal.addEventListener("click", (event) => { if (event.target === modal) shut(); });
    modal.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            shut();
            return;
        }
        if (event.key === "Tab") {
            const items = focusableIn(modal);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
            return;
        }
        if (event.target !== input || event.key !== "Enter") return;
        const command = input.value.trim().toLowerCase();
        if (command === "clear") body.innerHTML = "";
        else if (data[command]) body.innerHTML += `<div style="margin-top:12px"><strong>${data[command][0]}</strong>  /  ${data[command][1]}</div>`;
        else body.innerHTML += `<div style="margin-top:12px">Command not found. Type <strong>help</strong>.</div>`;
        input.value = "";
        body.scrollTop = body.scrollHeight;
    });
})();


