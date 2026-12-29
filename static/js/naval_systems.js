
let navalBusy = false;

function navalSetText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function updateNavalSystems(data) {

    navalSetText("naval-status", data.status);

    navalSetText(
        "naval-health",
        data.health_index.toFixed(1) + "%"
    );

    navalSetText(
        "naval-inventory",
        String(data.total_inventory).padStart(2, "0")
    );

    navalSetText(
        "naval-safety",
        data.safety_interlocks ? "ENABLED" : "DISABLED"
    );

    for (const category of ["torpedo", "mine"]) {

        const equipment = data.equipment[category];

        navalSetText(
            `naval-${category}-count`,
            String(equipment.inventory).padStart(2, "0")
        );

        navalSetText(
            `naval-${category}-health`,
            equipment.health.toFixed(1) + "%"
        );

        navalSetText(
            `naval-${category}-diagnostics`,
            equipment.diagnostics
        );
    }

    const table = document.getElementById(
        "naval-event-table"
    );

    if (!table) return;

    table.replaceChildren();

    [...data.events].reverse().forEach(event => {

        const row = document.createElement("tr");

        const values = [
            new Date(event.timestamp).toLocaleString(),
            event.category,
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


async function refreshNavalSystems() {

    try {

        const response = await fetch(
            "/api/naval-systems"
        );

        if (!response.ok) {
            throw new Error("Connection failed");
        }

        const data = await response.json();

        updateNavalSystems(data);

    } catch (error) {

        navalSetText(
            "naval-message",
            "ERROR: " + error.message
        );
    }
}


async function navalAction(endpoint, message, category) {

    if (navalBusy) return;

    navalBusy = true;

    const buttons = document.querySelectorAll(
        "#naval-workspace button"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {

        const response = await fetch(
            endpoint,
            { method: "POST" }
        );

        if (!response.ok) {
            throw new Error("Request failed");
        }

        await response.json();

        if (category) {

            const button = document.getElementById(
                `naval-${category}-preview`
            );

            const panel = button.closest(".naval-panel");

            const visual = panel.querySelector(
                ".naval-visual"
            );

            visual.classList.remove(
                "naval-preview-active"
            );

            void visual.offsetWidth;

            visual.classList.add(
                "naval-preview-active"
            );

            await new Promise(resolve =>
                setTimeout(resolve, 1800)
            );

            visual.classList.remove(
                "naval-preview-active"
            );
        }

        navalSetText("naval-message", message);

        await refreshNavalSystems();

    } catch (error) {

        navalSetText(
            "naval-message",
            "ERROR: " + error.message
        );

    } finally {

        navalBusy = false;

        buttons.forEach(button => {
            button.disabled = false;
        });
    }
}


document.addEventListener("DOMContentLoaded", () => {

    const workspace = document.getElementById(
        "naval-workspace"
    );

    if (!workspace) return;

    document.getElementById(
        "naval-diagnostics"
    ).addEventListener("click", () => {

        navalAction(
            "/api/naval-systems/diagnostics",
            "Equipment diagnostics completed."
        );
    });

    document.getElementById(
        "naval-reset"
    ).addEventListener("click", () => {

        navalAction(
            "/api/naval-systems/reset",
            "Virtual naval systems reset."
        );
    });

    for (const category of ["torpedo", "mine"]) {

        document.getElementById(
            `naval-${category}-preview`
        ).addEventListener("click", () => {

            navalAction(
                `/api/naval-systems/preview/${category}`,
                "Visual demonstration completed.",
                category
            );
        });
    }

    refreshNavalSystems();

    setInterval(() => {

        if (
            workspace.getClientRects().length > 0 &&
            !navalBusy
        ) {
            refreshNavalSystems();
        }

    }, 2000);
});
