document.addEventListener("DOMContentLoaded", () => {
    const DISCORD_ID = "794143054117601310";

    /* ------------------------------
       Theme system
    ------------------------------ */
    const themeButton = document.getElementById("theme-toggle");
    const mobileThemeButton = document.getElementById("mobile-theme-toggle");
    const root = document.documentElement;

    const getTheme = () => root.classList.contains("light-theme");
    try {
        const savedTheme = localStorage.getItem("portfolio-theme");
        root.classList.toggle("light-theme", savedTheme === "light");
    } catch {}

    const syncThemeUI = () => {
        const light = getTheme();
        root.classList.remove("light-theme-preload");
        document.body.classList.toggle("light-theme", light);
        if (themeButton) {
            themeButton.setAttribute("aria-pressed", String(light));
            themeButton.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
            themeButton.title = light ? "Switch to dark theme" : "Switch to light theme";
        }
        if (mobileThemeButton) mobileThemeButton.textContent = light ? "DARK THEME" : "LIGHT THEME";
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", light ? "#F4EDE0" : "#14213D");
    };

    const applyTheme = (light) => {
        if (light === getTheme()) return;
        root.classList.toggle("light-theme", light);
        document.body.classList.toggle("light-theme", light);
        try { localStorage.setItem("portfolio-theme", light ? "light" : "dark"); } catch {}
        syncThemeUI();
        window.dispatchEvent(new CustomEvent("portfolio:log", { detail: { code:"THEME", message: `${light ? "light" : "dark"} theme enabled` } }));
    };

    syncThemeUI();
    const currentPage = document.body.dataset.page;
    document.querySelectorAll(".nav-links [data-page]").forEach(link => {
        if (link.dataset.page === currentPage) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
    themeButton?.addEventListener("click", (event) => applyTheme(!getTheme(), event));
    mobileThemeButton?.addEventListener("click", (event) => applyTheme(!getTheme(), event));

    /* ------------------------------
       Liquid interaction
    ------------------------------ */
    const orb = document.querySelector(".liquid-orb");
    window.addEventListener("portfolio:audio-level", (event) => {
        if (orb) orb.style.setProperty("--audio-level", String(event.detail?.level || 0));
    });
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let orbX = 0;
    let orbY = 0;
    let orbScroll = 0;
    let orbFrame = 0;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;

    if (finePointer) {
        window.addEventListener("mousemove", (event) => {
            mouseX = event.clientX;
            mouseY = event.clientY;
        }, { passive: true });
    }

    const canAnimateOrb = () => Boolean(orb && finePointer && !reducedMotion && !document.hidden && window.innerWidth > 850);
    const animateOrb = () => {
        orbFrame = 0;
        if (!canAnimateOrb()) return;

        const targetX = finePointer ? (mouseX / window.innerWidth - 0.5) * 22 : 0;
        const targetY = finePointer ? (mouseY / window.innerHeight - 0.5) * 18 : 0;
        const currentScrollY = window.scrollY || 0;
        const targetScroll = Math.max(-170, Math.min(22, -currentScrollY * 0.22));
        orbX += (targetX - orbX) * 0.035;
        orbY += (targetY - orbY) * 0.035;
        orbScroll += (targetScroll - orbScroll) * 0.045;
        orb.style.setProperty("--orb-x", `${orbX}px`);
        orb.style.setProperty("--orb-y", `${orbY}px`);
        orb.style.setProperty("--orb-scroll-y", `${orbScroll}px`);
        orbFrame = requestAnimationFrame(animateOrb);
    };

    const startOrbAnimation = () => {
        if (canAnimateOrb() && !orbFrame) orbFrame = requestAnimationFrame(animateOrb);
    };
    const stopOrbAnimation = () => {
        if (!orbFrame) return;
        cancelAnimationFrame(orbFrame);
        orbFrame = 0;
    };

    window.addEventListener("resize", () => {
        if (window.innerWidth > 850) startOrbAnimation();
        else stopOrbAnimation();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopOrbAnimation();
        else startOrbAnimation();
    });
    startOrbAnimation();

    /* ------------------------------
       Local clock
    ------------------------------ */
    const clock = document.getElementById("clock");
    const sidebarDate = document.getElementById("sidebar-date");
    const footerClock = document.getElementById("footer-clock");

    const updateClock = () => {
        const now = new Date();
        if (footerClock) {
            footerClock.dateTime = now.toISOString();
            footerClock.textContent = now.toLocaleTimeString("en-GB", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
        }
        if (clock) {
            clock.textContent = now.toLocaleTimeString("en-GB", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
        }
        if (sidebarDate) {
            sidebarDate.textContent = now.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric"
            }).toUpperCase().replace(/, /g, " / ");
        }
    };

    updateClock();
    setInterval(updateClock, 1000);

    /* ------------------------------
       Discord / Lanyard presence
    ------------------------------ */
    const presenceName = document.getElementById("discord-name");
    const presenceStatus = document.getElementById("discord-status");
    const spotifySong = document.getElementById("spotify-song");
    const spotifyArtist = document.getElementById("spotify-artist");
    const spotifyContainer = document.getElementById("spotify-container");
    const statusDot = document.getElementById("status-indicator");
    const systemDiscordStatus = document.getElementById("system-discord-status");
    const spotifySongTargets = [spotifySong, ...document.querySelectorAll("[data-spotify-song]")].filter(Boolean);
    const spotifyArtistTargets = [spotifyArtist, ...document.querySelectorAll("[data-spotify-artist]")].filter(Boolean);
    const spotifyArtworkTargets = [...document.querySelectorAll("[data-spotify-artwork]")];
    const spotifyProgressTargets = [...document.querySelectorAll("[data-spotify-progress]")];
    const spotifyProgressWraps = [...document.querySelectorAll("[data-spotify-progress-wrap]")];
    const spotifyLinkTargets = [...document.querySelectorAll("[data-spotify-link]")];
    const spotifyMarks = [...document.querySelectorAll(".spotify-mark")];
    const activityStatusTargets = [...document.querySelectorAll("[data-discord-status]")];
    let spotifyProgressTimer = null;
    let spotifyTiming = null;

    const renderSpotifyProgress = () => {
        const start = Number(spotifyTiming?.start);
        const end = Number(spotifyTiming?.end);
        const available = Number.isFinite(start) && Number.isFinite(end) && end > start;
        const progress = available ? Math.max(0, Math.min(100, ((Date.now() - start) / (end - start)) * 100)) : 0;
        spotifyProgressTargets.forEach(target => {
            target.style.width = progress + "%";
            const host = target.closest('[role="progressbar"]') || target.parentElement;
            if (host) host.setAttribute("aria-valuenow", String(Math.round(progress)));
        });
    };

    if (presenceName || presenceStatus || spotifySong || systemDiscordStatus || activityStatusTargets.length) {
        let socket = null;
        let heartbeatTimer = null;
        let reconnectTimer = null;
        let connectionTimer = null;
        let helloTimer = null;
        let presenceDataTimer = null;
        let reconnectDelay = 2000;
        let intentionalClose = false;
        let hasPresencePayload = false;

        const setPresenceState = (state, message) => {
            if (state === "connecting") hasPresencePayload = false;
            if (presenceName) presenceName.textContent = "quehole";
            if (presenceStatus) presenceStatus.textContent = message;
            if (statusDot) {
                statusDot.style.backgroundColor = state === "connected" ? "#79f2a4" :
                    state === "offline" ? "#555" : "#b68a45";
                statusDot.dataset.state = state;
            }
            const fallbackSong = state === "connecting" ? "Checking for shared listening activity…" :
                state === "offline" ? "No listening activity shared." : "Listening activity unavailable right now.";
            spotifySongTargets.forEach(target => { target.textContent = fallbackSong; });
            spotifyArtistTargets.forEach(target => { target.textContent = ""; });
            spotifyArtworkTargets.forEach(target => { target.hidden = true; target.removeAttribute("src"); });
            spotifyMarks.forEach(target => { target.hidden = false; });
            spotifyProgressWraps.forEach(target => { target.hidden = true; });
            spotifyLinkTargets.forEach(target => { target.hidden = true; target.removeAttribute("href"); });
            activityStatusTargets.forEach(target => {
                target.textContent = state === "connecting" ? "Connecting" : state === "offline" ? "Offline" : "Unavailable";
            });
            spotifyTiming = null;
            clearInterval(spotifyProgressTimer);
            spotifyProgressTimer = null;
            renderSpotifyProgress();
            window.dispatchEvent(new CustomEvent("portfolio:discord", { detail: state }));
        };

        const clearSocketTimers = () => {
            clearInterval(heartbeatTimer);
            clearTimeout(connectionTimer);
            clearTimeout(helloTimer);
            clearTimeout(presenceDataTimer);
            heartbeatTimer = connectionTimer = helloTimer = presenceDataTimer = null;
        };

        const updatePresence = (data) => {
            clearTimeout(presenceDataTimer);
            presenceDataTimer = null;
            hasPresencePayload = true;
            if (!data || !data.discord_user) {
                setPresenceState("offline", "No public presence available");
                return;
            }
            const user = data.discord_user;
            const activities = Array.isArray(data.activities) ? data.activities : [];
            const status = data.discord_status || "offline";
            const avatar = document.getElementById("discord-avatar");
            if (presenceName) presenceName.textContent = user.global_name || user.username || "Discord user";
            if (avatar) {
                avatar.src = user.avatar
                    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
                    : `https://cdn.discordapp.com/embed/avatars/${Number(user.discriminator || 0) % 5}.png`;
                avatar.alt = `${user.global_name || user.username || "Discord"} avatar`;
                avatar.loading = "lazy";
            }
            const colors = { online:"#79f2a4", idle:"#e7c75a", dnd:"#ef6d6d", offline:"#555" };
            if (statusDot) {
                statusDot.style.backgroundColor = colors[status] || colors.offline;
                statusDot.dataset.state = status;
            }
            const custom = activities.find(activity => activity.type === 4);
            const activity = activities.find(item => item.type !== 4 && item.name);
            const statusLabel = ({online:"Online", idle:"Idle", dnd:"Do not disturb", offline:"Offline"}[status] || "Status unavailable");
            const activityLabel = activity
                ? `${({0:"Playing",1:"Streaming",2:"Listening to",3:"Watching",5:"Competing"}[activity.type] || "Active")}: ${activity.name}`
                : "";
            const presenceSummary = [custom?.state, activityLabel, !custom?.state && !activityLabel ? statusLabel : ""].filter(Boolean).join(" · ");
            if (presenceStatus) presenceStatus.textContent = presenceSummary;
            activityStatusTargets.forEach(target => { target.textContent = presenceSummary || statusLabel; });
            window.dispatchEvent(new CustomEvent("portfolio:discord", { detail: status }));

            const spotify = data.spotify;
            const listening = data.listening_to_spotify === true && spotify;
            const song = listening ? (spotify.song || spotify.track || "Unknown track") : status === "offline" ? "Discord is offline" : "Not listening right now";
            const artist = listening && spotify.artist ? `by ${spotify.artist}` : "";
            spotifySongTargets.forEach(target => { target.textContent = song; });
            spotifyArtistTargets.forEach(target => { target.textContent = artist; });

            let artworkUrl = "";
            if (listening && spotify.album_art_url) {
                try {
                    const candidate = new URL(spotify.album_art_url);
                    if (candidate.protocol === "https:" && (candidate.hostname === "i.scdn.co" || candidate.hostname.endsWith(".scdn.co") || candidate.hostname.endsWith(".spotifycdn.com"))) artworkUrl = candidate.href;
                } catch {}
            }
            spotifyArtworkTargets.forEach(target => {
                target.hidden = !artworkUrl;
                if (artworkUrl) {
                    target.src = artworkUrl;
                    target.alt = song + " album artwork";
                } else {
                    target.removeAttribute("src");
                    target.alt = "";
                }
            });
            spotifyMarks.forEach(target => { target.hidden = Boolean(artworkUrl); });

            const trackId = String(spotify?.track_id || "");
            const spotifyUrl = listening && /^[A-Za-z0-9]{10,64}$/.test(trackId) ? `https://open.spotify.com/track/${trackId}` : "";
            spotifyLinkTargets.forEach(target => {
                target.hidden = !spotifyUrl;
                if (spotifyUrl) target.href = spotifyUrl;
                else target.removeAttribute("href");
            });

            spotifyTiming = listening && spotify.timestamps ? { start: Number(spotify.timestamps.start), end: Number(spotify.timestamps.end) } : null;
            spotifyProgressWraps.forEach(target => { target.hidden = !spotifyTiming || !(spotifyTiming.end > spotifyTiming.start); });
            clearInterval(spotifyProgressTimer);
            spotifyProgressTimer = spotifyTiming && spotifyTiming.end > spotifyTiming.start ? window.setInterval(renderSpotifyProgress, 1000) : null;
            renderSpotifyProgress();
            if (spotifyContainer) spotifyContainer.style.opacity = listening ? "1" : ".72";
        };

        const scheduleReconnect = () => {
            if (intentionalClose || reconnectTimer) return;
            setPresenceState("unavailable", "Presence connection lost · retrying");
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connectLanyard();
            }, reconnectDelay);
            reconnectDelay = Math.min(reconnectDelay * 1.7, 30000);
        };

        const connectLanyard = () => {
            if (intentionalClose) return;
            if (typeof WebSocket === "undefined") {
                setPresenceState("unavailable", "Live presence is unsupported in this browser");
                return;
            }
            if (socket && [WebSocket.CONNECTING, WebSocket.OPEN].includes(socket.readyState)) return;
            setPresenceState("connecting", "Connecting to Discord presence…");
            try {
                socket = new WebSocket("wss://api.lanyard.rest/socket");
            } catch {
                setPresenceState("unavailable", "Live presence is unavailable in this browser · retrying");
                scheduleReconnect();
                return;
            }

            connectionTimer = setTimeout(() => {
                if (socket?.readyState === WebSocket.CONNECTING) socket.close();
            }, 10000);

            socket.addEventListener("open", () => {
                clearTimeout(connectionTimer);
                connectionTimer = null;
                helloTimer = setTimeout(() => socket?.close(), 10000);
            });

            socket.addEventListener("message", (event) => {
                let packet;
                try { packet = JSON.parse(event.data); }
                catch { setPresenceState("unavailable", "Invalid presence response · retrying"); return; }

                if (packet.op === 1) {
                    clearTimeout(helloTimer);
                    helloTimer = null;
                    const interval = Number(packet.d?.heartbeat_interval);
                    if (!Number.isFinite(interval) || interval <= 0) {
                        socket.close();
                        return;
                    }
                    socket.send(JSON.stringify({ op:2, d:{ subscribe_to_id:DISCORD_ID } }));
                    clearTimeout(presenceDataTimer);
                    presenceDataTimer = setTimeout(() => {
                        if (!hasPresencePayload) {
                            setPresenceState("unavailable", "Presence data did not arrive · retrying");
                            socket?.close();
                        }
                    }, 12000);
                    clearInterval(heartbeatTimer);
                    heartbeatTimer = setInterval(() => {
                        if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op:3 }));
                    }, interval);
                }

                if (packet.t === "INIT_STATE" || packet.t === "PRESENCE_UPDATE") {
                    reconnectDelay = 2000;
                    updatePresence(packet.d);
                }
            });

            socket.addEventListener("error", () => {
                setPresenceState("unavailable", "Discord presence unavailable · retrying");
                socket?.close();
            });
            socket.addEventListener("close", () => {
                clearSocketTimers();
                if (!intentionalClose) scheduleReconnect();
            });
        };

        connectLanyard();
        window.addEventListener("pagehide", () => {
            intentionalClose = true;
            clearSocketTimers();
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
            clearInterval(spotifyProgressTimer);
            spotifyProgressTimer = null;
            socket?.close(1000, "Page hidden");
        });
        window.addEventListener("pageshow", (event) => {
            if (!event.persisted) return;
            intentionalClose = false;
            connectLanyard();
        });
    }

    /* ------------------------------
       Site-wide navigation additions
    ------------------------------ */
    const quickLinks = document.querySelector(".sidebar-quick-links");
    if (quickLinks && !quickLinks.querySelector('a[href="/archive"]')) {
        const archiveLink = document.createElement("a");
        archiveLink.href = "/archive";
        archiveLink.textContent = "PERSONAL ARCHIVE";
        quickLinks.append(archiveLink);
    }

    /* ------------------------------
       Site-wide contact, privacy and analytics controls
    ------------------------------ */
    const footer = document.querySelector("footer");
    if (footer && !footer.querySelector(".site-policy-links")) {
        const policyLinks = document.createElement("div");
        policyLinks.className = "site-policy-links";
        policyLinks.innerHTML = '<a href="/privacy">PRIVACY</a><a href="/terms">TERMS</a>';
        footer.append(policyLinks);
    }

    if (!document.querySelector(".mobile-contact-cta") && !["contact", "privacy", "terms", "thank-you"].includes(document.body.dataset.page)) {
        const mobileCta = document.createElement("a");
        mobileCta.className = "mobile-contact-cta";
        mobileCta.href = "/contact#contact";
        mobileCta.innerHTML = 'START A PROJECT <span aria-hidden="true">↗</span>';
        mobileCta.setAttribute("aria-label", "Start a project enquiry");
        document.body.append(mobileCta);
    }

    // Analytics consent and loading are managed by site-extras.js.

    /* Conversational project enquiry and email-draft handoff. */
    const contactForm = document.getElementById("contact-form");
    if (contactForm && contactForm.classList.contains("enquiry-wizard")) {
        const steps = [...contactForm.querySelectorAll("[data-enquiry-step]")];
        const progressFill = document.getElementById("enquiry-progress-fill");
        const stepLabel = document.getElementById("enquiry-step-label");
        const progressPercent = document.getElementById("enquiry-progress-percent");
        const progressSteps = [...contactForm.querySelectorAll("[data-progress-step]")];
        const backButton = document.getElementById("enquiry-back");
        const status = document.getElementById("contact-form-status");
        const email = document.getElementById("enquiry-email");
        const emailError = document.getElementById("enquiry-email-error");
        const details = document.getElementById("enquiry-details");
        const answers = { need: "", size: "" };
        let currentStep = 0;
        const renderStep = (index) => {
            currentStep = Math.max(0, Math.min(steps.length - 1, index));
            steps.forEach((step, i) => {
                step.hidden = i !== currentStep;
                step.classList.remove("is-active");
                if (i === currentStep) {
                    void step.offsetWidth;
                    step.classList.add("is-active");
                }
            });
            progressSteps.forEach((step, i) => {
                step.classList.toggle("is-complete", i < currentStep);
                step.classList.toggle("is-current", i === currentStep);
            });
            const percent = Math.round(((currentStep + 1) / steps.length) * 100);
            progressFill.style.width = percent + "%";
            stepLabel.textContent = "STEP " + String(currentStep + 1).padStart(2, "0") + " / " + String(steps.length).padStart(2, "0");
            progressPercent.textContent = percent + "%";
            backButton.hidden = currentStep === 0;
            status.textContent = "";
            if (currentStep === 3) {
                document.getElementById("enquiry-review").textContent = answers.need + " · " + answers.size;
                window.setTimeout(() => email.focus(), 80);
            }
        };
        contactForm.querySelectorAll("[data-enquiry-choice]").forEach((button) => {
            button.addEventListener("click", () => {
                const value = button.dataset.enquiryChoice;
                if (currentStep === 0) answers.need = value;
                if (currentStep === 1) answers.size = value;
                renderStep(currentStep + 1);
            });
        });
        contactForm.querySelectorAll("[data-enquiry-next]").forEach((button) => button.addEventListener("click", () => renderStep(currentStep + 1)));
        contactForm.querySelectorAll("[data-enquiry-back]").forEach((button) => button.addEventListener("click", () => renderStep(currentStep - 1)));
        backButton.addEventListener("click", () => renderStep(currentStep - 1));
        const emailHint = document.getElementById("enquiry-email-hint");
        const validateEmail = (showEmpty = false) => {
            const value = email.value.trim();
            const valid = value.length > 0 && email.validity.valid;
            const invalid = value.length > 0 && !email.validity.valid;
            email.classList.toggle("is-valid", valid);
            email.classList.toggle("is-invalid", invalid || (showEmpty && !value));
            email.setAttribute("aria-invalid", String(invalid || (showEmpty && !value)));
            emailError.textContent = showEmpty && !value ? "Please enter your email address." : "";
            if (emailHint) emailHint.textContent = valid
                ? "Email looks good."
                : invalid ? "Check the address format, then try again."
                : "Enter a valid email address to continue.";
            return valid;
        };
        email.addEventListener("input", () => validateEmail(false));
        email.addEventListener("blur", () => validateEmail(false));
        contactForm.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!validateEmail(true)) {
                email.focus();
                return;
            }
            const subject = "Project enquiry: " + answers.need;
            const body = [
                "Project type: " + answers.need,
                "Project size: " + answers.size,
                "Reply to: " + email.value.trim(),
                "",
                "Project details:",
                details.value.trim() || "Not provided"
            ].join("\n");
            const mailto = "mailto:quehole13@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
            status.textContent = "Opening your email application. Review the draft and press Send to contact me.";
            window.location.href = mailto;
        });
        renderStep(0);
    }

/* ------------------------------
   Interactive terminal
------------------------------ */

});


/* ------------------------------
   Quefolio Scatter Type typography
------------------------------ */
(() => {
    const initScatterType = () => {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

        const headings = [...document.querySelectorAll(
            "main h1:not(.sr-only):not(.error-minimal-code), main h2"
        )].filter((heading) => {
            if (!heading.textContent.trim() || heading.dataset.qfScatterReady === "true") return false;
            return !heading.closest(
                "footer, nav, aside, .sidebar, .mobile-menu, #command-palette, #case-study-modal, #project-terminal, [hidden], [aria-hidden='true'], [data-no-scatter]"
            );
        });

        const targets = [];
        headings.forEach((heading) => {
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                    if (node.parentElement?.closest("a, button, code, kbd, script, style, svg, [data-no-scatter]")) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            });

            const textNodes = [];
            while (walker.nextNode()) textNodes.push(walker.currentNode);
            const letters = [];

            textNodes.forEach((node) => {
                const fragment = document.createDocumentFragment();
                const pieces = node.nodeValue.match(/\s+|[^\s]+/g) || [];
                pieces.forEach((piece) => {
                    if (/^\s+$/.test(piece)) {
                        fragment.appendChild(document.createTextNode(piece));
                        return;
                    }

                    const word = document.createElement("span");
                    word.className = "qf-scatter-word";
                    [...piece].forEach((character) => {
                        const letter = document.createElement("span");
                        letter.className = "qf-scatter-letter";
                        letter.textContent = character;
                        letter.style.setProperty("--qf-scatter-index", String(letters.length));
                        word.appendChild(letter);
                        letters.push(letter);
                    });
                    fragment.appendChild(word);
                });
                node.replaceWith(fragment);
            });

            if (!letters.length) return;
            heading.dataset.qfScatterReady = "true";
            heading.classList.add("qf-scatter-heading");
            targets.push({ heading, letters });
        });

        if (!targets.length) return;

        const clamp = (value) => Math.max(0, Math.min(1, value));
        let frame = 0;
        const update = () => {
            frame = 0;
            const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
            const start = viewportHeight * 0.86;
            const finish = viewportHeight * 0.48;
            const travel = Math.max(1, start - finish);

            targets.forEach(({ heading, letters }) => {
                const progress = clamp((start - heading.getBoundingClientRect().top) / travel);
                const spread = 1 - progress;
                letters.forEach((letter, index) => {
                    const direction = index % 2 === 0 ? -1 : 1;
                    const horizontal = direction * (10 + (index % 4) * 2.5) * spread;
                    const vertical = direction * (11 + (index % 3) * 2) * spread;
                    const rotation = direction * (1.5 + (index % 3) * .35) * spread;
                    letter.style.transform = "translate3d(" + horizontal.toFixed(2) + "px," +
                        vertical.toFixed(2) + "px,0) rotate(" + rotation.toFixed(2) + "deg)";
                    letter.style.opacity = String(.68 + progress * .32);
                    letter.style.filter = "blur(" + (spread * 1.25).toFixed(2) + "px)";
                });
            });
        };

        const scheduleUpdate = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };
        window.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("resize", scheduleUpdate, { passive: true });
        window.addEventListener("pageshow", scheduleUpdate, { passive: true });
        const playHeroEntrance = () => {
            if (window.scrollY > 40 || typeof Element.prototype.animate !== "function") return;
            const heroHeading = targets.find(({ heading }) => heading.matches(".hero .hero-statement"));
            if (!heroHeading) return;

            heroHeading.letters.forEach((letter, index) => {
                const direction = index % 2 === 0 ? -1 : 1;
                const x = direction * (18 + (index % 4) * 3);
                const y = direction * (17 + (index % 3) * 3);
                const rotation = direction * (3 + (index % 3) * .6);

                letter.animate([
                    {
                        opacity: 0,
                        filter: "blur(4px)",
                        transform: "translate3d(" + x + "px," + y + "px,0) rotate(" + rotation + "deg) scale(.96)"
                    },
                    {
                        opacity: 1,
                        filter: "blur(0px)",
                        transform: "translate3d(0,0,0) rotate(0deg) scale(1)"
                    }
                ], {
                    duration: 820,
                    delay: index * 14,
                    easing: "cubic-bezier(.16,1,.3,1)",
                    fill: "none"
                });
            });
        };

        scheduleUpdate();
        playHeroEntrance();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initScatterType, { once: true });
    } else {
        initScatterType();
    }
})();
