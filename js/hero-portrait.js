(() => {
    const portrait = document.querySelector("[data-helmet-reveal]");
    if (!portrait) return;

    const baseImage = portrait.querySelector(".hero-portrait-base");
    const cutoutCanvas = portrait.querySelector(".hero-portrait-cutout");
    const revealCanvas = portrait.querySelector(".hero-portrait-reveal");
    const cutoutCtx = cutoutCanvas?.getContext("2d", { alpha: true });
    const revealCtx = revealCanvas?.getContext("2d", { alpha: true });
    if (!baseImage || !cutoutCanvas || !revealCanvas || !cutoutCtx || !revealCtx) return;

    const maskCanvas = document.createElement("canvas");
    const maskCtx = maskCanvas.getContext("2d", { alpha: true });
    const softMaskCanvas = document.createElement("canvas");
    const softMaskCtx = softMaskCanvas.getContext("2d", { alpha: true });
    const helmetCanvas = document.createElement("canvas");
    const helmetCtx = helmetCanvas.getContext("2d", { alpha: true });
    if (!maskCtx || !softMaskCtx || !helmetCtx) return;

    const helmet = new Image();
    helmet.decoding = "async";
    helmet.src = portrait.dataset.helmetSrc;

    const mobileQuery = window.matchMedia("(max-width: 850px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const life = 820;
    const points = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let lastPoint = null;
    let pointer = null;
    let pointerActive = false;
    let touchPointer = null;
    let isMobile = mobileQuery.matches;
    let helmetReady = false;
    let portraitReady = false;
    let pixelWidth = 0;
    let pixelHeight = 0;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const removeLightBackground = (context, w, h) => {
        if (!w || !h) return;
        let imageData;
        try {
            imageData = context.getImageData(0, 0, w, h);
        } catch {
            return;
        }

        const pixels = imageData.data;
        const total = w * h;
        const candidate = new Uint8Array(total);
        const background = new Uint8Array(total);
        const queue = new Uint32Array(total);
        const corners = [
            [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
            [Math.floor(w / 2), 0], [Math.floor(w / 2), h - 1]
        ];
        let bgR = 0, bgG = 0, bgB = 0;
        for (const [x, y] of corners) {
            const p = (y * w + x) * 4;
            bgR += pixels[p]; bgG += pixels[p + 1]; bgB += pixels[p + 2];
        }
        bgR /= corners.length; bgG /= corners.length; bgB /= corners.length;
        const bgLuma = (bgR + bgG + bgB) / 3;
        if (bgLuma < 185) return;

        for (let i = 0, p = 0; i < total; i++, p += 4) {
            const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
            const luma = (r + g + b) / 3;
            const colourDistance = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
            const channelSpread = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma > Math.max(205, bgLuma - 35) && colourDistance < 66 && channelSpread < 45) {
                candidate[i] = 1;
            }
        }

        let read = 0;
        let write = 0;
        const enqueue = (index) => {
            if (candidate[index] && !background[index]) {
                background[index] = 1;
                queue[write++] = index;
            }
        };

        for (let x = 0; x < w; x++) {
            enqueue(x);
            enqueue((h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
            enqueue(y * w);
            enqueue(y * w + w - 1);
        }

        while (read < write) {
            const index = queue[read++];
            const x = index % w;
            const y = (index - x) / w;
            if (x > 0) enqueue(index - 1);
            if (x + 1 < w) enqueue(index + 1);
            if (y > 0) enqueue(index - w);
            if (y + 1 < h) enqueue(index + w);
        }

        for (let i = 0, p = 0; i < total; i++, p += 4) {
            if (background[i]) {
                pixels[p + 3] = 0;
                continue;
            }

            const x = i % w;
            const y = (i - x) / w;
            const touchesBackground =
                (x > 0 && background[i - 1]) ||
                (x + 1 < w && background[i + 1]) ||
                (y > 0 && background[i - w]) ||
                (y + 1 < h && background[i + w]);
            if (touchesBackground) {
                const luma = (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3;
                if (luma > 170) {
                    const alpha = 0.72;
                    pixels[p] = clamp((pixels[p] - bgR * (1 - alpha)) / alpha, 0, 255);
                    pixels[p + 1] = clamp((pixels[p + 1] - bgG * (1 - alpha)) / alpha, 0, 255);
                    pixels[p + 2] = clamp((pixels[p + 2] - bgB * (1 - alpha)) / alpha, 0, 255);
                    pixels[p + 3] = Math.min(pixels[p + 3], 184);
                }
            }
        }

        context.putImageData(imageData, 0, 0);
    };

    const updateMobileReadyState = () => {
        portrait.classList.toggle("is-mobile-helmet", isMobile);
        portrait.classList.toggle("is-mobile-ready", isMobile && portraitReady && helmetReady);
    };

    const buildPortraitCutout = () => {
        if (!baseImage.complete || !baseImage.naturalWidth || !cutoutCanvas.width) return;
        cutoutCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        cutoutCtx.drawImage(baseImage, 0, 0, pixelWidth, pixelHeight);
        removeLightBackground(cutoutCtx, pixelWidth, pixelHeight);
        portrait.classList.add("is-cutout");
        cutoutCanvas.classList.add("is-ready");
        portraitReady = true;
        updateMobileReadyState();
    };

    const traceVisor = (context, w, h) => {
        context.beginPath();
        context.moveTo(w * 0.29, h * 0.34);
        context.bezierCurveTo(w * 0.32, h * 0.30, w * 0.41, h * 0.29, w * 0.50, h * 0.29);
        context.bezierCurveTo(w * 0.60, h * 0.29, w * 0.68, h * 0.30, w * 0.71, h * 0.34);
        context.bezierCurveTo(w * 0.75, h * 0.42, w * 0.75, h * 0.55, w * 0.70, h * 0.62);
        context.bezierCurveTo(w * 0.65, h * 0.69, w * 0.59, h * 0.71, w * 0.50, h * 0.72);
        context.bezierCurveTo(w * 0.41, h * 0.71, w * 0.35, h * 0.69, w * 0.30, h * 0.62);
        context.bezierCurveTo(w * 0.25, h * 0.55, w * 0.25, h * 0.42, w * 0.29, h * 0.34);
        context.closePath();
    };

    const prepareHelmet = () => {
        if (!helmet.complete || !helmet.naturalWidth || !helmetCanvas.width) return;
        const w = pixelWidth;
        const h = pixelHeight;
        helmetCtx.clearRect(0, 0, w, h);
        helmetCtx.drawImage(helmet, 0, 0, w, h);
        removeLightBackground(helmetCtx, w, h);

        // The helmet is a closed visor, not an empty frame. This keeps the face concealed on mobile.
        helmetCtx.save();
        traceVisor(helmetCtx, w, h);
        helmetCtx.clip();
        const visorGradient = helmetCtx.createLinearGradient(0, h * 0.29, 0, h * 0.72);
        visorGradient.addColorStop(0, "rgba(24,29,36,0.985)");
        visorGradient.addColorStop(0.45, "rgba(8,11,15,0.99)");
        visorGradient.addColorStop(1, "rgba(2,3,5,0.995)");
        helmetCtx.fillStyle = visorGradient;
        helmetCtx.fillRect(w * 0.23, h * 0.27, w * 0.54, h * 0.48);

        const leftReflection = helmetCtx.createLinearGradient(w * 0.25, 0, w * 0.39, 0);
        leftReflection.addColorStop(0, "rgba(255,255,255,0.02)");
        leftReflection.addColorStop(0.45, "rgba(220,232,245,0.16)");
        leftReflection.addColorStop(1, "rgba(255,255,255,0)");
        helmetCtx.fillStyle = leftReflection;
        helmetCtx.fillRect(w * 0.25, h * 0.30, w * 0.16, h * 0.42);

        const rightReflection = helmetCtx.createLinearGradient(w * 0.67, 0, w * 0.75, 0);
        rightReflection.addColorStop(0, "rgba(255,255,255,0)");
        rightReflection.addColorStop(0.65, "rgba(220,232,245,0.08)");
        rightReflection.addColorStop(1, "rgba(255,255,255,0.015)");
        helmetCtx.fillStyle = rightReflection;
        helmetCtx.fillRect(w * 0.66, h * 0.32, w * 0.10, h * 0.34);
        helmetCtx.restore();

        helmetCtx.save();
        traceVisor(helmetCtx, w, h);
        helmetCtx.strokeStyle = "rgba(205,215,227,0.36)";
        helmetCtx.lineWidth = Math.max(1, dpr * 1.15);
        helmetCtx.stroke();
        helmetCtx.restore();

        helmetReady = true;
        updateMobileReadyState();
        requestRender();
    };

    const resize = () => {
        const rect = portrait.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        width = rect.width;
        height = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const nextWidth = Math.round(width * dpr);
        const nextHeight = Math.round(height * dpr);
        const dimensionsChanged = nextWidth !== pixelWidth || nextHeight !== pixelHeight;
        if (dimensionsChanged) {
            pixelWidth = nextWidth;
            pixelHeight = nextHeight;
            cutoutCanvas.width = pixelWidth;
            cutoutCanvas.height = pixelHeight;
            revealCanvas.width = pixelWidth;
            revealCanvas.height = pixelHeight;
            maskCanvas.width = pixelWidth;
            maskCanvas.height = pixelHeight;
            softMaskCanvas.width = pixelWidth;
            softMaskCanvas.height = pixelHeight;
            helmetCanvas.width = pixelWidth;
            helmetCanvas.height = pixelHeight;
            portraitReady = false;
            helmetReady = false;
        }

        if (!portraitReady && baseImage.complete && baseImage.naturalWidth) buildPortraitCutout();
        if (!helmetReady && helmet.complete && helmet.naturalWidth) prepareHelmet();
    };

    const addPoint = (x, y, born = performance.now()) => {
        points.push({ x: x * dpr, y: y * dpr, born });
        if (points.length > 90) points.splice(0, points.length - 90);
    };

    const addSegment = (x, y) => {
        if (!lastPoint) {
            addPoint(x, y);
            lastPoint = { x, y };
            requestRender();
            return;
        }

        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const distance = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(distance / 8));
        const now = performance.now();
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            addPoint(lastPoint.x + dx * t, lastPoint.y + dy * t, now);
        }
        lastPoint = { x, y };
        requestRender();
    };

    const drawOrganicBlob = (x, y, angle, now, radiusX, radiusY) => {
        const vertices = [];
        const count = 48;
        const phase = now * 0.0022;
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const wave = 1 + 0.075 * Math.sin(a * 3 + phase) + 0.035 * Math.cos(a * 5 - phase * 0.8);
            const ex = Math.cos(a) * radiusX * wave;
            const ey = Math.sin(a) * radiusY * (1 + 0.06 * Math.sin(a * 2 - phase));
            vertices.push({
                x: x + ex * Math.cos(angle) - ey * Math.sin(angle),
                y: y + ex * Math.sin(angle) + ey * Math.cos(angle)
            });
        }

        maskCtx.beginPath();
        for (let i = 0; i < count; i++) {
            const current = vertices[i];
            const next = vertices[(i + 1) % count];
            const midX = (current.x + next.x) / 2;
            const midY = (current.y + next.y) / 2;
            if (i === 0) maskCtx.moveTo(midX, midY);
            maskCtx.quadraticCurveTo(current.x, current.y, midX, midY);
        }
        maskCtx.closePath();
        maskCtx.fill();
    };

    const drawLiquidMask = (now) => {
        maskCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        const active = [];
        for (let i = points.length - 1; i >= 0; i--) {
            const point = points[i];
            const age = now - point.born;
            if (age >= life) points.splice(i, 1);
            else active.unshift({ ...point, age });
        }

        if (active.length > 1) {
            const newestAge = active[active.length - 1].age;
            const tailFade = Math.pow(1 - newestAge / life, 0.7);
            maskCtx.save();
            maskCtx.globalAlpha = 0.56 * tailFade;
            maskCtx.strokeStyle = "#fff";
            maskCtx.lineWidth = 72 * dpr;
            maskCtx.lineCap = "round";
            maskCtx.lineJoin = "round";
            maskCtx.beginPath();
            maskCtx.moveTo(active[0].x, active[0].y);
            for (let i = 1; i < active.length - 1; i++) {
                const current = active[i];
                const next = active[i + 1];
                const midX = (current.x + next.x) * 0.5;
                const midY = (current.y + next.y) * 0.5;
                maskCtx.quadraticCurveTo(current.x, current.y, midX, midY);
            }
            const last = active[active.length - 1];
            maskCtx.lineTo(last.x, last.y);
            maskCtx.stroke();
            maskCtx.restore();
        }

        if (pointerActive && pointer) {
            const stretch = clamp(pointer.speed / 2.8, 0, 0.32);
            const radiusX = (76 + stretch * 28) * dpr;
            const radiusY = (62 - stretch * 7) * dpr;
            maskCtx.save();
            maskCtx.fillStyle = "#fff";
            drawOrganicBlob(pointer.x * dpr, pointer.y * dpr, pointer.angle, now, radiusX, radiusY);
            maskCtx.restore();
        } else if (active.length) {
            const last = active[active.length - 1];
            const ageFade = Math.pow(1 - last.age / life, 0.8);
            maskCtx.save();
            maskCtx.globalAlpha = ageFade;
            maskCtx.fillStyle = "#fff";
            drawOrganicBlob(last.x, last.y, 0, now, 60 * dpr, 48 * dpr);
            maskCtx.restore();
        }

        softMaskCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        softMaskCtx.save();
        softMaskCtx.filter = `blur(${7 * dpr}px)`;
        softMaskCtx.drawImage(maskCanvas, 0, 0);
        softMaskCtx.restore();
    };

    const render = (now) => {
        frame = 0;
        if (!pixelWidth || !pixelHeight || !helmetReady) return;
        drawLiquidMask(now);

        revealCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        revealCtx.globalCompositeOperation = "source-over";
        revealCtx.drawImage(helmetCanvas, 0, 0);
        revealCtx.globalCompositeOperation = isMobile ? "destination-out" : "destination-in";
        revealCtx.drawImage(softMaskCanvas, 0, 0);
        revealCtx.globalCompositeOperation = "source-over";

        if (pointerActive || points.length) requestRender();
    };

    function requestRender() {
        if (!frame) frame = requestAnimationFrame(render);
    }

    const getLocalPoint = (event) => {
        const rect = portrait.getBoundingClientRect();
        return {
            x: clamp(event.clientX - rect.left, 0, rect.width),
            y: clamp(event.clientY - rect.top, 0, rect.height)
        };
    };

    const updatePointer = (event) => {
        const local = getLocalPoint(event);
        const previous = pointer;
        const dx = previous ? local.x - previous.x : 0;
        const dy = previous ? local.y - previous.y : 0;
        const distance = Math.hypot(dx, dy);
        pointer = {
            ...local,
            angle: distance > 0.5 ? Math.atan2(dy, dx) : (previous?.angle || 0),
            speed: distance
        };
        addSegment(local.x, local.y);
        requestRender();
    };

    portrait.addEventListener("pointerenter", (event) => {
        if (isMobile || reducedMotionQuery.matches || event.pointerType !== "mouse") return;
        pointerActive = true;
        updatePointer(event);
    }, { passive: true });

    portrait.addEventListener("pointermove", (event) => {
        if (reducedMotionQuery.matches) return;
        if (event.pointerType === "touch") {
            if (touchPointer !== event.pointerId) return;
        } else if (event.pointerType !== "mouse" || isMobile) {
            return;
        }
        pointerActive = true;
        updatePointer(event);
    }, { passive: true });

    portrait.addEventListener("pointerdown", (event) => {
        if (reducedMotionQuery.matches || (event.pointerType !== "touch" && event.pointerType !== "pen")) return;
        touchPointer = event.pointerId;
        pointerActive = true;
        lastPoint = null;
        updatePointer(event);
    }, { passive: true });

    const endPointer = (event) => {
        if (touchPointer === event.pointerId) touchPointer = null;
        if (event.pointerType === "touch" || event.pointerType === "pen") pointerActive = false;
        if (event.pointerType === "mouse") pointerActive = false;
        lastPoint = null;
        requestRender();
    };
    portrait.addEventListener("pointerup", endPointer, { passive: true });
    portrait.addEventListener("pointercancel", endPointer, { passive: true });
    portrait.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse") pointerActive = false;
        lastPoint = null;
        requestRender();
    }, { passive: true });

    const onImageReady = () => resize();
    baseImage.addEventListener("load", onImageReady);
    helmet.addEventListener("load", () => {
        helmetReady = false;
        prepareHelmet();
    });
    helmet.addEventListener("error", () => {
        portrait.classList.add("helmet-unavailable");
        if (isMobile) {
            cutoutCanvas.style.opacity = "0";
            baseImage.style.opacity = "0";
        }
    });
    if (baseImage.complete && baseImage.naturalWidth) onImageReady();
    if (helmet.complete && helmet.naturalWidth) prepareHelmet();

    const onViewportModeChange = () => {
        const nextMobile = mobileQuery.matches;
        if (nextMobile === isMobile) return;
        isMobile = nextMobile;
        points.length = 0;
        pointerActive = false;
        touchPointer = null;
        lastPoint = null;
        pointer = null;
        portrait.classList.remove("is-mobile-ready");
        updateMobileReadyState();
        if (helmet.complete && helmet.naturalWidth) {
            helmetReady = false;
            prepareHelmet();
        }
        requestRender();
    };
    mobileQuery.addEventListener?.("change", onViewportModeChange);

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(portrait);
    } else {
        window.addEventListener("resize", resize, { passive: true });
    }
})();
