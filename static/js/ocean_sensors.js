"use strict";

let oceanProfile = [];
let oceanProfileLoading = false;
let oceanProfileRetryAt = 0;

async function loadOceanProfile() {

    if (oceanProfileLoading || oceanProfile.length)
        return;

    if (Date.now() < oceanProfileRetryAt)
        return;

    oceanProfileLoading = true;

    try {

        const response = await fetch("/api/ocean-profile");

        if (!response.ok)
            throw new Error("Profile request failed");

        const data = await response.json();

        oceanProfile = data.profile;

        if (lastTelemetry)
            updateOceanSensors(lastTelemetry);

    } catch (error) {

        console.error("Ocean profile:", error);

        oceanProfileRetryAt = Date.now() + 5000;

    } finally {

        oceanProfileLoading = false;

    }

}

function drawOceanSection(p) {

    const canvas = $("ocean-display");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const left = 80;
    const right = w - 25;
    const top = 45;
    const bottom = h - 40;

    const waterHeight = bottom - top;
    const maxDepth = Math.max(1, p.seabed_depth_m);

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, w, h);

    const gradient = ctx.createLinearGradient(
        0, top, 0, bottom
    );

    gradient.addColorStop(0, "#247b96");
    gradient.addColorStop(0.15, "#17475e");
    gradient.addColorStop(0.45, "#0c2639");
    gradient.addColorStop(1, "#050b11");

    ctx.fillStyle = gradient;

    ctx.fillRect(
        left, top,
        right - left, waterHeight
    );

    ctx.font = "13px monospace";
    ctx.textAlign = "right";

    for (let depth = 0; depth <= maxDepth; depth += 100) {

        const y = top +
            depth / maxDepth * waterHeight;

        ctx.strokeStyle = "#315566";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);

        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();

        ctx.setLineDash([]);

        ctx.fillStyle = "#8299a8";
        ctx.fillText(depth + " m", left - 10, y + 4);

    }

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.stroke();

    ctx.fillStyle = "#34464e";
    ctx.fillRect(left, bottom, right - left, 20);

    ctx.fillStyle = "#8299a8";
    ctx.textAlign = "center";

    ctx.fillText(
        "SIMULATED SEABED",
        (left + right) / 2, bottom + 15
    );

    const vesselX = 360;

    const vesselY = top +
        Math.min(1, p.depth_m / maxDepth)
        * waterHeight;

    ctx.save();

    ctx.translate(vesselX, vesselY);

    ctx.fillStyle = "#7896a6";
    ctx.strokeStyle = "#b5dce5";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.ellipse(0, 0, 60, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(-12, -27, 25, 14);

    ctx.beginPath();
    ctx.moveTo(-50, -4);
    ctx.lineTo(-72, -18);
    ctx.lineTo(-72, 18);
    ctx.lineTo(-50, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = "#55c99a";
    ctx.setLineDash([5, 5]);

    ctx.beginPath();
    ctx.moveTo(vesselX + 65, vesselY);
    ctx.lineTo(right, vesselY);
    ctx.stroke();

    ctx.setLineDash([]);

    ctx.textAlign = "right";
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#55c99a";

    ctx.fillText(
        "DEPTH: " + p.depth_m.toFixed(2) + " m",
        right - 10,
        Math.max(top + 18, vesselY - 10)
    );

    const clearanceX = 610;

    ctx.strokeStyle = "#58c6d8";
    ctx.setLineDash([6, 6]);

    ctx.beginPath();
    ctx.moveTo(clearanceX, vesselY);
    ctx.lineTo(clearanceX, bottom);
    ctx.stroke();

    ctx.setLineDash([]);

    ctx.textAlign = "left";
    ctx.fillStyle = "#58c6d8";
    ctx.font = "15px monospace";

    ctx.fillText(
        p.seabed_clearance_m.toFixed(2) + " m",
        clearanceX + 15,
        (vesselY + bottom) / 2
    );

    ctx.font = "12px monospace";

    ctx.fillText(
        "VERTICAL CLEARANCE",
        clearanceX + 15,
        (vesselY + bottom) / 2 + 20
    );

    ctx.fillStyle = "#8299a8";
    ctx.fillText("OCEAN SURFACE", left, 25);

}

function drawOceanProfile(id, key, unit, maxValue, color, depth) {

    const canvas = $(id);
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const left = 65;
    const right = w - 25;
    const top = 35;
    const bottom = h - 35;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, w, h);

    ctx.font = "12px monospace";

    if (!oceanProfile.length) {

        ctx.fillStyle = "#8299a8";
        ctx.textAlign = "center";

        ctx.fillText(
            "LOADING PROFILE", w / 2, h / 2
        );

        return;

    }

    const maxDepth =
        oceanProfile[oceanProfile.length - 1].depth_m;

    ctx.textAlign = "right";

    for (let d = 0; d <= maxDepth; d += 200) {

        const y = top +
            d / maxDepth * (bottom - top);

        ctx.strokeStyle = "#20343f";

        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.fillText(d + "m", left - 8, y + 4);

    }

    ctx.textAlign = "center";

    for (let i = 0; i <= 4; i++) {

        const value = maxValue * i / 4;

        const x = left +
            i / 4 * (right - left);

        ctx.strokeStyle = "#20343f";

        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";

        ctx.fillText(
            value.toFixed(1),
            x, bottom + 18
        );

    }

    ctx.fillStyle = color;
    ctx.fillText(unit, (left + right) / 2, 20);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;

    ctx.beginPath();

    oceanProfile.forEach((sample, i) => {

        const x = left +
            sample[key] / maxValue * (right - left);

        const y = top +
            sample.depth_m / maxDepth * (bottom - top);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);

    });

    ctx.stroke();

    const currentY = top +
        Math.min(1, depth / maxDepth) * (bottom - top);

    ctx.strokeStyle = "#55c99a";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);

    ctx.beginPath();
    ctx.moveTo(left, currentY);
    ctx.lineTo(right, currentY);
    ctx.stroke();

    ctx.setLineDash([]);

}

function updateOceanSensors(data) {

    if (!data.ocean_sensors) return;

    const p = data.ocean_sensors;

    setText("ocean-temperature",
        p.temperature_c.toFixed(2) + " C");

    setText("ocean-density",
        p.density_kg_m3.toFixed(2) + " kg/m3");

    setText("ocean-pressure",
        p.pressure_bar.toFixed(2) + " bar");

    setText("ocean-light",
        p.light_percent.toFixed(3) + "%");

    setText("ocean-depth",
        p.depth_m.toFixed(2) + " m");

    setText("ocean-seabed",
        p.seabed_depth_m.toFixed(2) + " m");

    setText("ocean-clearance",
        p.seabed_clearance_m.toFixed(2) + " m");

    setText("ocean-salinity",
        p.salinity_ppt.toFixed(1) + " ppt");

    setText("ocean-mpa",
        p.pressure_mpa.toFixed(3) + " MPa");

    setText("ocean-optical", p.optical_condition);
    setText("ocean-condition", p.sensor_condition);

    $("ocean-condition").style.color = "#55c99a";

    $("ocean-light-bar").style.width =
        p.light_percent + "%";

    if (!$("ocean-workspace").hidden) {

        loadOceanProfile();

        drawOceanSection(p);

        drawOceanProfile(
            "ocean-temp-profile",
            "temperature_c", "TEMPERATURE (C)",
            25, "#58c6d8", p.depth_m
        );

        drawOceanProfile(
            "ocean-pressure-profile",
            "pressure_bar", "PRESSURE (bar)",
            100, "#e5b65e", p.depth_m
        );

        drawOceanProfile(
            "ocean-light-profile",
            "light_percent", "NATURAL LIGHT (%)",
            100, "#55c99a", p.depth_m
        );

    }

}

