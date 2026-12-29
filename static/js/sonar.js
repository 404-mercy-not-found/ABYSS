
/* ==========================================
   ABYSS SONAR VISUALIZATION ENGINE
   ========================================== */

let sonarContacts = [];
let sonarSelected = null;
let sonarScanning = true;
let sonarAngle = 0;
let sonarLoading = false;

const sonarColors = {
    ROCK_FORMATION: "#f0bb55",
    RESEARCH_BUOY: "#60a5fa",
    MARINE_LIFE: "#52e5a0",
    UNKNOWN_OBJECT: "#c084fc"
};


function sonarElement(id) {

    return document.getElementById(id);

}


function sonarText(id, value) {

    const element = sonarElement(id);

    if (element)
        element.textContent = value;

}


function sonarVisible() {

    const workspace = sonarElement("sonar-workspace");

    return workspace && !workspace.hidden;

}


function sonarScale() {

    return Number(
        sonarElement("sonar-range").value
    );

}


function sonarPosition(contact, canvas) {

    const radius = canvas.width / 2 - 45;
    const scale = radius / sonarScale();

    return {
        x: canvas.width / 2 + contact.x * scale,
        y: canvas.height / 2 - contact.y * scale
    };

}


function drawSonar() {

    const canvas = sonarElement("sonar-canvas");

    if (!canvas)
        return;

    const ctx = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const cx = w / 2;
    const cy = h / 2;

    const radius = w / 2 - 45;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#06110e";
    ctx.fillRect(0, 0, w, h);

    // Circular display background

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#091e16";
    ctx.fill();

    // Display grid

    ctx.lineWidth = 1;
    ctx.strokeStyle = "#24513b";

    for (let i = 1; i <= 5; i++) {

        const r = radius * i / 5;

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#65947b";
        ctx.font = "11px monospace";

        ctx.fillText(
            (sonarScale() * i / 5).toFixed(0),
            cx + 8,
            cy - r + 14
        );

    }

    // Decorative radial grid

    for (let i = 0; i < 12; i++) {

        const angle = i * Math.PI / 6;

        ctx.beginPath();

        ctx.moveTo(cx, cy);

        ctx.lineTo(
            cx + Math.cos(angle) * radius,
            cy + Math.sin(angle) * radius
        );

        ctx.stroke();

    }

    // Animated visual sweep

    if (sonarScanning) {

        sonarAngle += 0.012;

        if (sonarAngle > Math.PI * 2)
            sonarAngle -= Math.PI * 2;

        ctx.beginPath();
        ctx.moveTo(cx, cy);

        ctx.arc(
            cx,
            cy,
            radius,
            sonarAngle - 0.6,
            sonarAngle
        );

        ctx.closePath();

        ctx.fillStyle = "rgba(82,229,160,0.09)";
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx, cy);

        ctx.lineTo(
            cx + Math.cos(sonarAngle) * radius,
            cy + Math.sin(sonarAngle) * radius
        );

        ctx.strokeStyle = "#52e5a0";
        ctx.lineWidth = 1.5;
        ctx.stroke();

    }

    // Display orientation labels

    ctx.fillStyle = "#52e5a0";
    ctx.font = "14px monospace";
    ctx.textAlign = "center";

    ctx.fillText("N", cx, 24);
    ctx.fillText("S", cx, h - 12);
    ctx.fillText("W", 18, cy + 5);
    ctx.fillText("E", w - 18, cy + 5);

    // Environment origin

    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#b4f5d4";
    ctx.fill();

    // Environmental contacts

    for (const contact of sonarContacts) {

        const point = sonarPosition(contact, canvas);

        const distance = Math.hypot(
            point.x - cx,
            point.y - cy
        );

        if (distance > radius)
            continue;

        const color =
            sonarColors[contact.category] || "#ffffff";

        ctx.beginPath();

        ctx.arc(
            point.x,
            point.y,
            5,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;

        if (sonarSelected === contact.contact_id) {

            ctx.beginPath();

            ctx.arc(
                point.x,
                point.y,
                12,
                0,
                Math.PI * 2
            );

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();

        }

        ctx.fillStyle = color;
        ctx.font = "11px monospace";
        ctx.textAlign = "left";

        ctx.fillText(
            contact.contact_id,
            point.x + 10,
            point.y - 9
        );

    }

}


function sonarSelectContact(id) {

    sonarSelected = id;

    updateSonarInspector();
    updateSonarTable();

}


function updateSonarInspector() {

    const contact = sonarContacts.find(
        item => item.contact_id === sonarSelected
    );

    sonarText(
        "sonar-selected-id",
        contact ? contact.contact_id : "--"
    );

    sonarText(
        "sonar-selected-type",
        contact ? contact.category.replaceAll("_", " ") : "--"
    );

    sonarText(
        "sonar-selected-x",
        contact ? contact.x.toFixed(2) : "--"
    );

    sonarText(
        "sonar-selected-y",
        contact ? contact.y.toFixed(2) : "--"
    );

    sonarText(
        "sonar-selected-depth",
        contact ? contact.depth.toFixed(2) + " m" : "--"
    );

    sonarText(
        "sonar-selected-status",
        contact ? contact.status : "--"
    );

}


function updateSonarTable() {

    const tbody = sonarElement("sonar-contact-table");

    tbody.replaceChildren();

    for (const contact of sonarContacts) {

        const row = document.createElement("tr");

        if (contact.contact_id === sonarSelected)
            row.classList.add("selected");

        const values = [

            contact.contact_id,

            contact.category.replaceAll("_", " "),

            contact.x.toFixed(2),

            contact.y.toFixed(2),

            contact.depth.toFixed(2) + " m",

            contact.status

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        row.addEventListener("click", () => {

            sonarSelectContact(contact.contact_id);

        });

        tbody.appendChild(row);

    }

    if (!sonarContacts.length) {

        const row = tbody.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 6;
        cell.textContent = "No environmental contacts.";

    }

}


async function refreshSonar() {

    if (sonarLoading)
        return;

    sonarLoading = true;

    try {

        const response = await fetch(
            "/api/underwater-world"
        );

        if (!response.ok)
            throw new Error("Environment unavailable");

        const data = await response.json();

        sonarContacts = data.contacts;

        sonarText("sonar-status", "ONLINE");

        sonarText(
            "sonar-environment",
            data.status
        );

        sonarText(
            "sonar-contact-count",
            data.total_contacts
        );

        sonarText(
            "sonar-time",
            data.simulation_time.toFixed(1) + " s"
        );

        sonarText("sonar-connection", "CONNECTED");

        sonarText(
            "sonar-message",
            "Virtual environment data synchronized."
        );

        updateSonarInspector();
        updateSonarTable();

    } catch (error) {

        sonarText("sonar-status", "OFFLINE");

        sonarText("sonar-environment", "OFFLINE");

        sonarText("sonar-connection", "DISCONNECTED");

        sonarText("sonar-message", error.message);

    } finally {

        sonarLoading = false;

    }

}


async function resetSonarEnvironment() {

    try {

        const response = await fetch(
            "/api/underwater-world/reset",
            { method: "POST" }
        );

        if (!response.ok)
            throw new Error("Environment reset failed");

        sonarSelected = null;

        await refreshSonar();

    } catch (error) {

        sonarText("sonar-message", error.message);

    }

}


function sonarAnimationLoop() {

    if (sonarVisible())
        drawSonar();

    requestAnimationFrame(sonarAnimationLoop);

}


function initializeSonar() {

    const canvas = sonarElement("sonar-canvas");

    if (!canvas)
        return;

    sonarText("sonar-scan-status", "ACTIVE");

    sonarElement("sonar-range")
        .addEventListener("change", () => {

            sonarText(
                "sonar-range-value",
                sonarScale()
            );

        });

    sonarElement("sonar-start")
        .addEventListener("click", () => {

            sonarScanning = true;

            sonarText("sonar-scan-status", "ACTIVE");

            refreshSonar();

        });

    sonarElement("sonar-stop")
        .addEventListener("click", () => {

            sonarScanning = false;

            sonarText("sonar-scan-status", "STOPPED");

        });

    sonarElement("sonar-reset")
        .addEventListener(
            "click",
            resetSonarEnvironment
        );

    canvas.addEventListener("click", event => {

        const rect = canvas.getBoundingClientRect();

        const x =
            (event.clientX - rect.left) *
            canvas.width / rect.width;

        const y =
            (event.clientY - rect.top) *
            canvas.height / rect.height;

        for (const contact of sonarContacts) {

            const point = sonarPosition(contact, canvas);

            if (Math.hypot(x - point.x, y - point.y) < 15) {

                sonarSelectContact(contact.contact_id);

                break;

            }

        }

    });

    setInterval(() => {

        if (sonarVisible())
            refreshSonar();

    }, 1000);

    requestAnimationFrame(sonarAnimationLoop);

}


initializeSonar();
