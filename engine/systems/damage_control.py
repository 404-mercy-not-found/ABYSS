class DamageControl:

    def __init__(self):

        self.systems = {
            "propulsion": "NORMAL",
            "power": "NORMAL",
            "life_support": "NORMAL",
            "ocean_sensors": "NORMAL",
            "communications": "NORMAL",
            "auxiliary": "NORMAL"
        }

        self.incidents = []
        self.next_id = 1

    def reset(self):

        self.__init__()

    def inject_fault(self, system, simulation_time=0.0):

        if system not in self.systems:
            raise ValueError("Unknown system")

        if self.systems[system] != "NORMAL":
            return self.snapshot()

        self.systems[system] = "FAULT"

        self.incidents.append({
            "id": self.next_id,
            "system": system,
            "message": "SIMULATED EQUIPMENT FAULT",
            "time": round(simulation_time, 2),
            "acknowledged": False,
            "resolved": False
        })

        self.next_id += 1

        return self.snapshot()

    def acknowledge(self, incident_id):

        for incident in self.incidents:

            if incident["id"] == incident_id:
                incident["acknowledged"] = True

        return self.snapshot()

    def recover(self, system):

        if system not in self.systems:
            raise ValueError("Unknown system")

        self.systems[system] = "NORMAL"

        for incident in self.incidents:

            if incident["system"] == system:
                incident["resolved"] = True

        return self.snapshot()

    def snapshot(self):

        total = len(self.systems)

        healthy = sum(
            status == "NORMAL"
            for status in self.systems.values()
        )

        active = [
            incident.copy()
            for incident in self.incidents
            if not incident["resolved"]
        ]

        unacknowledged = sum(
            not incident["acknowledged"]
            for incident in active
        )

        return {
            "systems": self.systems.copy(),
            "total_systems": total,
            "healthy_systems": healthy,
            "faulted_systems": total - healthy,
            "health_index": round(
                healthy / total * 100, 2
            ),
            "active_alarms": len(active),
            "unacknowledged_alarms": unacknowledged,
            "condition": (
                "NORMAL" if healthy == total
                else "WARNING"
            ),
            "incidents": [
                incident.copy()
                for incident in self.incidents[-100:]
            ]
        }

