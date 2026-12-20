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
        if (meta) meta.setAttribute("content", light ? "#f3f3f0" : "#080808");
    };

    const applyTheme = (light, event) => {
        const x = event?.clientX ?? window.innerWidth / 2;
        const y = event?.clientY ?? 28;
        root.style.setProperty("--theme-x", `${x}px`);
        root.style.setProperty("--theme-y", `${y}px`);

        const commitTheme = () => {
            root.classList.toggle("light-theme", light);
            document.body.classList.toggle("light-theme", light);
            try { localStorage.setItem("portfolio-theme", light ? "light" : "dark"); } catch {}
            syncThemeUI();
        };

        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (!reduceMotion && typeof document.startViewTransition === "function") {
            root.classList.add("theme-transition");
            document.body.classList.add("theme-transition");
            const transition = document.startViewTransition(commitTheme);
            const clearTransitionClass = () => {
                root.classList.remove("theme-transition");
                document.body.classList.remove("theme-transition");
            };
            transition.finished.then(clearTransitionClass, clearTransitionClass);
        } else if (!reduceMotion) {
            root.classList.add("theme-transition");
            document.body.classList.add("theme-transition");
            void root.offsetWidth;
            commitTheme();
            setTimeout(() => {
                root.classList.remove("theme-transition");
                document.body.classList.remove("theme-transition");
            }, 850);
        } else {
            commitTheme();
        }

        [themeButton, mobileThemeButton].forEach((button) => {
            if (!button) return;
            button.classList.remove("is-animating");
            void button.offsetWidth;
            button.classList.add("is-animating");
            setTimeout(() => button.classList.remove("is-animating"), 600);
        });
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
       Cursor + liquid interaction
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

    const updateClock = () => {
        const now = new Date();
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

    if (presenceName || presenceStatus || spotifySong || systemDiscordStatus) {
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
            if (spotifySong) {
                spotifySong.textContent = state === "connecting" ? "Checking for shared listening activity…" :
                    state === "offline" ? "No listening activity shared." : "Listening activity unavailable right now.";
            }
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
            if (presenceStatus) presenceStatus.textContent = [custom?.state, activityLabel, !custom?.state && !activityLabel ? statusLabel : ""].filter(Boolean).join(" · ");
            window.dispatchEvent(new CustomEvent("portfolio:discord", { detail: status }));

            const spotify = data.spotify;
            const listening = data.listening_to_spotify === true && spotify;
            if (spotifySong) spotifySong.textContent = listening ? (spotify.song || spotify.track || "Unknown track") :
                status === "offline" ? "Discord is offline" : "Not listening right now";
            if (spotifyArtist) spotifyArtist.textContent = listening && spotify.artist ? `by ${spotify.artist}` : "";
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
            socket?.close(1000, "Page hidden");
        });
        window.addEventListener("pageshow", (event) => {
            if (!event.persisted) return;
            intentionalClose = false;
            connectLanyard();
        });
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

    const loadAnalytics = () => {
        if (document.querySelector('script[data-quefolio-analytics]')) return;
        const analytics = document.createElement("script");
        analytics.defer = true;
        analytics.src = "/_vercel/insights/script.js";
        analytics.dataset.quefolioAnalytics = "true";
        document.head.append(analytics);
    };

    let analyticsConsent = null;
    try { analyticsConsent = localStorage.getItem("quefolio-analytics-consent"); } catch {}
    if (analyticsConsent === "accepted") {
        loadAnalytics();
    } else if (analyticsConsent !== "declined" && !document.getElementById("privacy-consent")) {
        const consent = document.createElement("aside");
        consent.id = "privacy-consent";
        consent.className = "privacy-consent";
        consent.setAttribute("role", "dialog");
        consent.setAttribute("aria-label", "Analytics preferences");
        consent.innerHTML = '<div class="privacy-consent-copy"><strong>Privacy preferences</strong><p>Quefolio can use privacy-friendly Vercel Web Analytics to understand visits. Analytics is optional and will only load if you allow it. Theme preferences are stored locally. <a href="/privacy">Read the privacy policy</a>.</p></div><div class="privacy-consent-actions"><button type="button" data-analytics-choice="declined" class="consent-secondary">Decline</button><button type="button" data-analytics-choice="accepted" class="consent-primary">Allow analytics</button></div>';
        document.body.append(consent);
        consent.querySelectorAll("[data-analytics-choice]").forEach((button) => {
            button.addEventListener("click", () => {
                const choice = button.dataset.analyticsChoice;
                try { localStorage.setItem("quefolio-analytics-consent", choice); } catch {}
                consent.remove();
                if (choice === "accepted") loadAnalytics();
            });
        });
    }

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
