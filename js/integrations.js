(function initGitHub() {
    const apiStatus = document.getElementById("github-api-status");
    const repos = document.getElementById("github-repos");
    const followers = document.getElementById("github-followers");
    const following = document.getElementById("github-following");
    const accountAge = document.getElementById("github-account-age");
    const repoList = document.getElementById("github-repo-list");
    if (!apiStatus && !repoList) return;

    const headers = { Accept: "application/vnd.github+json" };
    const fetchJSON = async (url, timeoutMs = 9000) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { headers, signal: controller.signal });
            if (!response.ok) throw new Error(`GitHub request failed (${response.status})`);
            return await response.json();
        } finally {
            clearTimeout(timeout);
        }
    };

    const setStatus = (value, online = false) => {
        if (!apiStatus) return;
        apiStatus.replaceChildren();
        const led = document.createElement("i");
        led.className = `status-led${online ? " online" : ""}`;
        apiStatus.append(led, document.createTextNode(` ${value}`));
    };

    const formatAge = (value) => {
        const timestamp = Date.parse(value);
        if (!Number.isFinite(timestamp)) return "date unavailable";
        const diff = Math.max(0, Date.now() - timestamp);
        const mins = Math.floor(diff / 60000);
        if (mins < 60) return `${mins}m ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
    };
    const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));

    const profileRequest = fetchJSON("https://api.github.com/users/quehole").then(user => {
        if (repos) repos.textContent = user.public_repos ?? "--";
        if (followers) followers.textContent = user.followers ?? "--";
        if (following) following.textContent = user.following ?? "--";
        if (accountAge) {
            const created = new Date(user.created_at);
            accountAge.textContent = Number.isNaN(created.getTime()) ? "--" : created.getFullYear();
        }
        setStatus("LIVE", true);
        return user;
    }).catch(() => {
        setStatus("UNAVAILABLE");
        [repos, followers, following, accountAge].forEach(node => { if (node) node.textContent = "--"; });
        return null;
    });

    if (repoList) {
        fetchJSON("https://api.github.com/users/quehole/repos?sort=updated&per_page=8")
            .then(data => {
                if (!Array.isArray(data)) throw new Error("Invalid repository response");
                repoList.innerHTML = data.length ? data.map(repo => {
                    const url = /^https:\/\/github\.com\//.test(repo.html_url || "") ? repo.html_url : "https://github.com/quehole";
                    return `<a class="repo-item" href="${url}" target="_blank" rel="noopener noreferrer"><strong>${escapeHTML(repo.name || "Repository")}</strong><span>${escapeHTML(repo.language || "SOURCE")} · ${formatAge(repo.updated_at)}</span></a>`;
                }).join("") : '<span class="terminal-muted">No public repositories found.</span>';
                repoList.setAttribute("aria-busy", "false");
            })
            .catch(() => {
                repoList.innerHTML = '<div class="github-fallback"><span class="terminal-muted">Live repository data is unavailable right now.</span><a href="https://github.com/quehole?tab=repositories" target="_blank" rel="noopener noreferrer">BROWSE GITHUB REPOSITORIES ↗</a></div>';
                repoList.setAttribute("aria-busy", "false");
            });
    }
    void profileRequest;
})();

/* ------------------------------
   System clock + Discord status bridge
------------------------------ */
(function initSystemClock() {
    const target = document.getElementById("system-time");
    const discordTarget = document.getElementById("system-discord-status");
    if (target) {
        const tick = () => { target.textContent = new Date().toLocaleTimeString([], { hour12:false }); };
        tick();
        setInterval(tick, 1000);
    }
    window.addEventListener("portfolio:discord", event => {
        if (!discordTarget) return;
        const status = String(event.detail || "unavailable").toUpperCase();
        discordTarget.replaceChildren();
        const led = document.createElement("i");
        led.className = `status-led${status === "ONLINE" ? " online" : ""}`;
        discordTarget.append(led, document.createTextNode(` ${status}`));
    });
})();
