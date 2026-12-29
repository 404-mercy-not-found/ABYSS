class PowerSystem:

    def __init__(self):

        self.capacity_kwh = 500.0
        self.remaining_kwh = self.capacity_kwh

        self.life_support_kw = 5.0
        self.electronics_kw = 3.0
        self.auxiliary_kw = 4.0

        self.propulsion_kw = 0.0
        self.total_kw = 12.0

    def reset(self):
        self.__init__()

    def update(self, propulsion_kw, dt=0.05):

        self.propulsion_kw = max(
            0.0, float(propulsion_kw)
        )

        self.total_kw = (
            self.propulsion_kw
            + self.life_support_kw
            + self.electronics_kw
            + self.auxiliary_kw
        )

        energy_used = (
            self.total_kw * max(0.0, dt) / 3600.0
        )

        self.remaining_kwh = max(
            0.0,
            self.remaining_kwh - energy_used
        )

        return self.snapshot()

    def snapshot(self):

        charge = (
            self.remaining_kwh
            / self.capacity_kwh
        ) * 100.0

        endurance = (
            self.remaining_kwh / self.total_kw
            if self.total_kw > 0
            else 0.0
        )

        alarms = []

        if charge <= 0:
            condition = "DEPLETED"
            alarms.append("BATTERY DEPLETED")

        elif charge <= 10:
            condition = "CRITICAL"
            alarms.append("CRITICAL BATTERY LEVEL")

        elif charge <= 25:
            condition = "WARNING"
            alarms.append("LOW BATTERY LEVEL")

        else:
            condition = "NORMAL"

        return {
            "capacity_kwh": self.capacity_kwh,
            "remaining_kwh": round(
                self.remaining_kwh, 5
            ),
            "consumed_kwh": round(
                self.capacity_kwh
                - self.remaining_kwh, 5
            ),
            "charge_percent": round(charge, 3),
            "propulsion_kw": self.propulsion_kw,
            "life_support_kw": self.life_support_kw,
            "electronics_kw": self.electronics_kw,
            "auxiliary_kw": self.auxiliary_kw,
            "total_demand_kw": round(
                self.total_kw, 2
            ),
            "estimated_endurance_hours": round(
                endurance, 2
            ),
            "condition": condition,
            "alarms": alarms
        }
