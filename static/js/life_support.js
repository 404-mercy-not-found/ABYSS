"use strict";

let lifeHistory = [];
let lifeLastTime = -1;

function drawLifeSupport(p) {

    const canvas = $("life-display");
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, 1000, 350);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, 1000, 350);

    ctx.strokeStyle = "#172a35";
    ctx.lineWidth = 1;

    for (let x = 0; x < 1000; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 350);
        ctx.stroke();
    }

    for (let y = 0; y < 350; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1000, y);
        ctx.stroke();
    }

    const active = p.purification === "ACTIVE";

    const color = active
        ? "#58c6d8"
        : "#e5b65e";

    function unit(x, y, w, h, name, value) {

        ctx.fillStyle = "#14232d";
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.textAlign = "center";
        ctx.font = "15px monospace";
        ctx.fillStyle = "#b9cdd7";

        ctx.fillText(
            name, x + w / 2, y + 27
        );

        ctx.font = "bold 20px monospace";
        ctx.fillStyle = color;

        ctx.fillText(
            value, x + w / 2, y + 57
        );

    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(150, 170);
    ctx.lineTo(850, 170);
    ctx.lineTo(850, 285);
    ctx.lineTo(150, 285);
    ctx.lineTo(150, 170);
    ctx.stroke();

    unit(
        30, 125, 240, 90,
        "CABIN ENVIRONMENT",
        p.oxygen_percent.toFixed(2) + "% O2"
    );

    unit(
        380, 125, 240, 90,
        "AIR PURIFICATION",
        p.purification
    );

    unit(
        730, 125, 240, 90,
        "CONDITION MONITOR",
        p.condition
    );

    if (active) {

        const offset =
            (Math.max(0, lifeLastTime) * 80) % 700;

        ctx.fillStyle = "#55c99a";

        for (let i = 0; i < 7; i++) {

            const x = 150 +
                (offset + i * 100) % 700;

            ctx.beginPath();
            ctx.arc(x, 285, 4, 0, Math.PI * 2);
            ctx.fill();

        }

    }

    ctx.textAlign = "center";
    ctx.font = "14px monospace";
    ctx.fillStyle = "#8299a8";

    ctx.fillText(
        "SIMULATED ENVIRONMENTAL CIRCULATION",
        500, 45
    );

    ctx.fillText(
        "CABIN ENVIRONMENT MONITORING LOOP",
        500, 325
    );

}

function drawLifeChart() {

    const canvas = $("life-chart");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = "left";
    ctx.font = "12px monospace";

    for (let value = 0; value <= 100; value += 25) {

        const y = 25 +
            (100 - value) / 100 * (h - 50);

        ctx.strokeStyle = "#20343f";
        ctx.beginPath();
        ctx.moveTo(55, y);
        ctx.lineTo(w - 15, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.fillText(value, 10, y + 4);

    }

    ctx.fillStyle = "#58c6d8";
    ctx.fillText("TEMPERATURE (C)", 70, 15);

    ctx.fillStyle = "#55c99a";
    ctx.fillText("HUMIDITY (%)", 280, 15);

    if (lifeHistory.length < 2) return;

    function plot(key, color) {

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();

        lifeHistory.forEach((sample, i) => {

            const x = 55 + i /
                (lifeHistory.length - 1) * (w - 70);

            const y = 25 +
                (100 - sample[key]) / 100 * (h - 50);

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);

        });

        ctx.stroke();

    }

    plot("temperature", "#58c6d8");
    plot("humidity", "#55c99a");

}

function updateLifeSupport(data) {

    if (!data.life_support) return;

    const p = data.life_support;

    const oxygen =
        p.oxygen_percent.toFixed(2) + "%";

    const co2 =
        p.co2_percent.toFixed(3) + "%";

    const temperature =
        p.temperature_c.toFixed(2) + " C";

    const humidity =
        p.humidity_percent.toFixed(2) + "%";

    setText("life-oxygen", oxygen);
    setText("life-co2", co2);
    setText("life-temperature", temperature);
    setText("life-humidity", humidity);

    setText("life-o2-reading", oxygen);
    setText("life-co2-reading", co2);
    setText("life-temp-reading", temperature);
    setText("life-humidity-reading", humidity);

    setText("life-purification", p.purification);
    setText("life-condition", p.condition);

    setText(
        "life-power",
        p.purification === "ACTIVE"
            ? "AVAILABLE" : "UNAVAILABLE"
    );

    const color = p.condition === "NORMAL"
        ? "#55c99a" : "#e5b65e";

    $("life-condition").style.color = color;
    $("life-purification").style.color = color;
    $("life-power").style.color = color;

    setText(
        "life-alarms",
        p.alarms.length
            ? p.alarms.join(" | ")
            : "No active alarms"
    );

    $("life-alarms").style.color = color;

    if (data.simulation_time < lifeLastTime) {
        lifeHistory = [];
        lifeLastTime = -1;
    }

    if (data.simulation_time !== lifeLastTime) {

        lifeHistory.push({
            temperature: p.temperature_c,
            humidity: p.humidity_percent
        });

        if (lifeHistory.length > 300) {
            lifeHistory.shift();
        }

        lifeLastTime = data.simulation_time;

    }

    if (!$("life-workspace").hidden) {
        drawLifeSupport(p);
        drawLifeChart();
    }

}

