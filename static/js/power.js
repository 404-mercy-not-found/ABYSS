"use strict";

let powerHistory = [];
let powerLastTime = -1;

function powerColor(condition) {
    if (condition === "DEPLETED") return "#ef5350";
    if (condition === "CRITICAL") return "#ef5350";
    if (condition === "WARNING") return "#e5b65e";
    return "#55c99a";
}

function drawPowerSystem(p) {

    const canvas = $("power-display");
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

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

    function equipment(x, y, w, h, name, value, color) {

        ctx.fillStyle = "#14232d";
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.textAlign = "center";
        ctx.font = "14px monospace";
        ctx.fillStyle = "#b9cdd7";
        ctx.fillText(name, x + w / 2, y + 25);

        ctx.font = "bold 20px monospace";
        ctx.fillStyle = color;
        ctx.fillText(value, x + w / 2, y + 53);
    }

    const color = powerColor(p.condition);

    equipment(
        30, 125, 200, 90,
        "BATTERY BANK",
        p.charge_percent.toFixed(2) + "%",
        color
    );

    equipment(
        330, 125, 210, 90,
        "DISTRIBUTION BUS",
        p.total_demand_kw.toFixed(2) + " kW",
        "#58c6d8"
    );

    const loads = [
        ["PROPULSION", p.propulsion_kw],
        ["LIFE SUPPORT", p.life_support_kw],
        ["ELECTRONICS", p.electronics_kw],
        ["AUXILIARY", p.auxiliary_kw]
    ];

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(230, 170);
    ctx.lineTo(330, 170);
    ctx.moveTo(540, 170);
    ctx.lineTo(650, 170);
    ctx.moveTo(650, 45);
    ctx.lineTo(650, 300);
    ctx.stroke();

    loads.forEach((load, i) => {

        const y = 10 + i * 85;

        ctx.strokeStyle = load[1] > 0
            ? "#58c6d8" : "#344854";

        ctx.beginPath();
        ctx.moveTo(650, y + 35);
        ctx.lineTo(740, y + 35);
        ctx.stroke();

        equipment(
            740, y, 230, 70,
            load[0],
            load[1].toFixed(2) + " kW",
            load[1] > 0 ? "#58c6d8" : "#607581"
        );

    });

}

function drawPowerChart() {

    const canvas = $("power-chart");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, w, h);

    ctx.font = "12px monospace";
    ctx.textAlign = "left";

    for (let value = 0; value <= 100; value += 25) {

        const y = 15 + (100 - value) / 100 * (h - 40);

        ctx.strokeStyle = "#20343f";
        ctx.beginPath();
        ctx.moveTo(55, y);
        ctx.lineTo(w - 15, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.fillText(value + "%", 5, y + 4);
    }

    if (powerHistory.length < 2) return;

    ctx.strokeStyle = "#55c99a";
    ctx.lineWidth = 2;
    ctx.beginPath();

    powerHistory.forEach((value, i) => {

        const x = 55 + i /
            (powerHistory.length - 1) * (w - 70);

        const y = 15 +
            (100 - value) / 100 * (h - 40);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);

    });

    ctx.stroke();

}

function updatePower(data) {

    if (!data.power) return;

    const p = data.power;

    setText("power-charge", p.charge_percent.toFixed(2) + "%");
    setText("power-energy", p.remaining_kwh.toFixed(2) + " kWh");
    setText("power-demand", p.total_demand_kw.toFixed(2) + " kW");
    setText("power-endurance", p.estimated_endurance_hours.toFixed(2) + " h");

    setText("power-soc", p.charge_percent.toFixed(3) + "%");
    setText("power-capacity", p.capacity_kwh + " kWh");
    setText("power-consumed", p.consumed_kwh.toFixed(5) + " kWh");
    setText("power-condition", p.condition);

    setText("power-motor", p.propulsion_kw.toFixed(2) + " kW");
    setText("power-life", p.life_support_kw.toFixed(2) + " kW");
    setText("power-electronics", p.electronics_kw.toFixed(2) + " kW");
    setText("power-auxiliary", p.auxiliary_kw.toFixed(2) + " kW");

    const color = powerColor(p.condition);

    $("power-charge-bar").style.width =
        p.charge_percent + "%";

    $("power-charge-bar").style.background = color;
    $("power-condition").style.color = color;

    setText(
        "power-alarms",
        p.alarms.length
            ? p.alarms.join(" | ")
            : "No active alarms"
    );

    $("power-alarms").style.color = color;

    if (data.simulation_time < powerLastTime) {
        powerHistory = [];
        powerLastTime = -1;
    }

    if (data.simulation_time !== powerLastTime) {

        powerHistory.push(p.charge_percent);

        if (powerHistory.length > 300) {
            powerHistory.shift();
        }

        powerLastTime = data.simulation_time;
    }

    if (!$("power-workspace").hidden) {
        drawPowerSystem(p);
        drawPowerChart();
    }

}

