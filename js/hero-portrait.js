(() => {
    const portrait = document.querySelector("[data-helmet-reveal]");
    if (!portrait) return;

    const baseImage = portrait.querySelector(".hero-portrait-base");
    const cutoutCanvas = portrait.querySelector(".hero-portrait-cutout");
    const revealCanvas = portrait.querySelector(".hero-portrait-reveal");
    const cutoutCtx = cutoutCanvas?.getContext("2d", { alpha: true });
    const ctx = revealCanvas?.getContext("2d", { alpha: true });
    if (!baseImage || !cutoutCanvas || !revealCanvas || !cutoutCtx || !ctx) return;

    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d", { alpha: true });
    const helmetCanvas = document.createElement("canvas");
    const helmetCtx = helmetCanvas.getContext("2d", { alpha: true });
    if (!maskCtx || !helmetCtx) return;

    const helmet = new Image();
    helmet.decoding = "async";
    helmet.src = portrait.dataset.helmetSrc;

    const life = 1450;
    const points = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let lastPoint = null;
    let touchPointer = null;
    let currentPixelWidth = 0;
    let currentPixelHeight = 0;
    let helmetReady = false;
    const mobileQuery = window.matchMedia("(max-width: 760px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isMobile = mobileQuery.matches;

    const removeWhiteBackground = (context, w, h) => {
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

        for (let i = 0, p = 0; i < total; i++, p += 4) {
            const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
            if ((r + g + b) / 3 > 210 && Math.max(r, g, b) - Math.min(r, g, b) < 38) {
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
            if (touchesBackground && (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3 > 205) {
                pixels[p + 3] = Math.min(pixels[p + 3], 175);
            }
        }

        context.putImageData(imageData, 0, 0);
    };

    const buildPortraitCutout = () => {
        if (!baseImage.complete || !baseImage.naturalWidth || !cutoutCanvas.width) return;
        const w = cutoutCanvas.width;
        const h = cutoutCanvas.height;
        cutoutCtx.clearRect(0, 0, w, h);
        cutoutCtx.drawImage(baseImage, 0, 0, w, h);
        removeWhiteBackground(cutoutCtx, w, h);
        portrait.classList.add("is-cutout");
        cutoutCanvas.classList.add("is-ready");
    };

    const prepareHelmet = () => {
        if (!helmet.complete || !helmet.naturalWidth || !helmetCanvas.width) return;
        const w = helmetCanvas.width;
        const h = helmetCanvas.height;
        helmetCtx.clearRect(0, 0, w, h);
        helmetCtx.drawImage(helmet, 0, 0, w, h);
        removeWhiteBackground(helmetCtx, w, h);

        // Preserve the real face through the helmet's open visor.
        if (!isMobile) {
            helmetCtx.globalCompositeOperation = "destination-out";
            helmetCtx.beginPath();
            helmetCtx.moveTo(w * 0.29, h * 0.33);
            helmetCtx.lineTo(w * 0.36, h * 0.29);
            helmetCtx.lineTo(w * 0.64, h * 0.29);
            helmetCtx.lineTo(w * 0.72, h * 0.34);
            helmetCtx.lineTo(w * 0.74, h * 0.55);
            helmetCtx.lineTo(w * 0.68, h * 0.68);
            helmetCtx.lineTo(w * 0.50, h * 0.72);
            helmetCtx.lineTo(w * 0.32, h * 0.68);
            helmetCtx.lineTo(w * 0.26, h * 0.55);
            helmetCtx.closePath();
            helmetCtx.fill();
            helmetCtx.globalCompositeOperation = "source-over";
        }
        helmetReady = true;
        portrait.classList.toggle("is-mobile-helmet", isMobile);
        requestRender();
    };

    const resize = () => {
        const rect = portrait.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        width = rect.width;
        height = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const pixelWidth = Math.round(width * dpr);
        const pixelHeight = Math.round(height * dpr);
        if (pixelWidth === currentPixelWidth && pixelHeight === currentPixelHeight) return;

        currentPixelWidth = pixelWidth;
        currentPixelHeight = pixelHeight;
        cutoutCanvas.width = pixelWidth;
        cutoutCanvas.height = pixelHeight;
        revealCanvas.width = pixelWidth;
        revealCanvas.height = pixelHeight;
        helmetCanvas.width = pixelWidth;
        helmetCanvas.height = pixelHeight;
        mask.width = pixelWidth;
        mask.height = pixelHeight;

        buildPortraitCutout();
        helmetReady = false;
        prepareHelmet();
        ctx.clearRect(0, 0, revealCanvas.width, revealCanvas.height);
    };

    const addPoint = (x, y, radius = 45) => {
        points.push({
            x: x * dpr,
            y: y * dpr,
            radius: radius * dpr,
            angle: Math.sin((x + y) * 0.018) * 0.65,
            phase: (x * 0.013) + (y * 0.017),
            born: performance.now()
        });
    };

    const paintSegment = (x, y) => {
        if (!lastPoint) {
            addPoint(x, y, 48);
            lastPoint = { x, y };
            requestRender();
            return;
        }

        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const distance = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(distance / 11));

        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const px = lastPoint.x + dx * t;
            const py = lastPoint.y + dy * t;
            const variation = Math.sin((px + py) * 0.027) * 7;
            addPoint(px, py, 47 + variation);
        }

        lastPoint = { x, y };
        if (points.length > 260) points.splice(0, points.length - 260);
        requestRender();
    };

    const drawPatch = (point, fade) => {
        const r = point.radius;
        const { x, y } = point;
        const lobes = [
            { ox: 0, oy: 0, rx: r * 1.03, ry: r * 0.76 },
            { ox: Math.cos(point.phase) * r * 0.34, oy: Math.sin(point.phase) * r * 0.3, rx: r * 0.63, ry: r * 0.52 },
            { ox: Math.cos(point.phase + 2.1) * r * 0.31, oy: Math.sin(point.phase + 2.1) * r * 0.32, rx: r * 0.52, ry: r * 0.43 }
        ];

        for (const lobe of lobes) {
            const cx = x + lobe.ox;
            const cy = y + lobe.oy;
            const radius = Math.max(lobe.rx, lobe.ry);
            const gradient = maskCtx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
            gradient.addColorStop(0, "rgba(255,255,255,1)");
            gradient.addColorStop(0.68, "rgba(255,255,255,.96)");
            gradient.addColorStop(1, "rgba(255,255,255,0)");
            maskCtx.save();
            maskCtx.globalAlpha = fade;
            maskCtx.translate(cx, cy);
            maskCtx.rotate(point.angle);
            maskCtx.scale(lobe.rx / radius, lobe.ry / radius);
            maskCtx.fillStyle = gradient;
            maskCtx.beginPath();
            maskCtx.arc(0, 0, radius, 0, Math.PI * 2);
            maskCtx.fill();
            maskCtx.restore();
        }
    };

    const render = (now) => {
        frame = 0;
        if (!width || !height || !helmetReady) return;

        maskCtx.clearRect(0, 0, mask.width, mask.height);
        for (let i = points.length - 1; i >= 0; i--) {
            const point = points[i];
            const age = now - point.born;
            if (age >= life) {
                points.splice(i, 1);
                continue;
            }
            drawPatch(point, Math.pow(1 - age / life, 1.35));
        }

        ctx.clearRect(0, 0, revealCanvas.width, revealCanvas.height);
        if (isMobile) {
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(helmetCanvas, 0, 0);
            if (points.length) {
                ctx.globalCompositeOperation = "destination-out";
                ctx.drawImage(mask, 0, 0);
                ctx.globalCompositeOperation = "source-over";
            }
        } else if (points.length) {
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(helmetCanvas, 0, 0);
            ctx.globalCompositeOperation = "destination-in";
            ctx.drawImage(mask, 0, 0);
            ctx.globalCompositeOperation = "source-over";
        }
        if (points.length && !reducedMotionQuery.matches) requestRender();
    };

    function requestRender() {
        if (!frame) frame = requestAnimationFrame(render);
    }

    const localPoint = (event) => {
        const rect = portrait.getBoundingClientRect();
        return {
            x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
            y: Math.max(0, Math.min(rect.height, event.clientY - rect.top))
        };
    };

    portrait.addEventListener("pointermove", (event) => {
        if (reducedMotionQuery.matches) return;
        if (event.pointerType === "touch" && touchPointer !== event.pointerId) return;
        const p = localPoint(event);
        paintSegment(p.x, p.y);
    }, { passive: true });

    portrait.addEventListener("pointerdown", (event) => {
        if (reducedMotionQuery.matches) return;
        if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
        touchPointer = event.pointerId;
        lastPoint = null;
        const p = localPoint(event);
        paintSegment(p.x, p.y);
    }, { passive: true });

    const stopPointer = (event) => {
        if (touchPointer === event.pointerId) touchPointer = null;
        lastPoint = null;
    };
    portrait.addEventListener("pointerup", stopPointer, { passive: true });
    portrait.addEventListener("pointercancel", stopPointer, { passive: true });
    portrait.addEventListener("pointerleave", () => { lastPoint = null; }, { passive: true });

    const onImageReady = () => resize();
    baseImage.addEventListener("load", onImageReady);
    helmet.addEventListener("load", () => {
        helmetReady = false;
        prepareHelmet();
    });
    if (baseImage.complete && baseImage.naturalWidth) onImageReady();
    if (helmet.complete && helmet.naturalWidth) prepareHelmet();

    const onViewportModeChange = () => {
        const nextMobile = mobileQuery.matches;
        if (nextMobile === isMobile) return;
        isMobile = nextMobile;
        points.length = 0;
        lastPoint = null;
        portrait.classList.toggle("is-mobile-helmet", isMobile);
        if (helmetReady) prepareHelmet();
    };
    mobileQuery.addEventListener?.("change", onViewportModeChange);

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(portrait);
    } else {
        window.addEventListener("resize", resize, { passive: true });
    }
})();
