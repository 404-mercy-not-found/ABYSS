import math

GRAVITY = 9.80665
ATMOSPHERIC_PRESSURE = 101325.0


class OceanEnvironment:

    def __init__(self, salinity=35.0, surface_temperature=22.0):
        self.salinity = salinity
        self.surface_temperature = surface_temperature

    def temperature(self, depth):
        depth = max(0.0, depth)
        return 4.0 + (
            self.surface_temperature - 4.0
        ) * math.exp(-depth / 250.0)

    def density(self, depth):
        temp = self.temperature(depth)
        return (
            1025.0
            + 0.78 * (self.salinity - 35.0)
            - 0.2 * (temp - 15.0)
            + 0.0045 * max(0.0, depth)
        )

    def pressure(self, depth):
        depth = max(0.0, depth)
        steps = 100
        dz = depth / steps

        hydrostatic = sum(
            self.density((i + 0.5) * dz)
            * GRAVITY * dz
            for i in range(steps)
        )

        return ATMOSPHERIC_PRESSURE + hydrostatic

    def light(self, depth):
        return 100.0 * math.exp(
            -0.04 * max(0.0, depth)
        )

    def buoyancy(self, depth, volume):
        return self.density(depth) * GRAVITY * volume

    def drag(self, depth, velocity, area, coefficient):
        return (
            -0.5 * self.density(depth)
            * coefficient * area
            * velocity * abs(velocity)
        )

    def snapshot(self, depth):
        pressure = self.pressure(depth)

        return {
            "depth_m": depth,
            "temperature_c": round(self.temperature(depth), 3),
            "density_kg_m3": round(self.density(depth), 3),
            "pressure_bar": round(pressure / 100000, 3),
            "pressure_mpa": round(pressure / 1000000, 3),
            "light_percent": round(self.light(depth), 6)
        }


if __name__ == "__main__":
    ocean = OceanEnvironment()

    for depth in [0, 100, 300, 500, 1000]:
        print(ocean.snapshot(depth))
