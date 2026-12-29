import math


class LifeSupportMonitor:

    def __init__(self):

        self.oxygen = 20.9
        self.carbon_dioxide = 0.04
        self.temperature = 22.0
        self.humidity = 50.0
        self.purification = True

    def reset(self):
        self.__init__()

    def update(self, powered=True, dt=0.05):

        dt = max(0.0, float(dt))

        self.purification = bool(powered)

        response = 1.0 - math.exp(-dt / 60.0)

        if powered:

            self.oxygen += (
                20.9 - self.oxygen
            ) * response

            self.carbon_dioxide += (
                0.04 - self.carbon_dioxide
            ) * response

            self.temperature += (
                22.0 - self.temperature
            ) * response

            self.humidity += (
                50.0 - self.humidity
            ) * response

        return self.snapshot()

    def snapshot(self):

        alarms = []

        if not self.purification:
            alarms.append(
                "SIMULATED LIFE SUPPORT OFFLINE"
            )

        condition = (
            "WARNING" if alarms else "NORMAL"
        )

        return {
            "oxygen_percent": round(self.oxygen, 3),
            "co2_percent": round(
                self.carbon_dioxide, 3
            ),
            "temperature_c": round(
                self.temperature, 2
            ),
            "humidity_percent": round(
                self.humidity, 2
            ),
            "purification": (
                "ACTIVE" if self.purification
                else "OFFLINE"
            ),
            "condition": condition,
            "alarms": alarms
        }

