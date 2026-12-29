
const historianChannels = {

    depth: {
        label: "Operating Depth",
        unit: "m",
        path: ["ocean_sensors", "depth_m"]
    },

    pressure: {
        label: "External Pressure",
        unit: "bar",
        path: ["engineering", "external_pressure_bar"]
    },

    integrity: {
        label: "Hull Integrity",
        unit: "%",
        path: ["engineering", "integrity_percent"]
    },

    speed: {
        label: "Vessel Speed",
        unit: "knots",
        path: ["propulsion", "speed_knots"]
    },

    battery: {
        label: "Battery Charge",
        unit: "%",
        path: ["power", "charge_percent"]
    },

    power: {
        label: "Power Demand",
        unit: "kW",
        path: ["power", "total_demand_kw"]
    },

    oxygen: {
        label: "Oxygen Concentration",
        unit: "%",
        path: ["life_support", "oxygen_percent"]
    },

    temperature: {
        label: "Ocean Temperature",
        unit: "C",
        path: ["ocean_sensors", "temperature_c"]
    },

    health: {
        label: "System Health",
        unit: "%",
        path: ["damage_control", "health_index"]
    }

};


let historianRecords = [];
let historianLoading = false;


function historianElement(id) {

    return document.getElementById(id);

}


function historianText(id, value) {

    const element = historianElement(id);

    if (element)
        element.textContent = value;

}


function historianValue(record, channel) {

    const config = historianChannels[channel];

    let value = record.telemetry;

    for (const key of config.path) {

        if (value == null)
            return NaN;

        value = value[key];

    }

    return value == null ? NaN : Number(value);

}


function historianFormat(value, unit = "") {

    if (!Number.isFinite(value))
        return "--";

    return `${value.toFixed(3)} ${unit}`.trim();

}


function drawHistorianChart() {

    const canvas = historianElement("historian-chart");

    if (!canvas)
        return;

    const ctx = canvas.getContext("2d");

    const channel =
        historianElement("historian-channel").value;

    const config = historianChannels[channel];

    const samples = historianRecords.map(record => ({

        time: Number(record.simulation_time),
        value: historianValue(record, channel)

    })).filter(sample =>
        Number.isFinite(sample.value)
    );

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b1720";
    ctx.fillRect(0, 0, w, h);

    if (!samples.length) {

        ctx.fillStyle = "#9eb5c2";
        ctx.font = "18px Arial";
        ctx.fillText("No historical data available", 40, 60);

        historianText("historian-min", "--");
        historianText("historian-max", "--");
        historianText("historian-average", "--");
        historianText("historian-latest", "--");

        return;

    }

    const values = samples.map(sample => sample.value);

    const minimum = Math.min(...values);
    const maximum = Math.max(...values);

    const average =
        values.reduce((a, b) => a + b, 0) / values.length;

    const latest = values[values.length - 1];

    historianText(
        "historian-min",
        historianFormat(minimum, config.unit)
    );

    historianText(
        "historian-max",
        historianFormat(maximum, config.unit)
    );

    historianText(
        "historian-average",
        historianFormat(average, config.unit)
    );

    historianText(
        "historian-latest",
        historianFormat(latest, config.unit)
    );

    const padding = {
        left: 90,
        right: 35,
        top: 45,
        bottom: 55
    };

    const plotWidth =
        w - padding.left - padding.right;

    const plotHeight =
        h - padding.top - padding.bottom;

    const margin = maximum === minimum
        ? Math.max(Math.abs(maximum) * 0.05, 0.01)
        : (maximum - minimum) * 0.1;

    const low = minimum - margin;
    const high = maximum + margin;

    const x = index =>
        padding.left +
        index / Math.max(samples.length - 1, 1) *
        plotWidth;

    const y = value =>
        padding.top +
        (high - value) / (high - low) *
        plotHeight;

    ctx.font = "13px Arial";

    for (let i = 0; i <= 5; i++) {

        const gy = padding.top +
            i / 5 * plotHeight;

        const value = high -
            i / 5 * (high - low);

        ctx.strokeStyle = "#263946";

        ctx.beginPath();
        ctx.moveTo(padding.left, gy);
        ctx.lineTo(w - padding.right, gy);
        ctx.stroke();

        ctx.fillStyle = "#9eb5c2";
        ctx.textAlign = "right";

        ctx.fillText(
            value.toFixed(3),
            padding.left - 10,
            gy + 4
        );

    }

    for (let i = 0; i <= 5; i++) {

        const index = Math.round(
            i / 5 * (samples.length - 1)
        );

        const gx = padding.left +
            i / 5 * plotWidth;

        ctx.strokeStyle = "#263946";

        ctx.beginPath();
        ctx.moveTo(gx, padding.top);
        ctx.lineTo(gx, h - padding.bottom);
        ctx.stroke();

        ctx.fillStyle = "#9eb5c2";
        ctx.textAlign = "center";

        ctx.fillText(
            samples[index].time.toFixed(1),
            gx,
            h - 30
        );

    }

    ctx.beginPath();

    samples.forEach((sample, index) => {

        if (index === 0)
            ctx.moveTo(x(index), y(sample.value));

        else
            ctx.lineTo(x(index), y(sample.value));

    });

    ctx.strokeStyle = "#58c6d8";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();

    ctx.arc(
        x(samples.length - 1),
        y(latest),
        4,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#55c99a";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.font = "16px Arial";
    ctx.fillStyle = "#58c6d8";

    ctx.fillText(
        `${config.label} (${config.unit})`,
        padding.left,
        25
    );

    ctx.textAlign = "center";
    ctx.font = "12px Arial";
    ctx.fillStyle = "#9eb5c2";

    ctx.fillText(
        "Simulation time (seconds)",
        w / 2,
        h - 8
    );

    historianText(
        "historian-chart-info",
        `${samples.length} samples | ${config.label}`
    );

}


function updateHistorianTable() {

    const tbody =
        historianElement("historian-records");

    tbody.replaceChildren();

    const recent = historianRecords
        .slice(-15)
        .reverse();

    for (const record of recent) {

        const row = document.createElement("tr");

        const values = [

            record.id,

            new Date(record.timestamp)
                .toISOString()
                .slice(11, 19),

            Number(record.simulation_time)
                .toFixed(2) + " s",

            historianFormat(
                historianValue(record, "depth"), "m"
            ),

            historianFormat(
                historianValue(record, "pressure"), "bar"
            ),

            historianFormat(
                historianValue(record, "battery"), "%"
            ),

            historianFormat(
                historianValue(record, "health"), "%"
            )

        ];

        for (const value of values) {

            const cell =
                document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        }

        tbody.appendChild(row);

    }

    if (!recent.length) {

        const row = tbody.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 7;
        cell.textContent = "No records available.";

    }

}


async function refreshHistorian() {

    if (historianLoading)
        return;

    historianLoading = true;

    try {

        const limit =
            historianElement("historian-limit").value;

        const responses = await Promise.all([

            fetch("/api/historian"),

            fetch(
                `/api/historian/history?limit=${limit}`
            ),

            fetch("/api/telemetry")

        ]);

        if (responses.some(response => !response.ok))
            throw new Error("Historian request failed");

        const [status, history, live] =
            await Promise.all(
                responses.map(response => response.json())
            );

        historianRecords = history.records;

        historianText(
            "historian-total",
            status.total_records.toLocaleString()
        );

        historianText(
            "historian-session",
            status.session_records.toLocaleString()
        );

        historianText(
            "historian-storage",
            (status.storage_bytes / 1024)
                .toFixed(2) + " KB"
        );

        historianText(
            "historian-database",
            status.database
        );

        historianText(
            "historian-session-id",
            status.session_id
        );

        historianText(
            "historian-count",
            history.count
        );

        historianText(
            "historian-service",
            status.status
        );

        historianText(
            "historian-status",
            live.running ? "RECORDING" : "PAUSED"
        );

        historianText(
            "historian-mode",
            live.running ? "ACTIVE" : "PAUSED"
        );

        historianText(
            "historian-updated",
            new Date().toISOString().slice(11, 19) + " UTC"
        );

        historianText(
            "historian-message",
            "Database connection operational."
        );

        drawHistorianChart();

        updateHistorianTable();

    } catch (error) {

        historianText("historian-status", "OFFLINE");

        historianText("historian-service", "OFFLINE");

        historianText(
            "historian-message",
            error.message
        );

        console.error("Historian:", error);

    } finally {

        historianLoading = false;

    }

}


function initializeHistorian() {

    historianElement("historian-channel")
        .addEventListener(
            "change",
            drawHistorianChart
        );

    historianElement("historian-limit")
        .addEventListener(
            "change",
            refreshHistorian
        );

    historianElement("historian-refresh")
        .addEventListener(
            "click",
            refreshHistorian
        );

    historianElement("historian-export")
        .addEventListener("click", () => {

            window.location.href =
                "/api/historian/export";

        });

    setInterval(() => {

        const workspace =
            historianElement("historian-workspace");

        if (workspace && !workspace.hidden)
            refreshHistorian();

    }, 5000);

}


initializeHistorian();
