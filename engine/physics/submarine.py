import math
from dataclasses import dataclass
from engine.environment.ocean import OceanEnvironment


@dataclass
class SubmarineState:
    depth: float = 50.0
    vertical_velocity: float = 0.0
    ballast_fill: float = 0.5
    ballast_target: float = 0.5

    x: float = 0.0
    y: float = 0.0

    heading: float = 0.0
    heading_target: float = 0.0

    pitch: float = 0.0
    roll: float = 0.0

    forward_speed: float = 0.0
    throttle: float = 0.0


class Submarine:

    def __init__(self):
        self.ocean = OceanEnvironment()
        self.state = SubmarineState()

        self.gravity = 9.80665
        self.volume = 100.0
        self.ballast_capacity = 4000.0

        self.drag_area = 30.0
        self.drag_coefficient = 0.8

        self.ballast_rate = 0.025

        self.max_speed = 5.0
        self.turn_rate = 6.0

        self.current_x = 0.15
        self.current_y = 0.08

        self.seabed_depth = 800.0

        self.dry_mass = (
            self.ocean.density(self.state.depth)
            * self.volume
            - self.ballast_capacity * 0.5
        )

    def set_ballast(self, fill):
        self.state.ballast_target = max(
            0.0, min(1.0, float(fill))
        )

    def set_throttle(self, throttle):
        self.state.throttle = max(
            -1.0, min(1.0, float(throttle))
        )

    def set_heading(self, heading):
        self.state.heading_target = float(heading) % 360.0

    def mass(self):
        return (
            self.dry_mass
            + self.ballast_capacity
            * self.state.ballast_fill
        )

    @staticmethod
    def approach(current, target, limit):
        difference = target - current
        return current + max(
            -limit, min(limit, difference)
        )

    def step(self, dt=0.05):

        s = self.state

        # Gradual ballast response
        s.ballast_fill = self.approach(
            s.ballast_fill,
            s.ballast_target,
            self.ballast_rate * dt
        )

        # Vertical force balance
        density = self.ocean.density(s.depth)

        weight = self.mass() * self.gravity

        buoyancy = (
            density * self.gravity * self.volume
        )

        vertical_drag = (
            -0.5
            * density
            * self.drag_coefficient
            * self.drag_area
            * s.vertical_velocity
            * abs(s.vertical_velocity)
        )

        vertical_acceleration = (
            weight - buoyancy + vertical_drag
        ) / self.mass()

        s.vertical_velocity += vertical_acceleration * dt
        s.depth += s.vertical_velocity * dt

        # Surface and seabed boundaries
        if s.depth <= 0.0:
            s.depth = 0.0
            s.vertical_velocity = max(
                0.0, s.vertical_velocity
            )

        if s.depth >= self.seabed_depth:
            s.depth = self.seabed_depth
            s.vertical_velocity = min(
                0.0, s.vertical_velocity
            )

        # Simplified propulsion response
        target_speed = s.throttle * self.max_speed

        speed_response = 1.0 - math.exp(-dt / 5.0)

        s.forward_speed += (
            target_speed - s.forward_speed
        ) * speed_response

        # Heading response
        heading_error = (
            s.heading_target - s.heading + 180
        ) % 360 - 180

        heading_change = max(
            -self.turn_rate * dt,
            min(self.turn_rate * dt, heading_error)
        )

        s.heading = (
            s.heading + heading_change
        ) % 360.0

        # Illustrative attitude response
        target_pitch = max(
            -12.0,
            min(12.0, -s.vertical_velocity * 5.0)
        )

        target_roll = max(
            -8.0,
            min(8.0, -heading_change / dt)
        ) if dt > 0 else 0.0

        attitude_response = 1.0 - math.exp(-dt / 2.0)

        s.pitch += (
            target_pitch - s.pitch
        ) * attitude_response

        s.roll += (
            target_roll - s.roll
        ) * attitude_response

        # Horizontal position
        angle = math.radians(s.heading)

        s.x += (
            s.forward_speed * math.sin(angle)
            + self.current_x
        ) * dt

        s.y += (
            s.forward_speed * math.cos(angle)
            + self.current_y
        ) * dt

        return self.snapshot()

    def snapshot(self):

        s = self.state

        return {
            "depth_m": round(s.depth, 3),
            "vertical_speed_mps": round(
                s.vertical_velocity, 4
            ),
            "ballast_percent": round(
                s.ballast_fill * 100, 2
            ),
            "ballast_target_percent": round(
                s.ballast_target * 100, 2
            ),
            "mass_kg": round(self.mass(), 2),
            "pressure_bar": round(
                self.ocean.pressure(s.depth) / 100000,
                3
            ),
            "position_x_m": round(s.x, 3),
            "position_y_m": round(s.y, 3),
            "heading_deg": round(s.heading, 2),
            "heading_target_deg": round(
                s.heading_target, 2
            ),
            "pitch_deg": round(s.pitch, 2),
            "roll_deg": round(s.roll, 2),
            "forward_speed_mps": round(
                s.forward_speed, 3
            ),
            "speed_knots": round(
                s.forward_speed * 1.94384, 3
            ),
            "throttle_percent": round(
                s.throttle * 100, 2
            ),
            "current_x_mps": self.current_x,
            "current_y_mps": self.current_y,
            "seabed_depth_m": self.seabed_depth,
            "seabed_clearance_m": round(
                self.seabed_depth - s.depth, 2
            )
        }
