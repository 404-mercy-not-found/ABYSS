class OceanSensorSuite:

    def __init__(self, ocean):

        self.ocean = ocean

    def sample(self, depth, seabed_depth):

        depth = max(0.0, float(depth))

        environment = self.ocean.snapshot(depth)

        clearance = max(
            0.0, seabed_depth - depth
        )

        light = environment["light_percent"]

        if light >= 10.0:
            optical_condition = "ILLUMINATED"

        elif light >= 1.0:
            optical_condition = "LOW LIGHT"

        else:
            optical_condition = "DARK"

        return {
            "depth_m": round(depth, 2),
            "temperature_c": environment["temperature_c"],
            "density_kg_m3": environment["density_kg_m3"],
            "pressure_bar": environment["pressure_bar"],
            "pressure_mpa": environment["pressure_mpa"],
            "light_percent": light,
            "salinity_ppt": self.ocean.salinity,
            "seabed_depth_m": seabed_depth,
            "seabed_clearance_m": round(clearance, 2),
            "optical_condition": optical_condition,
            "sensor_condition": "ONLINE"
        }

    def profile(self, max_depth=800, interval=20):

        readings = []

        for depth in range(
            0, max_depth + 1, interval
        ):

            readings.append(
                self.ocean.snapshot(depth)
            )

        return readings

