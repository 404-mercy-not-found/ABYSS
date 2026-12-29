"use strict";

const propulsionHistory = [];

let propulsionLastTime = -1;
let propellerAngle = 0;
let propulsionInitialized = false;

function drawPropulsion(p) {

    const canvas = $("propulsion-display");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const color = p.condition === "HIGH LOAD"
        ? "#e5b65e"
        : "#58c6d8";

    ctx.fillStyle = "#080f15";
    ctx.fillRect(0, 0, w, h);

    // Background grid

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

    // Illustrative electric motor

    ctx.strokeStyle = color;
    ctx.fillStyle = "#19333e";
    ctx.lineWidth = 3;

    ctx.fillRect(100, 95, 330, 160);
    ctx.strokeRect(100, 95, 330, 160);

    for (let x = 120; x < 430; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 105);
        ctx.lineTo(x, 245);
        ctx.stroke();
    }

    // Drive shaft

    ctx.fillRect(430, 155, 340, 40);
    ctx.strokeRect(430, 155, 340, 40);

    // Bearing housing

    ctx.fillRect(550, 125, 85, 100);
    ctx.strokeRect(550, 125, 85, 100);

    // Stylized rotating propeller

    ctx.save();

    ctx.translate(800, 175);
    ctx.rotate(propellerAngle);

    for (let i = 0; i < 3; i++) {

        ctx.rotate(Math.PI * 2 / 3);

        ctx.beginPath();
        ctx.moveTo(0, 0);

        ctx.bezierCurveTo(
            -35, -40, -55, -120, -10, -125
        );

        ctx.bezierCurveTo(
            45, -120, 35, -40, 0, 0
        );

        ctx.fill();
        ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Equipment labels

    ctx.fillStyle = color;
    ctx.font = "17px monospace";
    ctx.textAlign = "center";

    ctx.fillText("ELECTRIC MOTOR M-01", 265, 75);
    ctx.fillText("DRIVE SHAFT", 590, 110);
    ctx.fillText("PROPELLER", 800, 330);

    ctx.fillText(
        p.motor_rpm.toFixed(0) + " RPM",
        265, 290
    );

    ctx.restore();
}


function drawPropulsionChart() {

    const canvas = $("propulsion-chart");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#080f15";
    ctx.fillRect(0, 0, w, h);

    ctx.font = "12px monospace";

    for (let value = 0; value <= 100; value += 25) {

        const y = h - 20 -
            value / 100 * (h - 40);

        ctx.strokeStyle = "#20343f";

        ctx.beginPath();
        ctx.moveTo(55, y);
        ctx.lineTo(w - 10, y);
        ctx.stroke();

        ctx.fillStyle = "#8299a8";
        ctx.fillText(value + " kW", 5, y + 4);
    }

    if (propulsionHistory.length < 2) return;

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 2;

    ctx.beginPath();

    propulsionHistory.forEach((value, index) => {

        const x = 55 + index /
            (propulsionHistory.length - 1) *
            (w - 65);

        const y = h - 20 -
            value / 100 * (h - 40);

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();
}


function updatePropulsion(data) {

    const p = data.propulsion;

    if (!p) return;

    setText("prop-rpm", p.motor_rpm.toFixed(0));
    setText("prop-speed", p.speed_knots.toFixed(2));
    setText("prop-temp", p.motor_temperature_c.toFixed(1));
    setText("prop-power", p.power_kw.toFixed(2));

    setText("prop-load",
        p.torque_index_percent.toFixed(1) + "%");

    setText("prop-condition", p.condition);
    setText("prop-direction", p.direction);

    setText("prop-actual",
        p.throttle_percent.toFixed(1) + "%");

    $("prop-load-bar").style.width =
        p.torque_index_percent + "%";

    $("prop-condition").style.color =
        p.condition === "HIGH LOAD"
        ? "#e5b65e"
        : "#55c99a";

    if (!propulsionInitialized ||
        data.simulation_time < propulsionLastTime) {

        $("prop-slider").value =
            p.throttle_percent;

        setText("prop-command",
            p.throttle_percent + "%");

        propulsionInitialized = true;
    }

    if (data.simulation_time < propulsionLastTime) {

        propulsionHistory.length = 0;
        propulsionLastTime = -1;
        propellerAngle = 0;
    }

    if (data.simulation_time > propulsionLastTime) {

        // Stylized animation, not literal RPM

        propellerAngle +=
            p.throttle_percent * 0.002;

        propulsionHistory.push(p.power_kw);

        if (propulsionHistory.length > 300) {
            propulsionHistory.shift();
        }

        propulsionLastTime = data.simulation_time;
    }

    if (!$("propulsion-workspace").hidden) {

        drawPropulsion(p);
        drawPropulsionChart();
    }
}


$("prop-slider").addEventListener("input", () => {

    setText(
        "prop-command",
        $("prop-slider").value + "%"
    );
});


async function applyPropulsion(value) {

    $("prop-slider").value = value;

    setText("prop-command", value + "%");

    const accepted = await command(
        "propulsion",
        {throttle: Number(value)}
    );

    setText(
        "prop-message",
        accepted
        ? "Throttle command accepted"
        : "Throttle command failed"
    );
}


$("prop-apply").addEventListener("click", () => {

    applyPropulsion(
        Number($("prop-slider").value)
    );
});


document.querySelectorAll("[data-prop]")
    .forEach(button => {

        button.addEventListener("click", () => {

            applyPropulsion(
                Number(button.dataset.prop)
            );
        });
    });
