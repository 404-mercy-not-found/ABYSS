
from datetime import datetime, timezone


class NavalSystems:

    def __init__(self):

        self.reset()

    def reset(self):

        self.mode = "VIRTUAL SANDBOX"
        self.status = "STANDBY"
        self.safety_interlocks = True
        self.events = []

        self.equipment = {

            "torpedo": {
                "name": "Virtual Torpedo System",
                "inventory": 4,
                "health": 100.0,
                "status": "STANDBY",
                "diagnostics": "NOT TESTED"
            },

            "mine": {
                "name": "Virtual Mine System",
                "inventory": 4,
                "health": 100.0,
                "status": "STANDBY",
                "diagnostics": "NOT TESTED"
            }

        }

        self.log_event(
            "SYSTEM",
            "Virtual naval systems initialized"
        )

        return self.snapshot()

    def log_event(self, category, message):

        self.events.append({

            "timestamp": datetime.now(
                timezone.utc
            ).isoformat(),

            "category": category,

            "message": message

        })

        self.events = self.events[-100:]

    def run_diagnostics(self):

        for equipment in self.equipment.values():

            equipment["diagnostics"] = (
                "PASS"
                if equipment["health"] >= 90
                else "INSPECTION REQUIRED"
            )

        self.log_event(
            "DIAGNOSTICS",
            "Equipment diagnostic checks completed"
        )

        return self.snapshot()

    def preview(self, category):

        if category not in self.equipment:

            raise ValueError(
                "Unknown equipment category"
            )

        self.log_event(
            "DEMONSTRATION",
            self.equipment[category]["name"]
            + " visual demonstration requested"
        )

        return {

            "category": category,

            "mode": self.mode,

            "animation": "PREVIEW",

            "status": "COMPLETE"

        }

    def snapshot(self):

        health = sum(
            item["health"]
            for item in self.equipment.values()
        ) / len(self.equipment)

        return {

            "mode": self.mode,

            "status": self.status,

            "safety_interlocks": self.safety_interlocks,

            "health_index": round(health, 2),

            "total_inventory": sum(
                item["inventory"]
                for item in self.equipment.values()
            ),

            "equipment": {

                key: value.copy()

                for key, value in self.equipment.items()

            },

            "events": [
                event.copy()
                for event in self.events
            ]

        }
