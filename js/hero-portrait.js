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
    const openingCanvas = document.createElement("canvas");
    const openingCtx = openingCanvas.getContext("2d", { alpha: true });
    const openingSoftCanvas = document.createElement("canvas");
    const openingSoftCtx = openingSoftCanvas.getContext("2d", { alpha: true });
    if (!baseCtx || !shellCtx || !visorCtx || !revealCtx || !maskCtx || !softMaskCtx || !openingCtx || !openingSoftCtx) return;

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

    const createFloodMask = (candidate, w, h, seeds) => {
        const mask = new Uint8Array(w * h);
        const queue = new Uint32Array(w * h);
        let read = 0;
        let write = 0;

        const enqueue = (index) => {
            if (index < 0 || index >= mask.length || mask[index] || !candidate[index]) return;
            mask[index] = 1;
            queue[write++] = index;
        };

        seeds.forEach(([x, y]) => enqueue(Math.round(y) * w + Math.round(x)));
        while (read < write) {
            const index = queue[read++];
            const x = index % w;
            const y = (index - x) / w;
            if (x > 0) enqueue(index - 1);
            if (x + 1 < w) enqueue(index + 1);
            if (y > 0) enqueue(index - w);
            if (y + 1 < h) enqueue(index + w);
        }
        return mask;
    };

    /*
     * Remove the edge-connected studio background. For the helmet, also
     * remove the enclosed white face aperture using a seed inside the opening.
     * That preserves the real helmet silhouette and avoids a guessed cutout.
     */
    const removeBackground = (context, w, h, includeFaceAperture = false) => {
        let frame;
        try {
            frame = context.getImageData(0, 0, w, h);
        } catch {
            return null;
        }

        const pixels = frame.data;
        const count = w * h;
        const candidate = new Uint8Array(count);
        const samples = [
            [0, 0], [w - 1, 0], [Math.floor(w * .5), 0],
            [0, Math.floor(h * .12)], [w - 1, Math.floor(h * .12)],
            [0, Math.floor(h * .28)], [w - 1, Math.floor(h * .28)]
        ];

        let bgR = 0, bgG = 0, bgB = 0, sampleCount = 0;
        for (const [x, y] of samples) {
            const p = (y * w + x) * 4;
            const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
            const luma = (r + g + b) / 3;
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma < 185 || spread > 78) continue;
            bgR += r;
            bgG += g;
            bgB += b;
            sampleCount++;
        }
        if (sampleCount < 3) return null;
        bgR /= sampleCount;
        bgG /= sampleCount;
        bgB /= sampleCount;

        const bgLuma = (bgR + bgG + bgB) / 3;
        if (bgLuma < 185) return null;

        /*
         * Include the light anti-aliased pixels around the studio background.
         * Connectivity keeps pale details inside the subject from being cut out.
         */
        const threshold = Math.max(112, bgLuma - 138);
        for (let i = 0, p = 0; i < count; i++, p += 4) {
            if (pixels[p + 3] === 0) continue;
            const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
            const luma = (r + g + b) / 3;
            const distance = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma > threshold && distance < 390 && spread < 92) candidate[i] = 1;
        }

        const edgeSeeds = [];
        for (let x = 0; x < w; x++) edgeSeeds.push([x, 0], [x, h - 1]);
        for (let y = 0; y < h; y++) edgeSeeds.push([0, y], [w - 1, y]);
        const exterior = createFloodMask(candidate, w, h, edgeSeeds);

        let aperture = null;
        if (includeFaceAperture) {
            const targetX = Math.round(w * .5);
            const targetY = Math.round(h * .56);
            const minX = Math.round(w * .36);
            const maxX = Math.round(w * .64);
            const minY = Math.round(h * .32);
            const maxY = Math.round(h * .82);
            let best = -1;
            let bestScore = Infinity;

            for (let y = minY; y <= maxY; y++) {
                for (let x = minX; x <= maxX; x++) {
                    const index = y * w + x;
                    if (!candidate[index] || exterior[index]) continue;
                    const score = Math.hypot((x - targetX) / w, (y - targetY) / h);
                    if (score < bestScore) {
                        best = index;
                        bestScore = score;
                    }
                }
            }

            if (best >= 0) aperture = createFloodMask(candidate, w, h, [[best % w, Math.floor(best / w)]]);
        }

        const removed = new Uint8Array(count);
        for (let i = 0; i < count; i++) removed[i] = exterior[i] || aperture?.[i] ? 1 : 0;

        /*
         * Remove the white matte from boundary pixels using local foreground
         * colour. This reconstructs the real edge instead of leaving a pale,
         * semi-transparent fringe around hair and the helmet.
         */
        const original = new Uint8ClampedArray(pixels);
        for (let i = 0; i < count; i++) {
            const p = i * 4;
            if (removed[i]) {
                pixels[p + 3] = 0;
                continue;
            }

            const x = i % w;
            const y = (i - x) / w;
            let touchesBackground = false;
            for (let dy = -1; dy <= 1 && !touchesBackground; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (!dx && !dy) continue;
                    const nx = x + dx, ny = y + dy;
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h && removed[ny * w + nx]) {
                        touchesBackground = true;
                        break;
                    }
                }
            }
            if (!touchesBackground) continue;

            let fgR = 0, fgG = 0, fgB = 0, fgWeight = 0;
            for (let radius = 1; radius <= 3; radius++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    for (let dx = -radius; dx <= radius; dx++) {
                        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
                        const nx = x + dx, ny = y + dy;
                        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                        const ni = ny * w + nx;
                        if (removed[ni]) continue;
                        const np = ni * 4;
                        const nr = original[np], ng = original[np + 1], nb = original[np + 2];
                        const nl = (nr + ng + nb) / 3;
                        if (nl > bgLuma - 18) continue;
                        const weight = 1 / radius;
                        fgR += nr * weight;
                        fgG += ng * weight;
                        fgB += nb * weight;
                        fgWeight += weight;
                    }
                }
                if (fgWeight) break;
            }
            if (!fgWeight) continue;

            fgR /= fgWeight;
            fgG /= fgWeight;
            fgB /= fgWeight;
            const observed = [original[p], original[p + 1], original[p + 2]];
            const background = [bgR, bgG, bgB];
            const foreground = [fgR, fgG, fgB];
            let numerator = 0, denominator = 0;
            for (let channel = 0; channel < 3; channel++) {
                const delta = background[channel] - foreground[channel];
                numerator += (background[channel] - observed[channel]) * delta;
                denominator += delta * delta;
            }
            if (denominator < 1) continue;

            const alpha = clamp(numerator / denominator, 0, 1);
            if (alpha < .075) {
                pixels[p + 3] = 0;
                continue;
            }
            pixels[p] = clamp((observed[0] - bgR * (1 - alpha)) / alpha, 0, 255);
            pixels[p + 1] = clamp((observed[1] - bgG * (1 - alpha)) / alpha, 0, 255);
            pixels[p + 2] = clamp((observed[2] - bgB * (1 - alpha)) / alpha, 0, 255);
            pixels[p + 3] = Math.round(alpha * 255);
        }

        context.putImageData(frame, 0, 0);
        if (!aperture) return null;

        const maskData = context.createImageData(w, h);
        for (let i = 0, p = 3; i < count; i++, p += 4) {
            if (aperture[i]) maskData.data[p] = 255;
        }
        return maskData;
    };
    const updateModeState = () => {
        portrait.classList.toggle("is-mobile-ready", mobile && portraitReady && helmetReady);
        portrait.classList.toggle("is-desktop-ready", !mobile && portraitReady && helmetReady);
    };

    const buildPortrait = () => {
        if (!portraitSource.complete || !portraitSource.naturalWidth || !pixelWidth) return;
        baseCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        drawCover(baseCtx, portraitSource, pixelWidth, pixelHeight);
        removeBackground(baseCtx, pixelWidth, pixelHeight, false);
        portraitReady = true;
        updateModeState();
    };

    const buildHelmet = () => {
        if (!helmetSource.complete || !helmetSource.naturalWidth || !pixelWidth) return;
        shellCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        shellCtx.save();
        shellCtx.translate(pixelWidth * .5, pixelHeight * .5);
        shellCtx.scale(1.12, 1.12);
        shellCtx.translate(-pixelWidth * .5, -pixelHeight * .5);
        drawCover(shellCtx, helmetSource, pixelWidth, pixelHeight);
        shellCtx.restore();
        const apertureData = removeBackground(shellCtx, pixelWidth, pixelHeight, true);
        if (!apertureData) {
            portrait.classList.add("is-helmet-unavailable");
            helmetReady = false;
            updateModeState();
            return;
        }

        openingCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        openingCtx.putImageData(apertureData, 0, 0);
        openingSoftCtx.clearRect(0, 0, pixelWidth, pixelHeight);
        openingSoftCtx.save();
        openingSoftCtx.filter = "blur(" + (1.15 * dpr) + "px)";
        openingSoftCtx.drawImage(openingCanvas, 0, 0);
        openingSoftCtx.restore();

        portrait.classList.remove("is-helmet-unavailable");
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
            for (const canvas of [baseCanvas, shellCanvas, visorCanvas, revealCanvas, maskCanvas, softMaskCanvas, openingCanvas, openingSoftCanvas]) {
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

        if (pointerActive && !mobile) {
            // Desktop hover reveals the complete helmet, not a small cursor patch.
            maskCtx.fillStyle = "#fff";
            maskCtx.fillRect(0, 0, pixelWidth, pixelHeight);
        } else if (pointerActive && pointer) {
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
        const gradient = visorCtx.createLinearGradient(0, pixelHeight * .38, 0, pixelHeight * .84);
        gradient.addColorStop(0, "rgba(5, 8, 14, .97)");
        gradient.addColorStop(.55, "rgba(3, 6, 11, .995)");
        gradient.addColorStop(1, "rgba(14, 19, 28, .99)");
        visorCtx.fillStyle = gradient;
        visorCtx.fillRect(0, 0, pixelWidth, pixelHeight);

        visorCtx.globalCompositeOperation = "destination-in";
        visorCtx.drawImage(openingSoftCanvas, 0, 0);
        visorCtx.globalCompositeOperation = "source-atop";

        const reflection = visorCtx.createLinearGradient(0, pixelHeight * .42, pixelWidth, pixelHeight * .58);
        reflection.addColorStop(0, "rgba(255,255,255,0)");
        reflection.addColorStop(.32, "rgba(244,237,224,.08)");
        reflection.addColorStop(.68, "rgba(255,107,91,.06)");
        reflection.addColorStop(1, "rgba(255,255,255,0)");
        visorCtx.strokeStyle = reflection;
        visorCtx.lineWidth = Math.max(1, dpr * 1.5);
        visorCtx.beginPath();
        visorCtx.moveTo(pixelWidth * .27, pixelHeight * .48);
        visorCtx.quadraticCurveTo(pixelWidth * .5, pixelHeight * .44, pixelWidth * .73, pixelHeight * .48);
        visorCtx.stroke();
        visorCtx.globalCompositeOperation = "source-over";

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
        if (!mobile) points.length = 0;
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
