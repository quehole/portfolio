(() => {
    const portrait = document.querySelector("[data-helmet-reveal]");
    if (!portrait) return;

    const portraitSource = portrait.querySelector(".hero-portrait-source");
    const helmetSource = portrait.querySelector(".hero-helmet-source");
    const baseCanvas = portrait.querySelector(".hero-portrait-base");
    const shellCanvas = portrait.querySelector(".hero-portrait-shell");
    const visorCanvas = portrait.querySelector(".hero-portrait-visor");
    const revealCanvas = portrait.querySelector(".hero-portrait-reveal");
    if (!portraitSource || !helmetSource || !baseCanvas || !shellCanvas || !visorCanvas || !revealCanvas) return;

    const baseCtx = baseCanvas.getContext("2d", { alpha: true });
    const shellCtx = shellCanvas.getContext("2d", { alpha: true });
    const visorCtx = visorCanvas.getContext("2d", { alpha: true });
    const revealCtx = revealCanvas.getContext("2d", { alpha: true });
    const maskCanvas = document.createElement("canvas");
    const maskCtx = maskCanvas.getContext("2d", { alpha: true });
    const softMaskCanvas = document.createElement("canvas");
    const softMaskCtx = softMaskCanvas.getContext("2d", { alpha: true });
    if (!baseCtx || !shellCtx || !visorCtx || !revealCtx || !maskCtx || !softMaskCtx) return;

    const mobileQuery = window.matchMedia("(max-width: 850px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const trailLife = reducedMotionQuery.matches ? 0 : 720;
    const points = [];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let pixelWidth = 0;
    let pixelHeight = 0;
    let mobile = mobileQuery.matches;
    let portraitReady = false;
    let helmetReady = false;
    let pointerActive = false;
    let pointer = null;
    let lastPoint = null;
    let touchPointerId = null;
    let frameId = 0;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const drawCover = (context, image, w, h) => {
        const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        context.drawImage(image, (w - drawWidth) / 2, (h - drawHeight) / 2, drawWidth, drawHeight);
    };

    const removeEdgeBackground = (context, w, h) => {
        let frame;
        try {
            frame = context.getImageData(0, 0, w, h);
        } catch {
            return;
        }

        const pixels = frame.data;
        const count = w * h;
        const candidate = new Uint8Array(count);
        const background = new Uint8Array(count);
        const queue = new Uint32Array(count);
        const samples = [
            [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
            [Math.floor(w * .5), 0], [Math.floor(w * .5), h - 1]
        ];

        let red = 0, green = 0, blue = 0;
        for (const [x, y] of samples) {
            const i = (y * w + x) * 4;
            red += pixels[i];
            green += pixels[i + 1];
            blue += pixels[i + 2];
        }

        red /= samples.length;
        green /= samples.length;
        blue /= samples.length;
        const backgroundLuma = (red + green + blue) / 3;
        if (backgroundLuma < 178) return;

        for (let i = 0, p = 0; i < count; i++, p += 4) {
            if (pixels[p + 3] === 0) continue;
            const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
            const luma = (r + g + b) / 3;
            const distance = Math.abs(r - red) + Math.abs(g - green) + Math.abs(b - blue);
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma > Math.max(170, backgroundLuma - 72) && distance < 150 && spread < 62) candidate[i] = 1;
        }

        let read = 0, write = 0;
        const enqueue = (index) => {
            if (index < 0 || index >= count || background[index] || !candidate[index]) return;
            background[index] = 1;
            queue[write++] = index;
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

        for (let i = 0, p = 0; i < count; i++, p += 4) {
            if (background[i]) {
                pixels[p + 3] = 0;
                continue;
            }

            const x = i % w;
            const y = (i - x) / w;
            const edge =
                (x > 0 && background[i - 1]) ||
                (x + 1 < w && background[i + 1]) ||
                (y > 0 && background[i - w]) ||
                (y + 1 < h && background[i + w]);

            if (edge && pixels[p + 3] > 0) {
                const alpha = .68;
                pixels[p] = clamp((pixels[p] - red * (1 - alpha)) / alpha, 0, 255);
                pixels[p + 1] = clamp((pixels[p + 1] - green * (1 - alpha)) / alpha, 0, 255);
                pixels[p + 2] = clamp((pixels[p + 2] - blue * (1 - alpha)) / alpha, 0, 255);
                pixels[p + 3] = Math.min(pixels[p + 3], 174);
            }
        }

        context.putImageData(frame, 0, 0);
    };

    const traceOpening = (context, w, h) => {
        context.beginPath();
        context.moveTo(w * .285, h * .405);
        context.bezierCurveTo(w * .225, h * .425, w * .215, h * .535, w * .245, h * .655);
        context.bezierCurveTo(w * .265, h * .735, w * .345, h * .805, w * .435, h * .817);
        context.bezierCurveTo(w * .475, h * .823, w * .525, h * .823, w * .565, h * .817);
        context.bezierCurveTo(w * .655, h * .805, w * .735, h * .735, w * .755, h * .655);
        context.bezierCurveTo(w * .785, h * .535, w * .775, h * .425, w * .715, h * .405);
        context.bezierCurveTo(w * .615, h * .382, w * .385, h * .382, w * .285, h * .405);
        context.closePath();
    };

    const updateModeState = () => {
        portrait.classList.toggle("is-mobile-ready", mobile && portraitReady && helmetReady);
        portrait.classList.toggle("is-desktop-ready", !mobile && portraitReady && helmetReady);
    };

    const buildPortrait = () => {
        if (!portraitSource.complete || !portraitSource.naturalWidth || !pixelWidth) return;
        baseCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        drawCover(baseCtx, portraitSource, pixelWidth, pixelHeight);
        removeEdgeBackground(baseCtx, pixelWidth, pixelHeight);
        portraitReady = true;
        updateModeState();
    };

    const buildHelmet = () => {
        if (!helmetSource.complete || !helmetSource.naturalWidth || !pixelWidth) return;
        shellCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        drawCover(shellCtx, helmetSource, pixelWidth, pixelHeight);
        removeEdgeBackground(shellCtx, pixelWidth, pixelHeight);

        shellCtx.save();
        shellCtx.globalCompositeOperation = "destination-out";
        traceOpening(shellCtx, pixelWidth, pixelHeight);
        shellCtx.fill();
        shellCtx.restore();

        helmetReady = true;
        updateModeState();
        scheduleRender();
    };

    const resize = () => {
        const rect = portrait.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        width = rect.width;
        height = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const nextWidth = Math.round(width * dpr);
        const nextHeight = Math.round(height * dpr);
        const changed = nextWidth !== pixelWidth || nextHeight !== pixelHeight;

        if (changed) {
            pixelWidth = nextWidth;
            pixelHeight = nextHeight;
            for (const canvas of [baseCanvas, shellCanvas, visorCanvas, revealCanvas, maskCanvas, softMaskCanvas]) {
                canvas.width = pixelWidth;
                canvas.height = pixelHeight;
            }
            portraitReady = false;
            helmetReady = false;
            points.length = 0;
        }

        if (!portraitReady && portraitSource.complete && portraitSource.naturalWidth) buildPortrait();
        if (!helmetReady && helmetSource.complete && helmetSource.naturalWidth) buildHelmet();
        updateModeState();
    };

    const addPoint = (x, y, time) => {
        points.push({ x: x * dpr, y: y * dpr, time });
        if (points.length > 110) points.splice(0, points.length - 110);
    };

    const addSegment = (x, y) => {
        const now = performance.now();
        if (!lastPoint) {
            addPoint(x, y, now);
            lastPoint = { x, y };
            return;
        }

        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const distance = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(distance / 7));
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            addPoint(lastPoint.x + dx * t, lastPoint.y + dy * t, now);
        }
        lastPoint = { x, y };
    };

    const drawOrganicBrush = (x, y, angle, time) => {
        const vertices = [];
        const count = 48;
        const phase = time * .0014;

        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const wave = 1 + .055 * Math.sin(a * 3 + phase) + .028 * Math.cos(a * 5 - phase);
            const rx = 70 * dpr * wave;
            const ry = 57 * dpr * (1 + .045 * Math.sin(a * 2 - phase));
            const px = Math.cos(a) * rx;
            const py = Math.sin(a) * ry;
            vertices.push({
                x: x + px * Math.cos(angle) - py * Math.sin(angle),
                y: y + px * Math.sin(angle) + py * Math.cos(angle)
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

    const buildSoftMask = (now) => {
        maskCtx.clearRect(0, 0, pixelWidth, pixelHeight);

        for (let i = points.length - 1; i >= 0; i--) {
            if (now - points[i].time > trailLife) points.splice(i, 1);
        }

        if (points.length > 1 && trailLife > 0) {
            const newest = points[points.length - 1];
            const fade = Math.pow(clamp(1 - (now - newest.time) / trailLife, 0, 1), .72);
            maskCtx.save();
            maskCtx.globalAlpha = .7 * fade;
            maskCtx.strokeStyle = "#fff";
            maskCtx.lineWidth = 78 * dpr;
            maskCtx.lineCap = "round";
            maskCtx.lineJoin = "round";
            maskCtx.beginPath();
            maskCtx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length - 1; i++) {
                const a = points[i];
                const b = points[i + 1];
                maskCtx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
            }
            const last = points[points.length - 1];
            maskCtx.lineTo(last.x, last.y);
            maskCtx.stroke();
            maskCtx.restore();
        }

        if (pointerActive && pointer) {
            maskCtx.save();
            maskCtx.fillStyle = "#fff";
            drawOrganicBrush(pointer.x * dpr, pointer.y * dpr, pointer.angle, now);
            maskCtx.restore();
        } else if (points.length === 1 && trailLife > 0) {
            const last = points[0];
            const fade = Math.pow(clamp(1 - (now - last.time) / trailLife, 0, 1), .82);
            if (fade > 0) {
                maskCtx.save();
                maskCtx.globalAlpha = fade;
                maskCtx.fillStyle = "#fff";
                drawOrganicBrush(last.x, last.y, 0, now);
                maskCtx.restore();
            }
        }

        softMaskCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        softMaskCtx.save();
        softMaskCtx.filter = "blur(" + (7 * dpr) + "px)";
        softMaskCtx.drawImage(maskCanvas, 0, 0);
        softMaskCtx.restore();
    };

    const drawMobileVisor = () => {
        visorCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        visorCtx.save();
        traceOpening(visorCtx, pixelWidth, pixelHeight);
        visorCtx.clip();

        const gradient = visorCtx.createLinearGradient(0, pixelHeight * .39, 0, pixelHeight * .83);
        gradient.addColorStop(0, "rgba(3, 7, 13, .985)");
        gradient.addColorStop(.52, "rgba(5, 10, 18, .995)");
        gradient.addColorStop(1, "rgba(12, 18, 29, .995)");
        visorCtx.fillStyle = gradient;
        visorCtx.fillRect(0, pixelHeight * .37, pixelWidth, pixelHeight * .49);

        const reflection = visorCtx.createLinearGradient(0, pixelHeight * .42, pixelWidth, pixelHeight * .58);
        reflection.addColorStop(0, "rgba(255,255,255,0)");
        reflection.addColorStop(.32, "rgba(244,237,224,.075)");
        reflection.addColorStop(.68, "rgba(255,107,91,.055)");
        reflection.addColorStop(1, "rgba(255,255,255,0)");
        visorCtx.strokeStyle = reflection;
        visorCtx.lineWidth = Math.max(1, dpr * 1.5);
        visorCtx.beginPath();
        visorCtx.moveTo(pixelWidth * .27, pixelHeight * .48);
        visorCtx.quadraticCurveTo(pixelWidth * .5, pixelHeight * .44, pixelWidth * .73, pixelHeight * .48);
        visorCtx.stroke();
        visorCtx.restore();

        visorCtx.globalCompositeOperation = "destination-out";
        visorCtx.drawImage(softMaskCanvas, 0, 0);
        visorCtx.globalCompositeOperation = "source-over";
    };

    const render = (now) => {
        frameId = 0;
        if (!portraitReady || !helmetReady || !pixelWidth || !pixelHeight) return;
        buildSoftMask(now);

        if (mobile) {
            drawMobileVisor();
            revealCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        } else {
            revealCtx.clearRect(0, 0, pixelWidth, pixelHeight);
            revealCtx.drawImage(shellCanvas, 0, 0);
            revealCtx.globalCompositeOperation = "destination-in";
            revealCtx.drawImage(softMaskCanvas, 0, 0);
            revealCtx.globalCompositeOperation = "source-over";
            visorCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        }

        if (!pointerActive && points.length && trailLife) scheduleRender();
    };

    function scheduleRender() {
        if (!frameId) frameId = requestAnimationFrame(render);
    }

    const localPoint = (event) => {
        const rect = portrait.getBoundingClientRect();
        return {
            x: clamp(event.clientX - rect.left, 0, rect.width),
            y: clamp(event.clientY - rect.top, 0, rect.height)
        };
    };

    const updatePointer = (event) => {
        const local = localPoint(event);
        const previous = pointer;
        const dx = previous ? local.x - previous.x : 0;
        const dy = previous ? local.y - previous.y : 0;
        pointer = {
            ...local,
            angle: Math.hypot(dx, dy) > .5 ? Math.atan2(dy, dx) : (previous?.angle || 0)
        };
        addSegment(local.x, local.y);
        scheduleRender();
    };

    portrait.addEventListener("pointerenter", (event) => {
        if (mobile || event.pointerType !== "mouse") return;
        pointerActive = true;
        pointer = null;
        lastPoint = null;
        updatePointer(event);
    }, { passive: true });

    portrait.addEventListener("pointermove", (event) => {
        if (mobile) {
            if (event.pointerType !== "touch" || touchPointerId !== event.pointerId) return;
        } else if (event.pointerType !== "mouse" || !pointerActive) {
            return;
        }
        updatePointer(event);
    }, { passive: true });

    portrait.addEventListener("pointerdown", (event) => {
        if (!mobile || (event.pointerType !== "touch" && event.pointerType !== "pen")) return;
        touchPointerId = event.pointerId;
        pointerActive = true;
        pointer = null;
        lastPoint = null;
        points.length = 0;
        updatePointer(event);
    }, { passive: true });

    const stopPointer = (event) => {
        if (event.pointerType === "touch" || event.pointerType === "pen") {
            if (touchPointerId !== event.pointerId) return;
            touchPointerId = null;
        }
        pointerActive = false;
        pointer = null;
        lastPoint = null;
        scheduleRender();
    };

    portrait.addEventListener("pointerup", stopPointer, { passive: true });
    portrait.addEventListener("pointercancel", stopPointer, { passive: true });
    portrait.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "mouse") return;
        pointerActive = false;
        pointer = null;
        lastPoint = null;
        scheduleRender();
    }, { passive: true });

    const handleViewportChange = () => {
        const nextMobile = mobileQuery.matches;
        if (nextMobile === mobile) return;
        mobile = nextMobile;
        points.length = 0;
        pointer = null;
        pointerActive = false;
        touchPointerId = null;
        lastPoint = null;
        updateModeState();
        scheduleRender();
    };

    if (typeof mobileQuery.addEventListener === "function") mobileQuery.addEventListener("change", handleViewportChange);
    else mobileQuery.addListener(handleViewportChange);

    const onImageReady = () => resize();
    const onImageError = () => portrait.classList.add("is-helmet-unavailable");
    portraitSource.addEventListener("load", onImageReady);
    helmetSource.addEventListener("load", onImageReady);
    portraitSource.addEventListener("error", onImageError);
    helmetSource.addEventListener("error", onImageError);

    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(portrait);
    else window.addEventListener("resize", resize, { passive: true });

    resize();
})();
