"use strict";

const $ = id => document.getElementById(id);

const depthHistory = [];
const maxSamples = 300;

let socket;
let reconnectTimer;
let lastSampleTime = -1;
let lastTelemetry = null;

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function logEvent(message) {
    const time = new Date().toLocaleTimeString("en-GB");
    const entry = document.createElement("div");

    entry.textContent = `[${time}] ${message}`;

    $("event-log").prepend(entry);

    while ($("event-log").children.length > 5) {
        $("event-log").lastElementChild.remove();
    }
}

function updateDashboard(data) {
    lastTelemetry = data;

    const sub = data.submarine;
    const env = data.environment;

    setText("depth", sub.depth_m.toFixed(2));
    setText("velocity", sub.vertical_speed_mps.toFixed(3));
    setText("pressure", sub.pressure_bar.toFixed(3));
    setText("mass", sub.mass_kg.toLocaleString("en-US"));

    setText("temperature",
        env.temperature_c.toFixed(2) + " °C");

    setText("density",
        env.density_kg_m3.toFixed(2) + " kg/m³");

    setText("pressure-mpa",
        env.pressure_mpa.toFixed(3) + " MPa");

    setText("light",
        env.light_percent.toFixed(4) + "%");

    setText("sim-time",
        data.simulation_time.toFixed(1) + " s");

    setText("run-status",
        data.running ? "SIMULATION RUNNING" : "PAUSED");

    $("run-status").style.color =
        data.running ? "#55c99a" : "#e5b65e";

    const fill = sub.ballast_percent / 100;
    const water = $("tank-water");

    water.setAttribute("height", 56 * fill);
    water.setAttribute("y", 178 - 56 * fill);

    if (data.simulation_time < lastSampleTime) {
        depthHistory.length = 0;
        lastSampleTime = -1;
    }

    if (data.simulation_time > lastSampleTime) {
        depthHistory.push({
            time: data.simulation_time,
            depth: sub.depth_m
        });

        lastSampleTime = data.simulation_time;

        if (depthHistory.length > maxSamples) {
            depthHistory.shift();
        }
    }

    drawDepthChart();
}

function drawDepthChart() {
    const canvas = $("depth-chart");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const left = 58;
    const right = 18;
    const top = 20;
    const bottom = 30;

    const plotW = w - left - right;
    const plotH = h - top - bottom;

    ctx.fillStyle = "#0a141c";
    ctx.fillRect(0, 0, w, h);

    if (!depthHistory.length) return;

    const depths = depthHistory.map(p => p.depth);

    const min = Math.max(0, Math.min(...depths) - 2);
    const max = Math.max(min + 5, Math.max(...depths) + 2);

    ctx.font = "11px Consolas";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 5; i++) {
        const y = top + plotH * i / 5;
        const value = min + (max - min) * i / 5;

        ctx.strokeStyle = "#263b48";
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(w - right, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.textAlign = "right";
        ctx.fillText(value.toFixed(1) + "m", left - 8, y + 4);
    }

    for (let i = 0; i <= 6; i++) {
        const x = left + plotW * i / 6;

        ctx.strokeStyle = "#1c303c";
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, h - bottom);
        ctx.stroke();
    }

    const startTime = depthHistory[0].time;
    const endTime = depthHistory[depthHistory.length - 1].time;
    const duration = Math.max(1, endTime - startTime);

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 2;
    ctx.beginPath();

    depthHistory.forEach((point, index) => {
        const x = left +
            (point.time - startTime) / duration * plotW;

        const y = top +
            (point.depth - min) / (max - min) * plotH;

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();

    ctx.fillStyle = "#8299a8";
    ctx.textAlign = "left";
    ctx.fillText(startTime.toFixed(1) + "s", left, h - 10);

    ctx.textAlign = "right";
    ctx.fillText(endTime.toFixed(1) + "s", w - right, h - 10);
}

function connectTelemetry() {
    clearTimeout(reconnectTimer);

    const protocol =
        location.protocol === "https:" ? "wss:" : "ws:";

    socket = new WebSocket(
        `${protocol}//${location.host}/ws`
    );

    socket.onopen = () => {
        setText("connection", "CONNECTED");
        $("connection").style.color = "#55c99a";
        logEvent("Telemetry connection established");
    };

    socket.onmessage = event => {
        try {
            updateDashboard(JSON.parse(event.data));
        } catch (error) {
            console.error("Telemetry error:", error);
        }
    };

    socket.onclose = () => {
        setText("connection", "DISCONNECTED");
        $("connection").style.color = "#e66a70";
        setText("run-status", "CONNECTION LOST");
        $("run-status").style.color = "#e66a70";

        reconnectTimer = setTimeout(connectTelemetry, 2000);
    };

    socket.onerror = () => socket.close();
}

async function command(endpoint, body = null) {
    try {
        const options = {
            method: "POST"
        };

        if (body !== null) {
            options.headers = {
                "Content-Type": "application/json"
            };

            options.body = JSON.stringify(body);
        }

        const response = await fetch(
            "/api/" + endpoint, options
        );

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();
        updateDashboard(data);

        return true;

    } catch (error) {
        logEvent("Command failed: " + error.message);
        setText("control-message", "Command failed");
        return false;
    }
}

async function applyBallast(value) {
    const success = await command("ballast", {
        fill: Number(value)
    });

    if (success) {
        setText("control-message",
            `Ballast command accepted: ${value}%`);

        logEvent(`Ballast set to ${value}%`);
    }
}

$("ballast-slider").addEventListener("input", event => {
    setText("ballast-value", event.target.value);
});

$("apply-ballast").addEventListener("click", () => {
    applyBallast($("ballast-slider").value);
});

document.querySelectorAll("[data-fill]").forEach(button => {
    button.addEventListener("click", () => {
        const value = button.dataset.fill;

        $("ballast-slider").value = value;
        setText("ballast-value", value);

        applyBallast(value);
    });
});

$("pause").addEventListener("click", async () => {
    if (await command("pause")) {
        logEvent("Simulation paused");
    }
});

$("resume").addEventListener("click", async () => {
    if (await command("resume")) {
        logEvent("Simulation resumed");
    }
});

$("reset").addEventListener("click", async () => {
    if (!confirm("Reset the submarine simulation?")) return;

    if (await command("reset")) {
        depthHistory.length = 0;
        lastSampleTime = -1;

        $("ballast-slider").value = 50;
        setText("ballast-value", "50");

        drawDepthChart();
        logEvent("Simulation reset");
    }
});

function updateClock() {
    setText("clock",
        new Date().toISOString().slice(11, 19) + " UTC");
}

setInterval(updateClock, 1000);
updateClock();
connectTelemetry();
