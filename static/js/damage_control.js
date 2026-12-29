"use strict";

const damageNames = {
    propulsion: "PROPULSION",
    power: "POWER SYSTEMS",
    life_support: "LIFE SUPPORT",
    ocean_sensors: "OCEAN SENSORS",
    communications: "COMMUNICATIONS",
    auxiliary: "AUXILIARY"
};

function drawDamageControl(p) {

    const canvas = $("damage-display");
    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#8299a8";
    ctx.font = "15px monospace";
    ctx.textAlign = "center";

    ctx.fillText(
        "VIRTUAL EQUIPMENT DIAGNOSTICS",
        w / 2, 30
    );

    ctx.fillStyle = "#14242e";
    ctx.strokeStyle = "#7896a6";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.roundRect(25, 65, w - 50, 220, 35);
    ctx.fill();
    ctx.stroke();

    const systems = Object.entries(p.systems);

    systems.forEach(([system, status], i) => {

        const x = 45 + i * 153;
        const y = 95;

        const color = status === "NORMAL"
            ? "#55c99a"
            : "#ef5350";

        ctx.fillStyle = color + "18";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.roundRect(x, y, 145, 160, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;

        ctx.beginPath();
        ctx.arc(
            x + 72.5, y + 30,
            8, 0, Math.PI * 2
        );
        ctx.fill();

        ctx.font = "12px monospace";
        ctx.textAlign = "center";

        ctx.fillText(
            damageNames[system],
            x + 72.5, y + 75
        );

        ctx.font = "bold 17px monospace";

        ctx.fillText(
            status,
            x + 72.5, y + 115
        );

        ctx.fillStyle = "#8299a8";
        ctx.font = "12px monospace";

        ctx.fillText(
            "SYSTEM 0" + (i + 1),
            x + 72.5, y + 140
        );

    });

    ctx.fillStyle = "#8299a8";
    ctx.font = "13px monospace";

    ctx.fillText(
        "SIMULATED SYSTEM STATUS",
        w / 2, h - 25
    );

}

function updateDamageAlarms(p) {

    const container = $("damage-alarm-list");

    container.replaceChildren();

    const active = p.incidents.filter(
        incident => !incident.resolved
    );

    if (!active.length) {

        container.textContent = "No active alarms.";
        container.style.color = "#55c99a";

        return;

    }

    container.style.color = "#b9cdd7";

    active.forEach(incident => {

        const row = document.createElement("div");
        row.className = "damage-alarm-row";

        const message = document.createElement("div");

        message.textContent =
            damageNames[incident.system] +
            " | " + incident.message;

        message.style.color = "#ef5350";

        const button = document.createElement("button");

        button.textContent = incident.acknowledged
            ? "ACKNOWLEDGED"
            : "ACKNOWLEDGE";

        button.disabled = incident.acknowledged;

        button.addEventListener("click", async () => {

            await command(
                "damage-control/acknowledge",
                {incident_id: incident.id}
            );

        });

        row.append(message, button);
        container.appendChild(row);

    });

}

function updateDamageHistory(p) {

    const tbody = $("damage-history");

    tbody.replaceChildren();

    if (!p.incidents.length) {

        const row = tbody.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 6;
        cell.textContent = "No incidents recorded.";

        return;

    }

    [...p.incidents].reverse().forEach(incident => {

        const row = tbody.insertRow();

        const values = [
            String(incident.id).padStart(3, "0"),
            incident.time.toFixed(2) + " s",
            damageNames[incident.system],
            incident.message,
            incident.acknowledged ? "YES" : "NO",
            incident.resolved ? "RESOLVED" : "ACTIVE"
        ];

        values.forEach((value, i) => {

            const cell = row.insertCell();

            cell.textContent = value;

            if (i === 5) {

                cell.style.color = incident.resolved
                    ? "#55c99a"
                    : "#ef5350";

            }

        });

    });

}

let damageLastIncidents = "";

function updateDamageControl(data) {

    if (!data.damage_control) return;

    const p = data.damage_control;

    setText(
        "damage-health",
        p.health_index.toFixed(2) + "%"
    );

    setText(
        "damage-healthy",
        p.healthy_systems + " / " + p.total_systems
    );

    setText("damage-active", p.active_alarms);

    setText(
        "damage-unacknowledged",
        p.unacknowledged_alarms
    );

    setText("damage-condition", p.condition);

    const color = p.condition === "NORMAL"
        ? "#55c99a"
        : "#e5b65e";

    $("damage-condition").style.color = color;
    $("damage-health").style.color = color;

    $("damage-health-bar").style.width =
        p.health_index + "%";

    $("damage-health-bar").style.background = color;

    $("damage-active").style.color =
        p.active_alarms ? "#ef5350" : "#55c99a";

    $("damage-unacknowledged").style.color =
        p.unacknowledged_alarms
        ? "#e5b65e"
        : "#55c99a";

    const selected = $("damage-system").value;
    const status = p.systems[selected];

    setText("damage-selected-status", status);

    $("damage-selected-status").style.color =
        status === "NORMAL"
        ? "#55c99a"
        : "#ef5350";

    $("damage-inject").disabled = status !== "NORMAL";
    $("damage-recover").disabled = status === "NORMAL";

    if (!$("damage-workspace").hidden) {

        drawDamageControl(p);

        const signature = JSON.stringify(p.incidents);

        if (signature !== damageLastIncidents) {

            updateDamageAlarms(p);
            updateDamageHistory(p);

            damageLastIncidents = signature;

        }

    }

}

$("damage-system").addEventListener("change", () => {

    if (lastTelemetry)
        updateDamageControl(lastTelemetry);

});

$("damage-inject").addEventListener("click", async () => {

    const system = $("damage-system").value;

    const success = await command(
        "damage-control/fault",
        {system: system}
    );

    setText(
        "damage-message",
        success
        ? "Simulated fault command accepted."
        : "Fault command failed."
    );

});

$("damage-recover").addEventListener("click", async () => {

    const system = $("damage-system").value;

    const success = await command(
        "damage-control/recover",
        {system: system}
    );

    setText(
        "damage-message",
        success
        ? "Recovery command accepted."
        : "Recovery command failed."
    );

});

