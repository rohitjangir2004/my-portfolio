(() => {
    "use strict";

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const small = innerWidth < 760;
    const rand = (a, b) => a + Math.random() * (b - a);

    // ---------- VEHICLE DRAWINGS (side view, facing right) ----------
    const BIKE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 86">
<path d="M40 69 L92 58" stroke="#3a414d" stroke-width="5" stroke-linecap="round"/>
<path d="M152 69 L140 40" stroke="#b9c1cd" stroke-width="4" stroke-linecap="round"/>
<path d="M72 52 L126 50 L120 70 L80 72 Z" fill="#232831"/>
<path d="M82 68 Q50 72 16 60" stroke="#8a93a1" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M18 40 L50 33 L90 30 L88 50 L30 50 Z" fill="#0d0f13"/>
<path d="M18 40 L50 33 L90 30" stroke="#8dff3a" stroke-width="2.4" fill="none"/>
<path d="M88 30 L120 30 L146 40 L170 54 L168 58 L128 56 L96 52 Z" fill="#0d0f13"/>
<path d="M120 30 L146 40 L170 54" stroke="#8dff3a" stroke-width="2.6" fill="none"/>
<path d="M126 31 L136 22 L146 38 Z" fill="#7fd6ff" opacity=".8"/>
<path d="M150 48 L172 53 L152 56 Z" fill="#8dff3a"/>
<path d="M62 36 Q76 14 106 22 L128 34 L120 38 Q104 30 90 40 Z" fill="#2b313c"/>
<path d="M66 33 Q78 18 104 24" stroke="#8dff3a" stroke-width="2" fill="none"/>
<circle cx="112" cy="18" r="9" fill="#f1f3f7"/>
<path d="M104 17 L121 15 L121 21 L106 22 Z" fill="#0f1217"/>
<path d="M116 28 L136 38" stroke="#2b313c" stroke-width="6" stroke-linecap="round"/>
<g class="fx-wheel fx-rear"><circle cx="40" cy="69" r="17" fill="#0e0f12" stroke="#cfd5de" stroke-width="3"/><circle cx="40" cy="69" r="6" fill="#2a2f38"/><path d="M40 54 L40 84 M25 69 L55 69 M29 58 L51 80 M51 58 L29 80" stroke="#9aa3b0" stroke-width="1.6"/></g>
<g class="fx-wheel fx-front"><circle cx="152" cy="69" r="17" fill="#0e0f12" stroke="#cfd5de" stroke-width="3"/><circle cx="152" cy="69" r="6" fill="#2a2f38"/><path d="M152 54 L152 84 M137 69 L167 69 M141 58 L163 80 M163 58 L141 80" stroke="#9aa3b0" stroke-width="1.6"/></g>
</svg>`;

    const CAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 80">
<rect x="4" y="22" width="40" height="5" rx="2" fill="#2a2f38"/>
<rect x="9" y="26" width="3" height="16" fill="#2a2f38"/>
<rect x="34" y="26" width="3" height="14" fill="#2a2f38"/>
<path d="M8 64 L9 52 Q11 46 26 44 L62 41 Q80 24 108 22 L138 22 Q154 24 164 40 L200 47 Q214 50 214 60 L214 66 L8 66 Z" fill="#c4ccd8"/>
<path d="M8 60 L214 60 L214 66 L8 66 Z" fill="#14171c"/>
<path d="M82 40 Q92 28 110 27 L134 27 Q146 28 154 40 Z" fill="#16313a"/>
<path d="M30 52 L206 54 L206 56 L30 54 Z" fill="#19e3d1"/>
<path d="M118 28 L116 58" stroke="#5b6472" stroke-width="1.2"/>
<circle cx="98" cy="48" r="7" fill="#fff"/>
<text x="98" y="51.5" font-size="9" font-weight="bold" text-anchor="middle" fill="#111" font-family="Arial">63</text>
<path d="M196 50 L210 52 L208 55 L194 53 Z" fill="#fff6c8"/>
<rect x="8" y="50" width="5" height="4" fill="#ff2e3a"/>
<rect x="190" y="64" width="26" height="3" rx="1.5" fill="#12151a"/>
<circle cx="52" cy="62" r="20" fill="#0b0d11"/>
<circle cx="168" cy="62" r="20" fill="#0b0d11"/>
<g class="fx-wheel fx-rear"><circle cx="52" cy="62" r="16" fill="#101216" stroke="#cfd5de" stroke-width="2.5"/><circle cx="52" cy="62" r="8" fill="#2a2f38"/><path d="M52 48 L52 76 M38 62 L66 62 M42 52 L62 72 M62 52 L42 72" stroke="#aeb6c2" stroke-width="2"/></g>
<g class="fx-wheel fx-front"><circle cx="168" cy="62" r="16" fill="#101216" stroke="#cfd5de" stroke-width="2.5"/><circle cx="168" cy="62" r="8" fill="#2a2f38"/><path d="M168 48 L168 76 M154 62 L182 62 M158 52 L178 72 M178 52 L158 72" stroke="#aeb6c2" stroke-width="2"/></g>
</svg>`;

    // ---------- CANVASES ----------
    function makeCanvas(id) {
        const canvas = document.createElement("canvas");
        canvas.id = id;
        canvas.setAttribute("aria-hidden", "true");
        document.body.appendChild(canvas);
        return canvas;
    }

    const rain = makeCanvas("fx-rain");
    const smoke = makeCanvas("fx-smoke");
    const rctx = rain.getContext("2d");
    const sctx = smoke.getContext("2d");

    const FS = 16;
    const CHARS = "01{}<>/;=+*#$%&ABCDEF";
    let W = 0, H = 0, drops = [];

    function resize() {
        W = rain.width = smoke.width = innerWidth;
        H = rain.height = smoke.height = innerHeight;
        drops = Array.from({ length: Math.floor(W / FS) }, () => rand(-40, H / FS));
    }

    resize();
    addEventListener("resize", resize);

    // ---------- CODE RAIN ----------
    function drawRain() {
        rctx.clearRect(0, 0, W, H);
        rctx.font = FS + "px monospace";

        drops.forEach((row, i) => {
            for (let k = 0; k < 12; k++) {
                const y = (row - k) * FS;
                if (y < 0 || y > H) continue;

                rctx.fillStyle = k === 0
                    ? "rgba(141,255,58,0.9)"
                    : "rgba(25,227,209," + (0.5 - k * 0.04) + ")";

                rctx.fillText(CHARS[(Math.random() * CHARS.length) | 0], i * FS, y);
            }

            drops[i] += 0.5;

            if ((drops[i] - 12) * FS > H && Math.random() > 0.97) {
                drops[i] = rand(-20, 0);
            }
        });
    }

    // ---------- TYRE SMOKE ----------
    const puffs = [];

    function puff(x, y, power) {
        if (puffs.length > 320) return;

        puffs.push({
            x: x + rand(-6, 6),
            y: y + rand(-4, 2),
            vx: -rand(0.6, 3.2) * power,
            vy: -rand(0.4, 2.4),
            r: rand(7, 15),
            a: rand(0.32, 0.55)
        });
    }

    function drawSmoke() {
        sctx.clearRect(0, 0, W, H);

        for (let i = puffs.length - 1; i >= 0; i--) {
            const p = puffs[i];

            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.97;
            p.r += 0.85;
            p.a -= 0.011;

            if (p.a <= 0) {
                puffs.splice(i, 1);
                continue;
            }

            sctx.beginPath();
            sctx.fillStyle = "rgba(226,229,240," + p.a + ")";
            sctx.arc(p.x, p.y, p.r, 0, 6.283);
            sctx.fill();
        }
    }

    // ---------- VEHICLE (bike: burnout + wheelie, car: burnout + drift) ----------
    const ride = document.createElement("div");
    ride.className = "fx-vehicle";
    ride.setAttribute("aria-hidden", "true");
    document.body.appendChild(ride);

    const DEF = {
        bike: { svg: BIKE_SVG, w: small ? 125 : 185, rear: 40 / 190, pivot: "21% 98%" },
        car:  { svg: CAR_SVG,  w: small ? 150 : 230, rear: 52 / 220, pivot: "50% 100%" }
    };

    let kind = "bike", cfg = DEF.bike;
    let x = -400, startX = -400, phase = "wait", t = 0, v = 0, waitFor = 2.5, acc = 0;

    function setKind(name) {
        kind = name;
        cfg = DEF[name];
        ride.innerHTML = cfg.svg;
        ride.style.width = cfg.w + "px";
        ride.style.transformOrigin = cfg.pivot;
        startX = -cfg.w - 40;
        x = startX;
    }

    function setSpin(rear, front) {
        ride.style.setProperty("--spin-r", rear + "s");
        ride.style.setProperty("--spin-f", front + "s");
    }

    function go(next) {
        phase = next;
        t = 0;

        if (next === "enter") setSpin(0.1, 0.1);
        if (next === "burn") setSpin(0.05, 60);
        if (next === "wheelie") { v = 160; setSpin(0.06, 60); }
        if (next === "drift") { v = 120; setSpin(0.08, 0.12); }
    }

    function finish() {
        phase = "wait";
        t = 0;
        waitFor = rand(5, 8);
        setKind(kind === "bike" ? "car" : "bike");
    }

    ride.addEventListener("click", () => {
        for (let k = 0; k < 36; k++) puff(x + cfg.rear * cfg.w, H - 8, 2.2);
    });

    function update(dt) {
        t += dt;

        let rot = 0, ry = 0, y = 0, rate = 0, power = 1;
        const stopX = W * 0.32;

        if (phase === "wait") {
            if (t >= waitFor) go("enter");
        } else if (phase === "enter") {
            const p = Math.min(t / 1.2, 1);
            x = startX + (stopX - startX) * (1 - Math.pow(1 - p, 2.4));
            rate = 25;
            if (p >= 1) go("burn");
        } else if (phase === "burn") {
            x = stopX + rand(-1.5, 1.5);
            y = rand(-1.4, 0);
            if (kind === "bike") rot = rand(-0.7, 0.7);
            else ry = 9 * Math.sin(t * 6);
            rate = 190;
            power = 1.8;
            if (t >= 2.2) go(kind === "bike" ? "wheelie" : "drift");
        } else if (phase === "wheelie") {
            v += 1500 * dt;
            x += v * dt;
            rot = -26 * Math.min(t / 0.7, 1);
            rate = 70;
            power = 1.2;
            if (x > W + cfg.w) finish();
        } else if (phase === "drift") {
            v = 120 + 640 * Math.min(t / 1.4, 1);
            x += v * dt;
            ry = 20 + 9 * Math.sin(t * 4);
            rot = -4 * Math.sin(t * 4);
            y = rand(-1, 0);
            rate = 150;
            power = 1.4;
            if (x > W + cfg.w) finish();
        }

        acc += rate * dt;

        while (acc >= 1) {
            puff(x + cfg.rear * cfg.w, H - 8, power);
            acc -= 1;
        }

        ride.style.transform = kind === "car"
            ? "translate3d(" + x + "px," + y + "px,0) perspective(800px) rotateY(" + ry + "deg) rotateZ(" + rot + "deg)"
            : "translate3d(" + x + "px," + y + "px,0) rotate(" + rot + "deg)";
    }

    setKind("bike");

    // ---------- SIDE PANELS (only big screens) ----------
    if (!small) {
        const term = document.createElement("aside");
        term.className = "fx-panel fx-terminal";
        term.setAttribute("aria-hidden", "true");

        const head = document.createElement("div");
        head.className = "fx-head";
        head.textContent = "● ● ●  root@rohit";

        const body = document.createElement("div");
        term.append(head, body);
        document.body.appendChild(term);

        const lines = [
            "scanning ports...", "handshake [OK]", "loading modules...",
            "compiling css...", "bypass firewall [OK]", "fetching public-data.json",
            "decrypting skills...", "deploy to github pages", "rpm 9000 // redline",
            "access granted"
        ];

        let n = 0;

        setInterval(() => {
            if (document.hidden) return;

            const row = document.createElement("div");
            row.textContent = "> " + lines[n++ % lines.length];
            body.appendChild(row);

            while (body.children.length > 12) body.firstChild.remove();
        }, 900);

        const gauge = document.createElement("aside");
        gauge.className = "fx-panel fx-gauge";
        gauge.setAttribute("aria-hidden", "true");

        const label = document.createElement("div");
        label.className = "fx-head";
        label.textContent = "RPM // REDLINE";

        const bars = document.createElement("div");
        bars.className = "fx-bars";

        for (let i = 0; i < 14; i++) {
            const bar = document.createElement("i");
            bar.style.setProperty("--d", (i * 0.12) + "s");
            bar.style.setProperty("--s", (0.8 + Math.random()) + "s");
            bars.appendChild(bar);
        }

        gauge.append(label, bars);
        document.body.appendChild(gauge);
    }

    // ---------- MAIN LOOP ----------
    let last = 0;

    function loop(now) {
        requestAnimationFrame(loop);

        if (document.hidden) { last = now; return; }

        const elapsed = now - last;
        if (elapsed < 33) return;

        const dt = Math.min(elapsed, 80) / 1000;
        last = now;

        if (!small) drawRain();
        drawSmoke();
        update(dt);
    }

    requestAnimationFrame(loop);
})();