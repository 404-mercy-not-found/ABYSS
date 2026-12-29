"use strict";

const navigationTrail = [];

let mapScale = 3;
let mapCentreX = 0;
let mapCentreY = 0;
let followVessel = true;
let navLastTime = -1;
let navInitialized = false;

function drawNavigationMap(sub) {
    const canvas = $("navigation-map");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    if (followVessel) {
        mapCentreX = sub.position_x_m;
        mapCentreY = sub.position_y_m;
    }

    function screenX(x) {
        return w / 2 + (x - mapCentreX) * mapScale;
    }

    function screenY(y) {
        return h / 2 - (y - mapCentreY) * mapScale;
    }

    ctx.fillStyle = "#08141d";
    ctx.fillRect(0, 0, w, h);

    // Adaptive coordinate grid
    const interval = mapScale >= 2 ? 25 :
                     mapScale >= 0.5 ? 100 : 500;

    const left = mapCentreX - w / (2 * mapScale);
    const right = mapCentreX + w / (2 * mapScale);
    const bottom = mapCentreY - h / (2 * mapScale);
    const top = mapCentreY + h / (2 * mapScale);

    ctx.lineWidth = 1;
    ctx.font = "11px Consolas";

    for (
        let x = Math.floor(left / interval) * interval;
        x <= right;
        x += interval
    ) {
        const sx = screenX(x);

        ctx.strokeStyle = "#203642";
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();

        ctx.fillStyle = "#607d8c";
        ctx.fillText(x.toFixed(0) + " E", sx + 5, 16);
    }

    for (
        let y = Math.floor(bottom / interval) * interval;
        y <= top;
        y += interval
    ) {
        const sy = screenY(y);

        ctx.strokeStyle = "#203642";
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();

        ctx.fillStyle = "#607d8c";
        ctx.fillText(y.toFixed(0) + " N", 8, sy - 5);
    }

    // Recorded vessel trail
    ctx.strokeStyle = "#4098ac";
    ctx.lineWidth = 2;
    ctx.beginPath();

    navigationTrail.forEach((point, index) => {
        const x = screenX(point.x);
        const y = screenY(point.y);

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();

    const vx = screenX(sub.position_x_m);
    const vy = screenY(sub.position_y_m);

    // Vessel position indicator
    ctx.strokeStyle = "#356575";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(vx, vy, 30, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(vx, vy, 45, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(sub.heading_deg * Math.PI / 180);

    ctx.fillStyle = "#58c6d8";
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(10, 15);
    ctx.lineTo(0, 8);
    ctx.lineTo(-10, 15);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "#dce7ed";
    ctx.font = "13px Consolas";
    ctx.fillText("ABYSS-01", vx + 38, vy - 15);

    ctx.fillStyle = "#8299a8";
    ctx.fillText(
        "DEPTH " + sub.depth_m.toFixed(1) + " m",
        vx + 38, vy + 5
    );

    ctx.fillText(
        "SPD " + sub.speed_knots.toFixed(2) + " kn",
        vx + 38, vy + 23
    );

    // North indicator
    ctx.strokeStyle = "#b9cdd7";
    ctx.fillStyle = "#b9cdd7";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(w - 40, 80);
    ctx.lineTo(w - 40, 35);
    ctx.lineTo(w - 46, 45);
    ctx.moveTo(w - 40, 35);
    ctx.lineTo(w - 34, 45);
    ctx.stroke();

    ctx.fillText("N", w - 44, 27);

    // Scale indicator
    const scaleMetres = interval;
    const scalePixels = scaleMetres * mapScale;

    ctx.strokeStyle = "#8299a8";
    ctx.beginPath();
    ctx.moveTo(25, h - 25);
    ctx.lineTo(25 + scalePixels, h - 25);
    ctx.moveTo(25, h - 30);
    ctx.lineTo(25, h - 20);
    ctx.moveTo(25 + scalePixels, h - 30);
    ctx.lineTo(25 + scalePixels, h - 20);
    ctx.stroke();

    ctx.fillText(
        scaleMetres + " m", 25, h - 35
    );
}

function drawCompass(heading) {
    const canvas = $("heading-compass");
    const ctx = canvas.getContext("2d");

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 118;

    ctx.fillStyle = "#08141d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#456574";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let angle = 0; angle < 360; angle += 5) {
        const rad = angle * Math.PI / 180;
        const length = angle % 30 === 0 ? 14 : 6;

        ctx.strokeStyle = "#8299a8";
        ctx.beginPath();

        ctx.moveTo(
            cx + Math.sin(rad) * radius,
            cy - Math.cos(rad) * radius
        );

        ctx.lineTo(
            cx + Math.sin(rad) * (radius - length),
            cy - Math.cos(rad) * (radius - length)
        );

        ctx.stroke();
    }

    ctx.font = "16px Consolas";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#dce7ed";

    [["N", 0], ["E", 90], ["S", 180], ["W", 270]]
        .forEach(([label, angle]) => {
            const rad = angle * Math.PI / 180;

            ctx.fillText(
                label,
                cx + Math.sin(rad) * 87,
                cy - Math.cos(rad) * 87
            );
        });

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(heading * Math.PI / 180);

    ctx.fillStyle = "#58c6d8";
    ctx.beginPath();
    ctx.moveTo(0, -76);
    ctx.lineTo(12, 15);
    ctx.lineTo(0, 5);
    ctx.lineTo(-12, 15);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "#dce7ed";
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "20px Consolas";
    ctx.fillStyle = "#58c6d8";
    ctx.fillText(
        heading.toFixed(1) + "°", cx, cy + 42
    );
}

function drawAttitude(pitch, roll) {
    const canvas = $("attitude-display");
    const ctx = canvas.getContext("2d");

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 100;

    ctx.fillStyle = "#08141d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-roll * Math.PI / 180);

    const offset = pitch * 3;

    ctx.fillStyle = "#234b60";
    ctx.fillRect(-300, -300, 600, 300 + offset);

    ctx.fillStyle = "#172a35";
    ctx.fillRect(-300, offset, 600, 300);

    ctx.strokeStyle = "#b9cdd7";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(-300, offset);
    ctx.lineTo(300, offset);
    ctx.stroke();

    ctx.font = "11px Consolas";
    ctx.fillStyle = "#b9cdd7";

    for (let angle = -20; angle <= 20; angle += 5) {
        if (angle === 0) continue;

        const y = offset - angle * 3;
        const length = angle % 10 === 0 ? 35 : 18;

        ctx.beginPath();
        ctx.moveTo(-length, y);
        ctx.lineTo(length, y);
        ctx.stroke();

        if (angle % 10 === 0) {
            ctx.fillText(angle, length + 6, y + 4);
        }
    }

    ctx.restore();

    ctx.strokeStyle = "#8299a8";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(cx - 65, cy);
    ctx.lineTo(cx - 20, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx + 20, cy);
    ctx.lineTo(cx + 65, cy);
    ctx.stroke();
}

function updateNavigation(data) {
    const sub = data.submarine;

    if (sub.heading_deg === undefined) return;

    if (!navInitialized) {
        $("heading-slider").value =
            sub.heading_target_deg;

        $("throttle-slider").value =
            sub.throttle_percent;

        setText("heading-target",
            sub.heading_target_deg + " degrees");

        setText("throttle-value",
            sub.throttle_percent);

        navInitialized = true;
    }

    setText("nav-heading",
        sub.heading_deg.toFixed(1) + "°");

    setText("nav-speed",
        sub.speed_knots.toFixed(2));

    setText("nav-pitch",
        sub.pitch_deg.toFixed(2) + "°");

    setText("nav-roll",
        sub.roll_deg.toFixed(2) + "°");

    setText("nav-x",
        sub.position_x_m.toFixed(2) + " m");

    setText("nav-y",
        sub.position_y_m.toFixed(2) + " m");

    setText("nav-depth",
        sub.depth_m.toFixed(2) + " m");

    setText("nav-seabed",
        sub.seabed_depth_m.toFixed(1) + " m");

    setText("nav-clearance",
        sub.seabed_clearance_m.toFixed(2) + " m");

    setText("nav-current",
        Math.hypot(
            sub.current_x_mps,
            sub.current_y_mps
        ).toFixed(3) + " m/s");

    setText("nav-vertical-speed",
        sub.vertical_speed_mps.toFixed(3) + " m/s");

    setText("nav-actual-throttle",
        sub.throttle_percent.toFixed(1) + "%");

    if (data.simulation_time < navLastTime) {
        navigationTrail.length = 0;
        navLastTime = -1;
        navInitialized = false;
    }

    if (data.simulation_time > navLastTime) {
        navigationTrail.push({
            x: sub.position_x_m,
            y: sub.position_y_m
        });

        navLastTime = data.simulation_time;

        if (navigationTrail.length > 3000) {
            navigationTrail.shift();
        }
    }

    if (!$("navigation-workspace").hidden) {
        drawNavigationMap(sub);
        drawCompass(sub.heading_deg);
        drawAttitude(sub.pitch_deg, sub.roll_deg);
    }
}

async function applyHeading(value) {
    if (await command("heading", {
        heading: Number(value)
    })) {
        setText("nav-command-message",
            "Heading accepted: " + value + "°");

        logEvent("Heading set to " + value + "°");
    }
}

async function applyThrottle(value) {
    if (await command("propulsion", {
        throttle: Number(value)
    })) {
        setText("nav-command-message",
            "Throttle accepted: " + value + "%");

        logEvent("Throttle set to " + value + "%");
    }
}

$("heading-slider").addEventListener("input", event => {
    setText("heading-target",
        event.target.value + " degrees");
});

$("throttle-slider").addEventListener("input", event => {
    setText("throttle-value", event.target.value);
});

$("apply-heading").addEventListener("click", () => {
    applyHeading($("heading-slider").value);
});

$("apply-throttle").addEventListener("click", () => {
    applyThrottle($("throttle-slider").value);
});

document.querySelectorAll("[data-heading]").forEach(button => {
    button.addEventListener("click", () => {
        const value = button.dataset.heading;

        $("heading-slider").value = value;
        setText("heading-target", value + " degrees");

        applyHeading(value);
    });
});

document.querySelectorAll("[data-throttle]").forEach(button => {
    button.addEventListener("click", () => {
        const value = button.dataset.throttle;

        $("throttle-slider").value = value;
        setText("throttle-value", value);

        applyThrottle(value);
    });
});

function redrawMap() {
    if (lastTelemetry) {
        drawNavigationMap(lastTelemetry.submarine);
    }
}

$("map-zoom-in").addEventListener("click", () => {
    mapScale = Math.min(20, mapScale * 1.4);
    redrawMap();
});

$("map-zoom-out").addEventListener("click", () => {
    mapScale = Math.max(0.1, mapScale / 1.4);
    redrawMap();
});

$("map-centre").addEventListener("click", () => {
    followVessel = true;
    redrawMap();
});

$("map-clear").addEventListener("click", () => {
    navigationTrail.length = 0;
    redrawMap();
});

// Interactive map panning
const navCanvas = $("navigation-map");

let draggingMap = false;
let previousX = 0;
let previousY = 0;

navCanvas.style.cursor = "grab";
navCanvas.style.touchAction = "none";

navCanvas.addEventListener("pointerdown", event => {
    draggingMap = true;
    followVessel = false;

    previousX = event.clientX;
    previousY = event.clientY;

    navCanvas.setPointerCapture(event.pointerId);
    navCanvas.style.cursor = "grabbing";
});

navCanvas.addEventListener("pointermove", event => {
    if (!draggingMap) return;

    const rect = navCanvas.getBoundingClientRect();

    mapCentreX -= (
        (event.clientX - previousX)
        * navCanvas.width / rect.width
    ) / mapScale;

    mapCentreY += (
        (event.clientY - previousY)
        * navCanvas.height / rect.height
    ) / mapScale;

    previousX = event.clientX;
    previousY = event.clientY;

    redrawMap();
});

function stopMapDrag() {
    draggingMap = false;
    navCanvas.style.cursor = "grab";
}

navCanvas.addEventListener("pointerup", stopMapDrag);
navCanvas.addEventListener("pointercancel", stopMapDrag);

navCanvas.addEventListener("wheel", event => {
    event.preventDefault();

    mapScale = Math.max(
        0.1,
        Math.min(
            20,
            mapScale * (event.deltaY < 0 ? 1.15 : 0.87)
        )
    );

    redrawMap();
}, { passive: false });
