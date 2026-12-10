(function initPublicActivityFeed() {
    const feed = document.getElementById("activity-feed");
    if (!feed) return;

    const labels = {
        PushEvent:"PUSH", CreateEvent:"CREATE", ReleaseEvent:"RELEASE",
        IssuesEvent:"ISSUE", PullRequestEvent:"PR", WatchEvent:"WATCH", ForkEvent:"FORK"
    };
    const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[char]));
    const formatAge = value => {
        const timestamp = Date.parse(value);
        if (!Number.isFinite(timestamp)) return "DATE UNAVAILABLE";
        const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
        if (minutes < 60) return `${minutes}M AGO`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}H AGO`;
        return `${Math.floor(hours / 24)}D AGO`;
    };
    const renderUnavailable = () => {
        feed.innerHTML = '<article class="activity-item"><span>STATUS</span><div><strong>LIVE FEED UNAVAILABLE</strong><p>GitHub public events could not be loaded. Visit the profile for current activity.</p></div><a href="https://github.com/quehole" target="_blank" rel="noopener noreferrer">GITHUB ↗</a></article>';
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    fetch("https://api.github.com/users/quehole/events/public?per_page=12", {
        headers:{ Accept:"application/vnd.github+json" }, signal:controller.signal
    })
        .then(response => { if (!response.ok) throw new Error(`GitHub returned ${response.status}`); return response.json(); })
        .then(events => {
            if (!Array.isArray(events)) throw new Error("Invalid GitHub event response");
            const usable = events.filter(event => event.repo?.name && event.created_at).slice(0, 8);
            if (!usable.length) {
                feed.innerHTML = '<article class="activity-item"><span>STATUS</span><div><strong>NO PUBLIC EVENTS</strong><p>GitHub has not returned recent public events for this account.</p></div><b>EMPTY</b></article>';
                return;
            }
            feed.innerHTML = usable.map((event, index) => {
                const repo = event.repo.name.split("/").pop();
                const type = labels[event.type] || String(event.type || "EVENT").replace("Event", "").toUpperCase();
                const detail = event.type === "PushEvent" ? "Public push activity recorded." :
                    event.type === "CreateEvent" ? "Public repository or branch creation recorded." :
                    event.type === "ReleaseEvent" ? "Public release activity recorded." :
                    `Public ${type.toLowerCase()} activity recorded.`;
                return `<article class="activity-item"><span>${index === 0 ? "LATEST" : formatAge(event.created_at)}</span><div><strong>${escapeHTML(repo).toUpperCase()}</strong><p>${detail}</p></div><b>${escapeHTML(type)}</b></article>`;
            }).join("");
            window.dispatchEvent(new CustomEvent("portfolio:log", { detail:{ code:"GITHUB", message:"public events feed updated" } }));
        })
        .catch(renderUnavailable)
        .finally(() => clearTimeout(timeout));
})();
