(function initPublicActivityFeed() {
    const activityTimeline = document.body?.dataset?.page === "activity"
        ? document.getElementById("activity-feed")
        : null;
    const feeds = [...document.querySelectorAll("#home-activity-feed, #activity-feed")]
        .filter(feed => feed !== activityTimeline);
    const allFeeds = [...feeds, ...(activityTimeline ? [activityTimeline] : [])];
    if (!allFeeds.length) return;

    const labels = {
        PushEvent: "PUSH",
        CreateEvent: "CREATE",
        ReleaseEvent: "RELEASE",
        IssuesEvent: "ISSUE",
        PullRequestEvent: "PULL REQUEST",
        WatchEvent: "STAR",
        ForkEvent: "FORK"
    };

    const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

    const formatAge = value => {
        const timestamp = Date.parse(value);
        if (!Number.isFinite(timestamp)) return "DATE UNAVAILABLE";
        const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
        if (minutes < 60) return minutes < 1 ? "JUST NOW" : `${minutes}M AGO`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}H AGO`;
        const days = Math.floor(hours / 24);
        return days < 7 ? `${days}D AGO` : new Date(timestamp).toLocaleDateString("en", {
            day: "numeric",
            month: "short"
        }).toUpperCase();
    };

    const githubURL = (candidate, fallback) => {
        try {
            const url = new URL(candidate);
            return url.protocol === "https:" && url.hostname === "github.com" ? url.href : fallback;
        } catch {
            return fallback;
        }
    };

    const repoURLFor = repo => {
        const path = String(repo || "").split("/").filter(Boolean);
        if (path.length !== 2 || path.some(part => !/^[a-zA-Z0-9._-]+$/.test(part))) {
            return "https://github.com/quehole";
        }
        return `https://github.com/${path.map(encodeURIComponent).join("/")}`;
    };

    const firstLine = value => String(value || "").split(/\r?\n/, 1)[0].trim();

    const describeEvent = event => {
        const payload = event.payload || {};
        const commits = Array.isArray(payload.commits) ? payload.commits : [];
        const latestCommit = [...commits].reverse().find(commit => commit?.message);
        const commitMessage = firstLine(latestCommit?.message);
        const count = Number(payload.distinct_size || payload.size || commits.length) || commits.length;
        const pr = payload.pull_request;
        const issue = payload.issue;
        const release = payload.release;

        switch (event.type) {
            case "PushEvent": {
                const sha = /^[a-f0-9]{7,40}$/i.test(String(payload.head || "")) ? payload.head :
                    (/^[a-f0-9]{7,40}$/i.test(String(latestCommit?.sha || "")) ? latestCommit.sha : "");
                return {
                    detail: commitMessage
                        ? `Pushed: “${commitMessage}”`
                        : `${count || 1} commit${count === 1 ? "" : "s"} pushed.`,
                    url: sha ? `${repoURLFor(event.repo.name)}/commit/${sha}` : repoURLFor(event.repo.name),
                    action: sha ? "VIEW COMMIT" : "OPEN REPOSITORY"
                };
            }
            case "CreateEvent": {
                const refType = String(payload.ref_type || "item").replace(/[^a-zA-Z ]/g, "").toLowerCase();
                const ref = firstLine(payload.ref);
                return {
                    detail: ref ? `Created ${refType}: ${ref}.` : `Created a new ${refType}.`,
                    url: repoURLFor(event.repo.name),
                    action: "OPEN REPOSITORY"
                };
            }
            case "ReleaseEvent":
                return {
                    detail: release?.name || release?.tag_name
                        ? `Published release: ${firstLine(release.name || release.tag_name)}.`
                        : "Published a repository release.",
                    url: githubURL(release?.html_url, repoURLFor(event.repo.name)),
                    action: "VIEW RELEASE"
                };
            case "PullRequestEvent":
                return {
                    detail: pr?.title
                        ? `${String(payload.action || "updated")} pull request: ${firstLine(pr.title)}`
                        : `A pull request was ${String(payload.action || "updated")}.`,
                    url: githubURL(pr?.html_url, repoURLFor(event.repo.name)),
                    action: pr?.html_url ? "VIEW PULL REQUEST" : "OPEN REPOSITORY"
                };
            case "IssuesEvent":
                return {
                    detail: issue?.title
                        ? `${String(payload.action || "updated")} issue: ${firstLine(issue.title)}`
                        : `An issue was ${String(payload.action || "updated")}.`,
                    url: githubURL(issue?.html_url, repoURLFor(event.repo.name)),
                    action: issue?.html_url ? "VIEW ISSUE" : "OPEN REPOSITORY"
                };
            case "ForkEvent":
                return {
                    detail: payload.forkee?.full_name
                        ? `Forked to ${firstLine(payload.forkee.full_name)}.`
                        : "Created a public repository fork.",
                    url: githubURL(payload.forkee?.html_url, repoURLFor(event.repo.name)),
                    action: "VIEW FORK"
                };
            case "WatchEvent":
                return { detail: "Starred this repository.", url: repoURLFor(event.repo.name), action: "OPEN REPOSITORY" };
            default:
                return {
                    detail: `Recorded a public ${String(labels[event.type] || "activity").toLowerCase()} event.`,
                    url: repoURLFor(event.repo.name),
                    action: "OPEN REPOSITORY"
                };
        }
    };

    const setFeedState = () => allFeeds.forEach(feed => feed.setAttribute("aria-busy", "false"));
    let latestEvents = [];
    let activeFilter = "all";

    const makeTimelineItem = (category, timeLabel, title, detail, kind, url, linkLabel) => {
        const article = document.createElement("article");
        article.className = "activity-timeline-item";
        article.dataset.category = category;
        const time = document.createElement("span");
        time.className = "activity-timeline-time";
        time.textContent = timeLabel;
        const copy = document.createElement("div");
        copy.className = "activity-timeline-copy";
        const heading = document.createElement("strong");
        heading.textContent = title;
        const description = document.createElement("p");
        description.textContent = detail;
        copy.append(heading, description);
        if (url && linkLabel) {
            const link = document.createElement("a");
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = linkLabel + " ↗";
            copy.append(link);
        }
        const type = document.createElement("span");
        type.className = "activity-timeline-kind";
        type.textContent = kind;
        article.append(time, copy, type);
        return article;
    };

    const renderActivityTimeline = () => {
        if (!activityTimeline) return;
        const discordStatus = document.querySelector("[data-discord-status]")?.textContent?.trim() || "Status unavailable";
        const spotifySong = document.querySelector("[data-spotify-song]")?.textContent?.trim() || "Listening status unavailable";
        const spotifyArtist = document.querySelector("[data-spotify-artist]")?.textContent?.trim() || "";
        const fragment = document.createDocumentFragment();
        fragment.append(
            makeTimelineItem("presence", "LIVE NOW", "Discord presence", discordStatus, "DISCORD"),
            makeTimelineItem("presence", "LIVE NOW", "Spotify listening", spotifyArtist ? spotifySong + " " + spotifyArtist : spotifySong, "SPOTIFY")
        );
        latestEvents.forEach(event => {
            const repoName = String(event.repo?.name || "GitHub");
            const detail = describeEvent(event);
            const eventURL = githubURL(detail.url, repoURLFor(repoName));
            const type = labels[event.type] || String(event.type || "EVENT").replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase();
            fragment.append(makeTimelineItem("development", formatAge(event.created_at), repoName, detail.detail, type, eventURL, detail.action));
        });
        if (!latestEvents.length) {
            const empty = document.createElement("p");
            empty.className = "activity-timeline-empty";
            empty.textContent = "No recent public GitHub events were returned. Current shared presence remains visible.";
            fragment.append(empty);
        }
        activityTimeline.replaceChildren(fragment);
        activityTimeline.querySelectorAll("[data-category]").forEach(item => {
            item.hidden = activeFilter !== "all" && item.dataset.category !== activeFilter;
        });
        activityTimeline.setAttribute("aria-busy", "false");
    };

    document.querySelectorAll("[data-activity-filter]").forEach(button => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.activityFilter || "all";
            document.querySelectorAll("[data-activity-filter]").forEach(candidate => {
                candidate.setAttribute("aria-pressed", String(candidate === button));
            });
            renderActivityTimeline();
        });
    });

    const presenceTargets = [...document.querySelectorAll("[data-discord-status], [data-spotify-song], [data-spotify-artist]")];
    if (presenceTargets.length && "MutationObserver" in window) {
        const presenceObserver = new MutationObserver(renderActivityTimeline);
        presenceTargets.forEach(target => presenceObserver.observe(target, { childList: true, characterData: true, subtree: true }));
    }
    window.addEventListener("portfolio:discord", renderActivityTimeline);
    renderActivityTimeline();


    const renderUnavailable = () => {
        latestEvents = [];
        renderActivityTimeline();
        feeds.forEach(feed => {
            feed.innerHTML = '<article class="activity-item"><span>STATUS</span><div><strong>LIVE FEED UNAVAILABLE</strong><p>GitHub public events could not be loaded. The profile remains available for current activity.</p><a class="activity-event-link" href="https://github.com/quehole" target="_blank" rel="noopener noreferrer">OPEN GITHUB PROFILE ↗</a></div><b>OFFLINE</b></article>';
        });
        setFeedState();
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    fetch("https://api.github.com/users/quehole/events/public?per_page=20", {
        headers: { Accept: "application/vnd.github+json" },
        signal: controller.signal
    })
        .then(response => {
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
            return response.json();
        })
        .then(events => {
            if (!Array.isArray(events)) throw new Error("Invalid GitHub event response");
            const usable = events.filter(event => event.repo?.name && event.created_at).slice(0, 8);
            latestEvents = usable;
            renderActivityTimeline();

            if (!usable.length) {
                feeds.forEach(feed => {
                    feed.innerHTML = '<article class="activity-item"><span>STATUS</span><div><strong>NO RECENT PUBLIC EVENTS</strong><p>GitHub has not returned recent public events for this account.</p><a class="activity-event-link" href="https://github.com/quehole" target="_blank" rel="noopener noreferrer">VIEW GITHUB PROFILE ↗</a></div><b>EMPTY</b></article>';
                });
                setFeedState();
                return;
            }

            feeds.forEach(feed => {
                const limit = Math.max(1, Math.min(8, Number(feed.dataset.limit) || 8));
                feed.innerHTML = usable.slice(0, limit).map(event => {
                const repoName = String(event.repo.name);
                const repoURL = repoURLFor(repoName);
                const detail = describeEvent(event);
                const eventURL = githubURL(detail.url, repoURL);
                const timestamp = new Date(event.created_at);
                const isoDate = Number.isNaN(timestamp.getTime()) ? "" : timestamp.toISOString();
                const age = formatAge(event.created_at);
                const type = labels[event.type] || String(event.type || "EVENT").replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase();

                return `<article class="activity-item">
                    <time datetime="${escapeHTML(isoDate)}" title="${escapeHTML(timestamp.toLocaleString())}">${escapeHTML(age)}</time>
                    <div>
                        <strong><a href="${escapeHTML(repoURL)}" target="_blank" rel="noopener noreferrer">${escapeHTML(repoName)}</a></strong>
                        <p>${escapeHTML(detail.detail)}</p>
                        <a class="activity-event-link" href="${escapeHTML(eventURL)}" target="_blank" rel="noopener noreferrer">${escapeHTML(detail.action)} ↗</a>
                    </div>
                    <b>${escapeHTML(type)}</b>
                </article>`;
                }).join("");
            });

            setFeedState();
            window.dispatchEvent(new CustomEvent("portfolio:log", {
                detail: { code: "GITHUB", message: "public events feed updated" }
            }));
        })
        .catch(renderUnavailable)
        .finally(() => clearTimeout(timeout));
})();
