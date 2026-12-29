
let safetyBusy = false;

function safetySetText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}


function safetySetColor(id, status) {

    const element = document.getElementById(id);

    if (!element) return;

    element.classList.remove(
        "safety-normal",
        "safety-caution",
        "safety-danger"
    );

    element.classList.add(
        "safety-" + status.toLowerCase()
    );
}


function updateNavigationSafety(data) {

    safetySetText("safety-status", data.status);

    safetySetText(
        "safety-pause",
        data.pause_requested ? "ACTIVE" : "INACTIVE"
    );

    safetySetText(
        "safety-acknowledged",
        data.acknowledged ? "CONFIRMED" : "PENDING"
    );

    safetySetText("safety-message", data.message);

    safetySetColor("safety-status", data.status);
    safetySetColor("safety-message", data.status);

    safetySetColor(
        "safety-pause",
        data.pause_requested ? "DANGER" : "NORMAL"
    );

    safetySetColor(
        "safety-acknowledged",
        data.acknowledged ? "NORMAL" : "CAUTION"
    );

    const table = document.getElementById(
        "safety-event-table"
    );

    if (!table) return;

    table.replaceChildren();

    [...data.events].reverse().forEach(event => {

        const row = document.createElement("tr");

        const values = [
            new Date(event.timestamp).toLocaleString(),
            event.status,
            event.message
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


async function refreshNavigationSafety() {

    try {

        const response = await fetch(
            "/api/navigation-safety"
        );

        if (!response.ok) {
            throw new Error("Connection failed");
        }

        updateNavigationSafety(await response.json());

    } catch (error) {

        safetySetText(
            "safety-action-message",
            "ERROR: " + error.message
        );
    }
}


async function navigationSafetyAction(endpoint) {

    if (safetyBusy) return;

    safetyBusy = true;

    const buttons = document.querySelectorAll(
        "#navigation-safety-panel button"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {

        const response = await fetch(
            "/api/navigation-safety/" + endpoint,
            { method: "POST" }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Request rejected"
            );
        }

        updateNavigationSafety(data);

        safetySetText(
            "safety-action-message",
            "Safety command completed."
        );

    } catch (error) {

        safetySetText(
            "safety-action-message",
            "ERROR: " + error.message
        );

    } finally {

        safetyBusy = false;

        buttons.forEach(button => {
            button.disabled = false;
        });
    }
}


document.addEventListener("DOMContentLoaded", () => {

    const panel = document.getElementById(
        "navigation-safety-panel"
    );

    if (!panel) return;

    const actions = {

        "safety-normal": "condition/NORMAL",

        "safety-shallow": "condition/SHALLOW_WATER",

        "safety-obstruction":
            "condition/ENVIRONMENTAL_OBSTRUCTION",

        "safety-sensor": "condition/SENSOR_FAILURE",

        "safety-acknowledge": "acknowledge",

        "safety-clear": "clear"

    };

    Object.entries(actions).forEach(([id, endpoint]) => {

        document.getElementById(id)
            .addEventListener("click", () => {

                navigationSafetyAction(endpoint);

            });
    });

    refreshNavigationSafety();

    setInterval(() => {

        if (
            panel.getClientRects().length > 0 &&
            !safetyBusy
        ) {
            refreshNavigationSafety();
        }

    }, 2000);
});
