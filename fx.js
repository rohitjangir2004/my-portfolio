
(() => {
    "use strict";

    // ==========================================
    // PORTFOLIO VEHICLE FX
    // Kawasaki Ninja H2R + Mercedes-AMG GT3
    // ==========================================

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // Resolve images relative to fx.js itself.
    const scriptURL = document.currentScript
        ? document.currentScript.src
        : window.location.href;

    const VEHICLE_ASSETS = {
        bike: new URL(
            "assets/vehicles/ninja-h2r.png",
            scriptURL
        ).href,

        car: new URL(
            "assets/vehicles/amg-gt3.png",
            scriptURL
        ).href
    };

    const VEHICLES = {
        bike: {
            name: "KAWASAKI NINJA H2R",
            asset: VEHICLE_ASSETS.bike,
            width: window.innerWidth < 760 ? 190 : 280,
            smokeColor: "rgba(210,220,230,.35)"
        },

        car: {
            name: "MERCEDES-AMG GT3",
            asset: VEHICLE_ASSETS.car,
            width: window.innerWidth < 760 ? 230 : 360,
            smokeColor: "rgba(190,200,210,.42)"
        }
    };

    let currentVehicle = "bike";
    let phase = "wait";
    let phaseStarted = performance.now();

    let animationFrame = null;
    let running = true;

    let width = window.innerWidth;
    let height = window.innerHeight;

    let vehicleElement = null;
    let vehicleImage = null;

    let rainCanvas = null;
    let smokeCanvas = null;

    let rainContext = null;
    let smokeContext = null;

    let rainEnabled = !reduceMotion;
    let smokeEnabled = !reduceMotion;

    let rainDrops = [];
    let smokeParticles = [];

    const random = (min, max) =>
        Math.random() * (max - min) + min;

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    // ==========================================
    // CANVAS SETUP
    // ==========================================

    function createCanvas(id, zIndex) {
        let canvas = document.getElementById(id);

        if (!canvas) {
            canvas = document.createElement("canvas");
            canvas.id = id;
            document.body.appendChild(canvas);
        }

        Object.assign(canvas.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: String(zIndex)
        });

        return canvas;
    }

    function setupCanvases() {
        rainCanvas = createCanvas("fx-rain", 5);
        smokeCanvas = createCanvas("fx-smoke", 7);

        rainContext = rainCanvas.getContext("2d");
        smokeContext = smokeCanvas.getContext("2d");

        resizeCanvases();
    }

    function resizeCanvases() {
        width = window.innerWidth;
        height = window.innerHeight;

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        [rainCanvas, smokeCanvas].forEach(canvas => {
            canvas.width = width * dpr;
            canvas.height = height * dpr;

            const ctx = canvas.getContext("2d");

            ctx.setTransform(
                dpr, 0, 0, dpr, 0, 0
            );
        });

        createRain();
    }

    // ==========================================
    // RAIN EFFECT
    // ==========================================

    function createRain() {
        rainDrops = [];

        const amount = width < 760 ? 45 : 100;

        for (let i = 0; i < amount; i++) {
            rainDrops.push({
                x: random(0, width),
                y: random(0, height),
                length: random(8, 19),
                speed: random(5, 12),
                opacity: random(0.08, 0.28)
            });
        }
    }

    function drawRain() {
        if (!rainContext) return;

        rainContext.clearRect(0, 0, width, height);

        if (!rainEnabled) return;

        rainContext.lineWidth = 1;

        rainDrops.forEach(drop => {
            rainContext.beginPath();

            rainContext.strokeStyle =
                `rgba(180,200,220,${drop.opacity})`;

            rainContext.moveTo(drop.x, drop.y);

            rainContext.lineTo(
                drop.x - 3,
                drop.y + drop.length
            );

            rainContext.stroke();

            drop.y += drop.speed;
            drop.x -= 1.5;

            if (drop.y > height) {
                drop.y = -drop.length;
                drop.x = random(0, width);
            }
        });
    }

    // ==========================================
    // SMOKE EFFECT
    // ==========================================

    function addSmoke(x, y, amount = 2) {
        if (!smokeEnabled) return;

        for (let i = 0; i < amount; i++) {
            smokeParticles.push({
                x: x + random(-12, 12),
                y: y + random(-8, 8),
                radius: random(7, 16),
                speedX: random(-1.8, 0.8),
                speedY: random(-2.5, -0.5),
                life: 1,
                decay: random(0.006, 0.016)
            });
        }

        if (smokeParticles.length > 220) {
            smokeParticles.splice(
                0,
                smokeParticles.length - 220
            );
        }
    }

    function drawSmoke() {
        if (!smokeContext) return;

        smokeContext.clearRect(0, 0, width, height);

        if (!smokeEnabled) {
            smokeParticles = [];
            return;
        }

        const cfg = VEHICLES[currentVehicle];

        smokeParticles.forEach(particle => {
            particle.x += particle.speedX;
            particle.y += particle.speedY;

            particle.radius += 0.12;
            particle.life -= particle.decay;

            smokeContext.beginPath();

            smokeContext.fillStyle =
                `rgba(185,195,205,${Math.max(0, particle.life) * 0.18})`;

            smokeContext.shadowBlur = 18;
            smokeContext.shadowColor = cfg.smokeColor;

            smokeContext.arc(
                particle.x,
                particle.y,
                particle.radius,
                0,
                Math.PI * 2
            );

            smokeContext.fill();
        });

        smokeContext.shadowBlur = 0;

        smokeParticles = smokeParticles.filter(
            particle => particle.life > 0
        );
    }

    // ==========================================
    // VEHICLE ELEMENT
    // ==========================================

    function createVehicleElement() {
        if (document.getElementById("fx-vehicle")) {
            vehicleElement =
                document.getElementById("fx-vehicle");

            vehicleImage =
                vehicleElement.querySelector("img");

            return;
        }

        vehicleElement = document.createElement("div");

        vehicleElement.id = "fx-vehicle";
        vehicleElement.className = "fx-vehicle";

        Object.assign(vehicleElement.style, {
            position: "fixed",
            left: "0",
            bottom: "7%",
            width: "280px",
            height: "auto",
            zIndex: "8",
            pointerEvents: "none",
            opacity: "0",
            transform: "translate3d(-120%, 0, 0)",
            willChange: "transform, opacity",
            filter: "drop-shadow(0 15px 20px rgba(0,0,0,.5))"
        });

        vehicleImage = document.createElement("img");

        vehicleImage.alt = "Portfolio vehicle";
        vehicleImage.draggable = false;

        Object.assign(vehicleImage.style, {
            display: "block",
            width: "100%",
            height: "auto",
            objectFit: "contain"
        });

        vehicleElement.appendChild(vehicleImage);
        document.body.appendChild(vehicleElement);

        loadVehicle(currentVehicle);
    }

    // ==========================================
    // LOAD VEHICLE IMAGE
    // ==========================================

    function loadVehicle(type) {
        if (!VEHICLES[type]) return;

        currentVehicle = type;

        const cfg = VEHICLES[type];

        vehicleElement.style.width =
            `${cfg.width}px`;

        vehicleElement.style.opacity = "0";

        vehicleImage.onload = () => {
            if (currentVehicle !== type) return;

            console.log(
                "Vehicle image loaded:",
                cfg.name,
                vehicleImage.naturalWidth,
                "x",
                vehicleImage.naturalHeight
            );

            vehicleElement.style.opacity = "1";

            if (reduceMotion) {
                vehicleElement.style.transform =
                    "translate3d(0, 0, 0)";
            }
        };

        vehicleImage.onerror = () => {
            console.error(
                "VEHICLE IMAGE FAILED:",
                cfg.asset
            );

            vehicleElement.style.opacity = "0";
        };

        vehicleImage.src = cfg.asset;
        vehicleImage.alt = cfg.name;
    }

    // ==========================================
    // ANIMATION PHASES
    // ==========================================

    function setPhase(nextPhase) {
        phase = nextPhase;
        phaseStarted = performance.now();
    }

    function elapsed(now) {
        return now - phaseStarted;
    }

    function updateVehicle(now) {
        if (!vehicleElement || reduceMotion) return;

        const cfg = VEHICLES[currentVehicle];

        const time = elapsed(now);

        const vehicleWidth = cfg.width;

        // Use actual image ratio when available.
        const imageRatio =
            vehicleImage && vehicleImage.naturalWidth
                ? vehicleImage.naturalHeight /
                  vehicleImage.naturalWidth
                : 0.55;

        const vehicleHeight =
            vehicleWidth * imageRatio;

        const ground = height * 0.82;

        const startX = -vehicleWidth - 50;
        const endX = width + 50;

        let x = startX;
        let y = ground - vehicleHeight;

        let rotation = 0;
        let opacity = 1;

        if (phase === "wait") {
            opacity = 0;
            x = startX;

            if (time > 2500) {
                setPhase("enter");
            }
        }

        else if (phase === "enter") {
            const progress = clamp(
                time / 2300,
                0,
                1
            );

            const eased =
                1 - Math.pow(1 - progress, 3);

            x = startX +
                (width * 0.55 - startX) * eased;

            if (progress >= 1) {
                setPhase("burn");
            }
        }

        else if (phase === "burn") {
            x = width * 0.55;

            if (currentVehicle === "car") {
                // Simulated cinematic drift motion.
                rotation = Math.sin(time * 0.018) * 2.5;

                x += Math.sin(time * 0.012) * 7;

                if (Math.random() > 0.35) {
                    addSmoke(
                        x + vehicleWidth * 0.20,
                        ground - 8,
                        2
                    );
                }
            }

            else {
                // Simulated bike acceleration motion.
                x += Math.sin(time * 0.01) * 3;

                y -= Math.abs(
                    Math.sin(time * 0.012)
                ) * 4;

                if (Math.random() > 0.7) {
                    addSmoke(
                        x + vehicleWidth * 0.20,
                        ground - 5,
                        1
                    );
                }
            }

            if (time > 4300) {
                setPhase("exit");
            }
        }

        else if (phase === "exit") {
            const progress = clamp(
                time / 1800,
                0,
                1
            );

            x = width * 0.55 +
                (endX - width * 0.55) * progress;

            opacity = 1 - progress;

            if (progress >= 1) {
                const next =
                    currentVehicle === "bike"
                        ? "car"
                        : "bike";

                smokeParticles = [];

                loadVehicle(next);

                setPhase("wait");
            }
        }

        vehicleElement.style.opacity =
            String(opacity);

        vehicleElement.style.transform =
            `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)`;
    }

    // ==========================================
    // SYSTEM PANEL
    // ==========================================

    function createPanel() {
        if (document.getElementById("fx-panel")) return;

        const panel = document.createElement("div");

        panel.id = "fx-panel";
        panel.className = "fx-panel";

        Object.assign(panel.style, {
            position: "fixed",
            left: "22px",
            bottom: "22px",
            zIndex: "12",
            padding: "12px 15px",
            color: "#ff8a32",
            background: "rgba(8,10,14,.72)",
            border: "1px solid rgba(255,130,40,.25)",
            borderRadius: "8px",
            font: "11px monospace",
            letterSpacing: "1.5px",
            pointerEvents: "none",
            backdropFilter: "blur(10px)"
        });

        panel.innerHTML = `
            <div style="opacity:.55;margin-bottom:6px">
                SYSTEM / VEHICLE FX
            </div>

            <div id="fx-vehicle-name">
                KAWASAKI NINJA H2R
            </div>

            <div id="fx-status"
                 style="margin-top:6px;color:#aaa">
                SYSTEM READY
            </div>
        `;

        document.body.appendChild(panel);
    }

    function updatePanel() {
        const name = document.getElementById(
            "fx-vehicle-name"
        );

        const status = document.getElementById(
            "fx-status"
        );

        if (name) {
            name.textContent =
                VEHICLES[currentVehicle].name;
        }

        if (status) {
            status.textContent =
                reduceMotion
                    ? "STATIC DISPLAY"
                    : phase.toUpperCase();
        }
    }

    // ==========================================
    // RPM GAUGE
    // ==========================================

    function createGauge() {
        if (document.getElementById("fx-gauge")) return;

        const gauge = document.createElement("div");

        gauge.id = "fx-gauge";
        gauge.className = "fx-gauge";

        Object.assign(gauge.style, {
            position: "fixed",
            right: "22px",
            bottom: "22px",
            zIndex: "12",
            color: "#ff8a32",
            font: "11px monospace",
            letterSpacing: "1px",
            textAlign: "right",
            pointerEvents: "none",
            textShadow: "0 0 10px rgba(255,130,40,.5)"
        });

        gauge.innerHTML = `
            <div style="opacity:.6">
                ENGINE STATUS
            </div>

            <div id="fx-rpm"
                 style="font-size:22px;margin-top:4px">
                0000 RPM
            </div>
        `;

        document.body.appendChild(gauge);
    }

    function updateGauge(now) {
        const rpmElement =
            document.getElementById("fx-rpm");

        if (!rpmElement) return;

        let rpm = 900;

        if (phase === "enter") {
            rpm = 2500 +
                Math.sin(now * 0.01) * 400;
        }

        if (phase === "burn") {
            rpm = 6500 +
                Math.sin(now * 0.025) * 900;
        }

        if (phase === "exit") {
            rpm = 5000 -
                Math.sin(now * 0.01) * 500;
        }

        rpmElement.textContent =
            `${Math.round(rpm)
                .toString()
                .padStart(4, "0")} RPM`;
    }

    // ==========================================
    // MAIN ANIMATION LOOP
    // ==========================================

    function animate(now) {
        if (!running) {
            animationFrame = null;
            return;
        }

        drawRain();
        drawSmoke();

        if (!reduceMotion) {
            updateVehicle(now);
        }

        updatePanel();
        updateGauge(now);

        animationFrame =
            requestAnimationFrame(animate);
    }

    // ==========================================
    // RESIZE
    // ==========================================

    function resize() {
        resizeCanvases();

        const cfg = VEHICLES[currentVehicle];

        cfg.width = window.innerWidth < 760
            ? (currentVehicle === "bike" ? 190 : 230)
            : (currentVehicle === "bike" ? 280 : 360);

        if (vehicleElement) {
            vehicleElement.style.width =
                `${cfg.width}px`;
        }
    }

    // ==========================================
    // PUBLIC CONTROLS
    // ==========================================

    window.portfolioFX = {
        play() {
            running = true;

            if (reduceMotion) return;

            setPhase("enter");

            if (!animationFrame) {
                animationFrame =
                    requestAnimationFrame(animate);
            }
        },

        stop() {
            running = false;

            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
                animationFrame = null;
            }
        },

        currentVehicle() {
            return currentVehicle;
        },

        setVehicle(type) {
            if (!VEHICLES[type]) return;

            loadVehicle(type);
            smokeParticles = [];

            if (!reduceMotion) {
                setPhase("enter");
            }
        },

        toggleRain(enabled) {
            rainEnabled = Boolean(enabled);
        },

        toggleSmoke(enabled) {
            smokeEnabled = Boolean(enabled);
        }
    };

    // ==========================================
    // INITIALIZE
    // ==========================================

    function init() {
        setupCanvases();

        createVehicleElement();

        createPanel();

        createGauge();

        window.addEventListener("resize", resize);

        animationFrame =
            requestAnimationFrame(animate);

        console.log("Portfolio FX initialized.");
        console.log("Bike asset:", VEHICLE_ASSETS.bike);
        console.log("Car asset:", VEHICLE_ASSETS.car);
    }

    init();

})();
