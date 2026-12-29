import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from engine.physics.submarine import Submarine


submarine = Submarine()
simulation_running = True
simulation_time = 0.0


async def simulation_loop():
    global simulation_time

    while True:
        if simulation_running:
            submarine.step(0.05)
            power_system.update(100.0 * submarine.state.throttle ** 2, 0.05)
            life_support_monitor.update(power_system.remaining_kwh > 0.0, 0.05)
            simulation_time += 0.05

        await asyncio.sleep(0.05)


@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(simulation_loop())

    yield

    task.cancel()

    try:
        await task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="ABYSS Simulation Engine",
    version="1.0.0",
    lifespan=lifespan
)


class BallastCommand(BaseModel):
    fill: float = Field(ge=0.0, le=100.0)


def telemetry():
    return {
        "system": "ABYSS",
        "running": simulation_running,
        "simulation_time": round(simulation_time, 2),
        "submarine": submarine.snapshot(),
        "environment": submarine.ocean.snapshot(
            submarine.state.depth
        )
    }


@app.get("/")
async def root():
    return {
        "project": "ABYSS",
        "status": "ONLINE",
        "engine": "OPERATIONAL"
    }


@app.get("/api/telemetry")
async def get_telemetry():
    return telemetry()


@app.post("/api/ballast")
async def control_ballast(command: BallastCommand):
    submarine.set_ballast(command.fill / 100.0)
    return telemetry()


@app.post("/api/pause")
async def pause():
    global simulation_running
    simulation_running = False
    return telemetry()


@app.post("/api/resume")
async def resume():

    global simulation_running

    if navigation_safety.pause_requested:

        raise HTTPException(
            status_code=409,
            detail="Protective safety pause is active"
        )

    simulation_running = True

    return telemetry()


@app.post("/api/reset")
async def reset():
    global submarine, simulation_time

    submarine = Submarine()
    power_system.reset()
    life_support_monitor.reset()
    damage_control.reset()
    historian.new_session()
    underwater_world.load_demo()
    naval_systems.reset()
    navigation_safety.reset()
    simulation_time = 0.0

    return telemetry()


@app.websocket("/ws")
async def websocket_telemetry(websocket: WebSocket):
    await websocket.accept()

    try:
        while True:
            await websocket.send_json(telemetry())
            await asyncio.sleep(0.1)

    except WebSocketDisconnect:
        pass

# Dashboard integration
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

BASE_DIR = Path(__file__).resolve().parent

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)

@app.get("/dashboard", include_in_schema=False)
async def dashboard():
    return FileResponse(
        BASE_DIR / "templates" / "index.html"
    )

# Advanced movement controls

class PropulsionCommand(BaseModel):
    throttle: float = Field(ge=-100.0, le=100.0)


class HeadingCommand(BaseModel):
    heading: float = Field(ge=0.0, le=360.0)


@app.post("/api/propulsion")
async def control_propulsion(command: PropulsionCommand):
    submarine.set_throttle(command.throttle / 100.0)
    return telemetry()


@app.post("/api/heading")
async def control_heading(command: HeadingCommand):
    submarine.set_heading(command.heading)
    return telemetry()

from engine.systems.hull import HullMonitor

hull_monitor = HullMonitor()

original_telemetry = telemetry


def telemetry():
    data = original_telemetry()

    external_pressure = submarine.ocean.pressure(
        submarine.state.depth
    ) / 100000.0

    data["engineering"] = hull_monitor.update(
        external_pressure
    )

    return data


@app.get("/api/engineering")
async def get_engineering():
    return telemetry()["engineering"]

from engine.systems.propulsion import PropulsionMonitor

propulsion_monitor = PropulsionMonitor()

engineering_telemetry = telemetry


def telemetry():

    data = engineering_telemetry()

    state = data["submarine"]

    data["propulsion"] = propulsion_monitor.update(
        state["throttle_percent"],
        state["speed_knots"]
    )

    return data


@app.get("/api/propulsion")
async def get_propulsion():
    return telemetry()["propulsion"]



from engine.systems.power import PowerSystem

power_system = PowerSystem()

propulsion_telemetry = telemetry


def telemetry():

    data = propulsion_telemetry()

    data["power"] = power_system.snapshot()

    return data


@app.get("/api/power")
async def get_power():
    return telemetry()["power"]



from engine.systems.life_support import LifeSupportMonitor

life_support_monitor = LifeSupportMonitor()

power_telemetry = telemetry


def telemetry():

    data = power_telemetry()

    data["life_support"] = life_support_monitor.snapshot()

    return data


@app.get("/api/life-support")
async def get_life_support():
    return telemetry()["life_support"]


from engine.systems.ocean_sensors import OceanSensorSuite

life_support_telemetry = telemetry


def telemetry():

    data = life_support_telemetry()

    sensors = OceanSensorSuite(submarine.ocean)

    data["ocean_sensors"] = sensors.sample(
        submarine.state.depth,
        submarine.seabed_depth
    )

    return data


@app.get("/api/ocean-sensors")
async def get_ocean_sensors():

    return telemetry()["ocean_sensors"]


@app.get("/api/ocean-profile")
async def get_ocean_profile():

    sensors = OceanSensorSuite(submarine.ocean)

    return {
        "profile": sensors.profile(
            int(submarine.seabed_depth),
            20
        )
    }


from engine.systems.damage_control import DamageControl
from typing import Literal

damage_control = DamageControl()

ocean_telemetry = telemetry


class FaultCommand(BaseModel):

    system: Literal[
        "propulsion",
        "power",
        "life_support",
        "ocean_sensors",
        "communications",
        "auxiliary"
    ]


class AcknowledgeCommand(BaseModel):

    incident_id: int = Field(ge=1)


def telemetry():

    data = ocean_telemetry()

    data["damage_control"] = damage_control.snapshot()

    return data


@app.get("/api/damage-control")
async def get_damage_control():

    return damage_control.snapshot()


@app.post("/api/damage-control/fault")
async def inject_equipment_fault(command: FaultCommand):

    damage_control.inject_fault(
        command.system,
        simulation_time
    )

    return telemetry()


@app.post("/api/damage-control/acknowledge")
async def acknowledge_fault(command: AcknowledgeCommand):

    damage_control.acknowledge(command.incident_id)

    return telemetry()


@app.post("/api/damage-control/recover")
async def recover_equipment(command: FaultCommand):

    damage_control.recover(command.system)

    return telemetry()




# ==========================================
# ABYSS DATA HISTORIAN
# ==========================================

from engine.historian.recorder import DataHistorian
from fastapi.responses import Response

historian = DataHistorian(
    BASE_DIR / "data" / "abyss_historian.db"
)


async def historian_loop():

    last_time = None

    while True:

        if simulation_running:

            snapshot = telemetry()
            current_time = snapshot["simulation_time"]

            if current_time != last_time:

                await asyncio.to_thread(
                    historian.record,
                    snapshot
                )

                last_time = current_time

        await asyncio.sleep(1.0)


original_lifespan = app.router.lifespan_context


@asynccontextmanager
async def historian_lifespan(application):

    async with original_lifespan(application):

        historian_task = asyncio.create_task(
            historian_loop()
        )

        try:

            yield

        finally:

            historian_task.cancel()

            try:

                await historian_task

            except asyncio.CancelledError:

                pass


app.router.lifespan_context = historian_lifespan


@app.get("/api/historian")
async def historian_status():

    return await asyncio.to_thread(
        historian.summary
    )


@app.get("/api/historian/history")
async def historian_history(limit: int = 600):

    records = await asyncio.to_thread(
        historian.history,
        limit
    )

    return {
        "count": len(records),
        "records": records
    }


@app.get("/api/historian/export")
async def historian_export():

    content = await asyncio.to_thread(
        historian.export_csv
    )

    return Response(
        content=content,
        media_type="text/csv",
        headers={
            "Content-Disposition":
                "attachment; filename=abyss_telemetry.csv"
        }
    )


# ==========================================
# ABYSS UNDERWATER ENVIRONMENT
# ==========================================

from engine.environment.underwater_world import UnderwaterWorld

underwater_world = UnderwaterWorld()
underwater_world.load_demo()


async def underwater_world_loop():

    while True:

        if simulation_running:

            underwater_world.update(0.1)

        await asyncio.sleep(0.1)


previous_world_lifespan = app.router.lifespan_context


@asynccontextmanager
async def underwater_world_lifespan(application):

    async with previous_world_lifespan(application):

        world_task = asyncio.create_task(
            underwater_world_loop()
        )

        try:

            yield

        finally:

            world_task.cancel()

            try:

                await world_task

            except asyncio.CancelledError:

                pass


app.router.lifespan_context = underwater_world_lifespan


@app.get("/api/underwater-world")
async def get_underwater_world():

    return underwater_world.telemetry()


@app.post("/api/underwater-world/reset")
async def reset_underwater_world():

    return underwater_world.load_demo()


# ==========================================
# ABYSS VIRTUAL NAVAL SYSTEMS
# ==========================================

from engine.systems.naval_systems import NavalSystems
from fastapi import HTTPException

naval_systems = NavalSystems()


@app.get("/api/naval-systems")
async def get_naval_systems():

    return naval_systems.snapshot()


@app.post("/api/naval-systems/diagnostics")
async def naval_diagnostics():

    return naval_systems.run_diagnostics()


@app.post("/api/naval-systems/preview/{category}")
async def naval_preview(category: str):

    try:

        return naval_systems.preview(category)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/api/naval-systems/reset")
async def reset_naval_systems():

    return naval_systems.reset()


# ==========================================
# ABYSS NAVIGATION SAFETY SUPERVISOR
# ==========================================

from engine.systems.navigation_safety import NavigationSafety

navigation_safety = NavigationSafety()


@app.get("/api/navigation-safety")
async def get_navigation_safety():

    return navigation_safety.snapshot()


@app.post("/api/navigation-safety/condition/{condition}")
async def set_navigation_safety_condition(condition: str):

    global simulation_running

    try:

        result = navigation_safety.evaluate(
            condition.upper()
        )

        if result["pause_requested"]:
            simulation_running = False

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/api/navigation-safety/acknowledge")
async def acknowledge_navigation_safety():

    return navigation_safety.acknowledge()


@app.post("/api/navigation-safety/clear")
async def clear_navigation_safety():

    try:

        return navigation_safety.clear_pause()

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
