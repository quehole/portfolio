(function initCommandPalette() {
    const portfolioRoot = new URL("../", document.currentScript.src);
    const pageUrl = (name, hash = "") => new URL(`html/${name}.html${hash}`, portfolioRoot).href;
    const rootUrl = (path) => new URL(path, portfolioRoot).href;
    const palette = document.getElementById("command-palette");
    const search = document.getElementById("palette-search");
    const list = document.getElementById("palette-list");
    const closeButton = document.getElementById("palette-close");
    const trigger = document.getElementById("command-trigger");
    const terminalTrigger = document.getElementById("open-palette-from-terminal");

    if (!palette || !search || !list) return;

    // Keep the search field clean and use an animated icon for dismissal.
    palette.querySelector(".palette-search-wrap kbd")?.remove();
    if (closeButton) {
        closeButton.type = "button";
        closeButton.setAttribute("aria-label", "Close command palette");
        closeButton.setAttribute("title", "Close");
        closeButton.innerHTML = '<span class="palette-close-icon" aria-hidden="true"><i></i><i></i></span>';
    }

    const items = [
        { title: "About This Site", description: "Read about the website, stack and integrations", key: "↗", action: () => location.href = pageUrl("colophon") },
        { title: "About", description: "View profile and background", key: "G A", action: () => location.href = pageUrl("about") },
        { title: "Gaming", description: "Open gaming profiles and achievements", key: "G E", action: () => location.href = pageUrl("gaming") },
        { title: "Arcade", description: "Play the Quefolio mini games", key: "↗", action: () => location.href = rootUrl("arcade") },
        { title: "Work", description: "Browse projects and case studies", key: "G P", action: () => location.href = pageUrl("work") },
        { title: "Project Constellation", description: "Explore project case files as a connected map", key: "↗", action: () => location.href = pageUrl("work", "#project-explorer-grid") },
        { title: "Personal Archive", description: "Browse dated milestones and historical records", key: "↗", action: () => location.href = rootUrl("archive") },
        { title: "Command Line", description: "Open the interactive terminal", key: "G T", action: () => { location.href = pageUrl("lab", "#terminal"); } },
        { title: "GitHub Activity", description: "View public repositories and contribution history", key: "G H", action: () => location.href = pageUrl("activity", "#github") },
        { title: "Lab / Experiments", description: "Open the experimental workbench", key: "G L", action: () => location.href = pageUrl("lab") },
        { title: "Now Building", description: "See the current active project", key: "G B", action: () => location.href = rootUrl("index.html#building") },
        { title: "Developer Mode", description: "Open experimental interface controls", key: "CTRL + SHIFT + D", action: () => window.dispatchEvent(new CustomEvent("portfolio:developer-toggle")) },
        { title: "Focus Mode", description: "Reduce the interface to essentials", key: "F", action: () => window.dispatchEvent(new CustomEvent("portfolio:focus-toggle")) },
        { title: "Ambient Sound", description: "Toggle the optional background sound", key: "↗", action: () => window.dispatchEvent(new CustomEvent("portfolio:sound-toggle")) },
        { title: "Technical Skills", description: "View the technologies and tools I use", key: "↗", action: () => location.href = pageUrl("about", "#tech-stack") },
        { title: "SZH Case File", description: "View the archived project case file", key: "↗", action: () => location.href = rootUrl("projects/szh/") },
        { title: "Development Feed", description: "View recent public GitHub events", key: "↗", action: () => location.href = pageUrl("activity", "#activity") },
        { title: "Code Playground", description: "Run a local JavaScript experiment", key: "↗", action: () => location.href = pageUrl("lab", "#playground") },
        { title: "Contact", description: "Send an email", key: "G C", action: () => location.href = pageUrl("contact") },
        { title: "GitHub", description: "Open github.com/quehole", key: "↗", action: () => window.open("https://github.com/quehole", "_blank", "noopener,noreferrer") },
        { title: "Discord", description: "Open Discord profile", key: "↗", action: () => window.open("https://discord.com/users/794143054117601310", "_blank", "noopener,noreferrer") },
        { title: "Guns.lol", description: "Open guns.lol/quehole", key: "↗", action: () => window.open("https://guns.lol/quehole", "_blank", "noopener,noreferrer") },
        { title: "Email", description: "quehole13@gmail.com", key: "↗", action: () => window.location.href = "mailto:quehole13@gmail.com" }
    ];

    const dialog = palette.querySelector(".palette-dialog");
    if (!dialog) return;
    dialog.setAttribute("tabindex", "-1");
    palette.inert = true;

    let filtered = [...items];
    let selected = 0;
    let lastFocused = null;

    const syncSelection = (index) => {
        if (!Number.isInteger(index) || index < 0 || index >= filtered.length) return;
        selected = index;
        [...list.children].forEach((button, buttonIndex) => {
            const active = buttonIndex === selected;
            button.classList.toggle("selected", active);
            button.setAttribute("aria-selected", String(active));
            const icon = button.querySelector(".palette-icon");
            if (icon) icon.textContent = active ? "→" : "·";
        });
    };

    const render = () => {
        list.innerHTML = "";
        if (!filtered.length) {
            list.innerHTML = '<div class="palette-empty">No commands found.</div>';
            return;
        }

        filtered.forEach((item, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `palette-item${index === selected ? " selected" : ""}`;
            button.setAttribute("role", "option");
            button.setAttribute("aria-selected", index === selected ? "true" : "false");
            button.innerHTML = `<span class="palette-icon">${index === selected ? "→" : "·"}</span><span><strong>${item.title}</strong><small>${item.description}</small></span><kbd>${item.key}</kbd>`;
            button.addEventListener("pointerenter", (event) => {
                if (event.pointerType !== "touch") syncSelection(index);
            });
            button.addEventListener("focus", () => syncSelection(index));
            button.addEventListener("click", () => execute(index));
            list.appendChild(button);
        });
    };

    const launchers = [trigger, terminalTrigger].filter(Boolean);
    launchers.forEach(button => {
        button.setAttribute("aria-controls", "command-palette");
        button.setAttribute("aria-expanded", "false");
    });

    const open = () => {
        if (palette.classList.contains("open")) return;
        lastFocused = document.activeElement;
        palette.inert = false;
        palette.classList.add("open");
        launchers.forEach(button => button.setAttribute("aria-expanded", "true"));
        palette.setAttribute("aria-hidden", "false");
        document.body.classList.add("palette-open");
        search.value = "";
        filtered = [...items];
        selected = 0;
        render();
        const coarsePointer = window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
        requestAnimationFrame(() => {
            (coarsePointer ? dialog : search).focus({ preventScroll: true });
        });
    };

    const close = () => {
        palette.classList.remove("open");
        palette.setAttribute("aria-hidden", "true");
        palette.inert = true;
        document.body.classList.remove("palette-open");
        launchers.forEach(button => button.setAttribute("aria-expanded", "false"));
        if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
        lastFocused = null;
    };

    const execute = (index = selected) => {
        const item = filtered[index];
        if (!item) return;
        close();
        item.action();
    };

    const update = () => {
        const query = search.value.trim().toLowerCase();
        filtered = items.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query));
        selected = 0;
        render();
    };

    trigger?.addEventListener("click", open);
    terminalTrigger?.addEventListener("click", open);
    closeButton?.addEventListener("click", close);
    palette.querySelector("[data-palette-close]")?.addEventListener("click", close);
    search.addEventListener("input", update);

    document.addEventListener("keydown", (event) => {
        const modifier = event.ctrlKey || event.metaKey;

        if (modifier && event.key.toLowerCase() === "k") {
            event.preventDefault();
            palette.classList.contains("open") ? close() : open();
            return;
        }

        if (!palette.classList.contains("open")) return;

        if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.key === "Tab") {
            const dialog = palette.querySelector(".palette-dialog");
            const focusable = [...(dialog?.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || [])]
                .filter(element => element.getClientRects().length > 0);
            if (!focusable.length) {
                event.preventDefault();
                dialog?.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
            }
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            if (filtered.length) { selected = (selected + 1) % filtered.length; render(); }
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (filtered.length) { selected = (selected - 1 + filtered.length) % filtered.length; render(); }
        } else if (event.key === "Enter") {
            event.preventDefault();
            execute();
        }
    });
})();


/* ------------------------------
   Live GitHub data
------------------------------ */
