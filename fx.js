(() => {
    "use strict";

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Gaadi ulti chale toh 1 ko -1 kar do.
    const FLIP = 1;

    const small = innerWidth < 760;
    const rand = (a, b) => a + Math.random() * (b - a);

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
                    ? "rgba(215,255,58,0.95)"
                    : "rgba(0,229,255," + (0.6 - k * 0.05) + ")";

                rctx.fillText(CHARS[(Math.random() * CHARS.length) | 0], i * FS, y);
            }

            drops[i] += 0.5;

            if ((drops[i] - 12) * FS > H && Math.random() > 0.97) {
                drops[i] = rand(-20, 0);
            }
        });
    }

    // ---------- SMOKE ----------
    const puffs = [];

    function puff(x, y, power) {
        if (puffs.length > 260) return;

        puffs.push({
            x: x,
            y: y,
            vx: rand(-3, -0.5) * power,
            vy: rand(-2.2, -0.4),
            r: rand(8, 16),
            a: rand(0.35, 0.6)
        });
    }

    function drawSmoke() {
        sctx.clearRect(0, 0, W, H);

        for (let i = puffs.length - 1; i >= 0; i--) {
            const p = puffs[i];

            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.97;
            p.r += 0.9;
            p.a -= 0.012;

            if (p.a <= 0) {
                puffs.splice(i, 1);
                continue;
            }

            sctx.beginPath();
            sctx.fillStyle = "rgba(210,214,228," + p.a + ")";
            sctx.arc(p.x, p.y, p.r, 0, 6.283);
            sctx.fill();
        }
    }

    // ---------- BIKE / CAR BURNOUT ----------
    const rides = ["🏍️", "🏎️"];
    const size = small ? 34 : 46;
    const car = document.createElement("div");

    car.className = "fx-vehicle";
    car.setAttribute("aria-hidden", "true");
    car.style.fontSize = size + "px";
    document.body.appendChild(car);

    let ride = 0, x = -200, phase = "wait", t = 90, v = 0;

    car.addEventListener("click", () => {
        for (let k = 0; k < 30; k++) puff(x + 6, H - 18, 2.2);
    });

    function stepVehicle() {
        const groundY = H - 18;
        let jy = 0;

        if (phase === "wait") {
            if (--t <= 0) {
                car.textContent = rides[ride++ % 2];
                x = -100;
                phase = "in";
            }
        } else if (phase === "in") {
            x += 9;
            if (x > W * 0.3) {
                phase = "burn";
                t = 45;
            }
        } else if (phase === "burn") {
            jy = rand(-2, 2);
            for (let k = 0; k < 4; k++) puff(x + 6, groundY, 1.6);
            if (--t <= 0) {
                phase = "go";
                v = 6;
            }
        } else {
            v *= 1.08;
            x += v;
            puff(x + 6, groundY, 1);
            if (x > W + 120) {
                phase = "wait";
                t = 360;
                x = -200;
            }
        }

        car.style.transform =
            "translate(" + x + "px," + jy + "px) scaleX(" + FLIP + ")";
    }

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

    // ---------- MAIN LOOP (30 fps) ----------
    let last = 0;

    function loop(now) {
        requestAnimationFrame(loop);

        if (document.hidden || now - last < 33) return;
        last = now;

        if (!small) drawRain();
        drawSmoke();
        stepVehicle();
    }

    requestAnimationFrame(loop);
})();