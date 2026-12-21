(() => {
    const portrait = document.querySelector("[data-helmet-reveal]");
    if (!portrait || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = portrait.querySelector(".hero-portrait-reveal");
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d", { alpha: true });
    if (!maskCtx) return;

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

    const resize = () => {
        const rect = portrait.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        width = rect.width;
        height = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 1.6);
        const pixelWidth = Math.round(width * dpr);
        const pixelHeight = Math.round(height * dpr);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
            mask.width = pixelWidth;
            mask.height = pixelHeight;
        }
        if (!points.length) ctx.clearRect(0, 0, canvas.width, canvas.height);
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
        if (!width || !height || !helmet.complete || !helmet.naturalWidth) return;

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

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (points.length) {
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(helmet, 0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = "destination-in";
            ctx.drawImage(mask, 0, 0);
            ctx.globalCompositeOperation = "source-over";
        }
        if (points.length) requestRender();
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
        if (event.pointerType === "touch" && touchPointer !== event.pointerId) return;
        const p = localPoint(event);
        paintSegment(p.x, p.y);
    }, { passive: true });

    portrait.addEventListener("pointerdown", (event) => {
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

    const onHelmetReady = () => {
        resize();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    helmet.addEventListener("load", onHelmetReady);
    if (helmet.complete && helmet.naturalWidth) onHelmetReady();

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(portrait);
    } else {
        window.addEventListener("resize", resize, { passive: true });
    }
})();
