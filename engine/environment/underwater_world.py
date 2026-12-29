
import math
from dataclasses import dataclass, asdict


@dataclass
class UnderwaterContact:

    contact_id: str
    category: str
    x: float
    y: float
    depth: float
    drift_x: float = 0.0
    drift_y: float = 0.0
    status: str = "ACTIVE"


class UnderwaterWorld:

    def __init__(self):

        self.contacts = {}
        self.counter = 0
        self.elapsed_time = 0.0

    def add_contact(
        self,
        category,
        x,
        y,
        depth,
        drift_x=0.0,
        drift_y=0.0
    ):

        self.counter += 1

        contact_id = f"C-{self.counter:04d}"

        contact = UnderwaterContact(
            contact_id=contact_id,
            category=category,
            x=float(x),
            y=float(y),
            depth=float(depth),
            drift_x=float(drift_x),
            drift_y=float(drift_y)
        )

        self.contacts[contact_id] = contact

        return asdict(contact)

    def remove_contact(self, contact_id):

        return self.contacts.pop(
            contact_id, None
        ) is not None

    def update(self, dt):

        dt = float(dt)

        if not math.isfinite(dt) or dt <= 0:
            return

        self.elapsed_time += dt

        for contact in self.contacts.values():

            if contact.status != "ACTIVE":
                continue

            contact.x += contact.drift_x * dt
            contact.y += contact.drift_y * dt

    def telemetry(self):

        return {
            "status": "ONLINE",
            "simulation_time": round(
                self.elapsed_time, 2
            ),
            "total_contacts": len(self.contacts),
            "contacts": [
                asdict(contact)
                for contact in self.contacts.values()
            ]
        }

    def reset(self):

        self.contacts.clear()
        self.counter = 0
        self.elapsed_time = 0.0

    def load_demo(self):

        self.reset()

        self.add_contact(
            "ROCK_FORMATION", 120, 80, 50
        )

        self.add_contact(
            "RESEARCH_BUOY", -90, 140, 20
        )

        self.add_contact(
            "MARINE_LIFE", 70, -110, 45,
            drift_x=0.2,
            drift_y=0.1
        )

        self.add_contact(
            "UNKNOWN_OBJECT", -130, -60, 65
        )

        return self.telemetry()
