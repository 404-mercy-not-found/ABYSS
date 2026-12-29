class HullMonitor:

    def __init__(self):
        self.internal_pressure = 1.01325
        self.integrity = 100.0
        self.load_index = 0.0
        self.condition = "NORMAL"
        self.alarms = []

    def update(self, external_pressure):

        differential = max(
            0.0,
            external_pressure - self.internal_pressure
        )

        # Fictional normalized simulation index
        self.load_index = min(
            100.0,
            differential / 100.0 * 100.0
        )

        self.alarms = []

        if self.load_index >= 80:
            self.condition = "CRITICAL"
            self.alarms.append(
                "SIMULATED STRUCTURAL LOAD CRITICAL"
            )

        elif self.load_index >= 60:
            self.condition = "WARNING"
            self.alarms.append(
                "SIMULATED STRUCTURAL LOAD ELEVATED"
            )

        else:
            self.condition = "NORMAL"

        return {
            "external_pressure_bar": round(
                external_pressure, 3
            ),
            "internal_pressure_bar": round(
                self.internal_pressure, 3
            ),
            "differential_pressure_bar": round(
                differential, 3
            ),
            "structural_load_index": round(
                self.load_index, 2
            ),
            "integrity_percent": self.integrity,
            "condition": self.condition,
            "alarms": self.alarms.copy()
        }
