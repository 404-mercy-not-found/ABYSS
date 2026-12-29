"use strict";

const workspaces = [
    "command",
    "navigation",
    "engineering",
    "propulsion",
    "power",
    "life",
    "ocean",
    "damage", "historian", "sonar","naval"
];

function openWorkspace(name) {

    workspaces.forEach(workspace => {

        const active = workspace === name;

        $(workspace + "-workspace").hidden = !active;

        $("open-" + workspace)
            .classList.toggle("active", active);

    });

    if (name === "historian")
        refreshHistorian();

    if (lastTelemetry) {

        if (name === "navigation")
            updateNavigation(lastTelemetry);

        if (name === "engineering")
            updateEngineering(lastTelemetry);

        if (name === "propulsion")
            updatePropulsion(lastTelemetry);

        if (name === "power")
            updatePower(lastTelemetry);

        if (name === "life")
            updateLifeSupport(lastTelemetry);

        if (name === "ocean")
            updateOceanSensors(lastTelemetry);

        if (name === "damage")
            updateDamageControl(lastTelemetry);

    }

}

workspaces.forEach(workspace => {

    $("open-" + workspace).addEventListener(
        "click",
        () => openWorkspace(workspace)
    );

});

const originalUpdateDashboard = updateDashboard;

updateDashboard = function(data) {

    originalUpdateDashboard(data);

    updateNavigation(data);
    updateEngineering(data);
    updatePropulsion(data);
    updatePower(data);
    updateLifeSupport(data);
    updateOceanSensors(data);
    updateDamageControl(data);

};

if (lastTelemetry) {

    updateNavigation(lastTelemetry);
    updateEngineering(lastTelemetry);
    updatePropulsion(lastTelemetry);
    updatePower(lastTelemetry);
    updateLifeSupport(lastTelemetry);
    updateOceanSensors(lastTelemetry);
    updateDamageControl(lastTelemetry);

}




