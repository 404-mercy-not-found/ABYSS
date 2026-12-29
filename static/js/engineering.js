"use strict";

const engineeringHistory = [];
let engineeringLastTime = -1;

function engineeringColor(condition) {

    if (condition === "CRITICAL") return "#ef5350";
    if (condition === "WARNING") return "#e5b65e";

    return "#55c99a";
}

function drawHull(engineering) {

    const canvas = $("hull-display");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const color = engineeringColor(
        engineering.condition
    );

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#080f15";
    ctx.fillRect(0, 0, w, h);

    // Engineering background grid

    ctx.strokeStyle = "#20343f";
    ctx.lineWidth = 1;

    for (let x = 0; x < w; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }

    for (let y = 0; y < h; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    ctx.save();

    ctx.scale(w / 1000, h / 350);

    // Illustrative hull outline

    ctx.strokeStyle = color;
    ctx.fillStyle = color + "20";
    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(100, 175);
    ctx.bezierCurveTo(
        130, 95, 210, 95, 300, 95
    );

    ctx.lineTo(780, 95);

    ctx.bezierCurveTo(
        880, 95, 940, 145, 960, 175
    );

    ctx.bezierCurveTo(
        940, 205, 880, 255, 780, 255
    );

    ctx.lineTo(300, 255);

    ctx.bezierCurveTo(
        210, 255, 130, 255, 100, 175
    );

    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sail

    ctx.beginPath();
    ctx.moveTo(390, 95);
    ctx.lineTo(415, 45);
    ctx.lineTo(500, 45);
    ctx.lineTo(540, 95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail

    ctx.beginPath();
    ctx.moveTo(100, 175);
    ctx.lineTo(35, 115);
    ctx.lineTo(50, 175);
    ctx.lineTo(35, 235);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Illustrative monitoring sections

    for (let x = 220; x <= 820; x += 100) {

        ctx.beginPath();
        ctx.moveTo(x, 100);
        ctx.lineTo(x, 250);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, 175, 7, 0, Math.PI * 2);

        ctx.fillStyle = color;
        ctx.fill();
    }

    ctx.font = "15px monospace";
    ctx.fillStyle = color;
    ctx.textAlign = "center";

    ctx.fillText(
        "STRUCTURAL CONDITION: " +
        engineering.condition,
        500, 300
    );

    ctx.restore();
}


function drawEngineeringChart() {

    const canvas = $("engineering-chart");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#080f15";
    ctx.fillRect(0, 0, w, h);

    ctx.font = "12px monospace";

    for (let value = 0; value <= 100; value += 25) {

        const y = h - 20 - value / 100 * (h - 40);

        ctx.strokeStyle = "#20343f";

        ctx.beginPath();
        ctx.moveTo(45, y);
        ctx.lineTo(w - 10, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.fillText(value + "%", 5, y + 4);
    }

    if (engineeringHistory.length < 2) return;

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 2;

    ctx.beginPath();

    engineeringHistory.forEach((value, index) => {

        const x = 45 + index / (
            engineeringHistory.length - 1
        ) * (w - 55);

        const y = h - 20 -
            value / 100 * (h - 40);

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();
}


function updateEngineering(data) {

    const e = data.engineering;

    if (!e) return;

    setText("eng-external",
        e.external_pressure_bar.toFixed(3));

    setText("eng-internal",
        e.internal_pressure_bar.toFixed(3));

    setText("eng-differential",
        e.differential_pressure_bar.toFixed(3));

    setText("eng-integrity",
        e.integrity_percent.toFixed(1));

    setText("eng-load",
        e.structural_load_index.toFixed(2) + "%");

    setText("eng-condition", e.condition);

    const color = engineeringColor(e.condition);

    $("eng-condition").style.color = color;

    $("engineering-load-bar").style.width =
        e.structural_load_index + "%";

    $("engineering-load-bar").style.background =
        color;

    $("eng-alarms").textContent =
        e.alarms.length
        ? e.alarms.join(" | ")
        : "NO ACTIVE STRUCTURAL ALARMS";

    $("eng-alarms").style.color = color;

    if (data.simulation_time < engineeringLastTime) {
        engineeringHistory.length = 0;
        engineeringLastTime = -1;
    }

    if (data.simulation_time > engineeringLastTime) {

        engineeringHistory.push(
            e.structural_load_index
        );

        if (engineeringHistory.length > 300) {
            engineeringHistory.shift();
        }

        engineeringLastTime = data.simulation_time;
    }

    if (!$("engineering-workspace").hidden) {

        drawHull(e);
        drawEngineeringChart();
    }
}
