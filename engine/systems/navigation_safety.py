
from datetime import datetime, timezone


class NavigationSafety:

    def __init__(self):

        self.reset()

    def reset(self):

        self.status = "NORMAL"
        self.pause_requested = False
        self.acknowledged = True
        self.message = "Environmental conditions normal"
        self.events = []

        return self.snapshot()

    def log_event(self):

        self.events.append({

            "timestamp": datetime.now(
                timezone.utc
            ).isoformat(),

            "status": self.status,
            "message": self.message

        })

        self.events = self.events[-100:]

    def evaluate(self, condition):

        conditions = {

            "NORMAL": (
                "NORMAL",
                "Environmental conditions normal"
            ),

            "SHALLOW_WATER": (
                "CAUTION",
                "Shallow water warning"
            ),

            "ENVIRONMENTAL_OBSTRUCTION": (
                "DANGER",
                "Environmental obstruction detected"
            ),

            "SENSOR_FAILURE": (
                "DANGER",
                "Environmental sensor unavailable"
            )

        }

        if condition not in conditions:
            raise ValueError("Unknown safety condition")

        status, message = conditions[condition]

        changed = (
            self.status != status
            or self.message != message
        )

        self.status = status
        self.message = message

        if status == "DANGER":
            self.pause_requested = True

        if changed:

            self.acknowledged = status == "NORMAL"

            self.log_event()

        return self.snapshot()

    def acknowledge(self):

        self.acknowledged = True

        return self.snapshot()

    def clear_pause(self):

        if self.status != "NORMAL":
            raise ValueError(
                "Environmental conditions must be normal"
            )

        if not self.acknowledged:
            raise ValueError(
                "Safety condition must be acknowledged"
            )

        self.pause_requested = False

        return self.snapshot()

    def snapshot(self):

        return {

            "status": self.status,

            "message": self.message,

            "pause_requested": self.pause_requested,

            "acknowledged": self.acknowledged,

            "events": [
                event.copy()
                for event in self.events
            ]

        }
