
import sqlite3
import json
import csv
import io
import uuid

from pathlib import Path
from datetime import datetime, timezone


class DataHistorian:

    def __init__(self, database_path):

        self.database_path = Path(database_path)

        self.database_path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        self.session_id = str(uuid.uuid4())

        self.initialize()


    def connect(self):

        connection = sqlite3.connect(
            self.database_path,
            timeout=5
        )

        connection.row_factory = sqlite3.Row

        return connection


    def initialize(self):

        with self.connect() as connection:

            connection.execute(
                "PRAGMA journal_mode=WAL"
            )

            connection.execute("""
                CREATE TABLE IF NOT EXISTS telemetry (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    simulation_time REAL NOT NULL,
                    payload TEXT NOT NULL
                )
            """)

            connection.execute("""
                CREATE INDEX IF NOT EXISTS idx_session
                ON telemetry(session_id, simulation_time)
            """)


    def new_session(self):

        self.session_id = str(uuid.uuid4())

        return self.session_id


    def record(self, telemetry):

        timestamp = datetime.now(
            timezone.utc
        ).isoformat()

        with self.connect() as connection:

            connection.execute("""
                INSERT INTO telemetry (
                    session_id,
                    timestamp,
                    simulation_time,
                    payload
                )
                VALUES (?, ?, ?, ?)
            """, (
                self.session_id,
                timestamp,
                telemetry["simulation_time"],
                json.dumps(telemetry)
            ))


    def history(self, limit=600):

        limit = max(1, min(int(limit), 10000))

        with self.connect() as connection:

            rows = connection.execute("""
                SELECT *
                FROM telemetry
                WHERE session_id = ?
                ORDER BY id DESC
                LIMIT ?
            """, (
                self.session_id,
                limit
            )).fetchall()

        records = []

        for row in reversed(rows):

            records.append({
                "id": row["id"],
                "session_id": row["session_id"],
                "timestamp": row["timestamp"],
                "simulation_time": row["simulation_time"],
                "telemetry": json.loads(row["payload"])
            })

        return records


    def summary(self):

        with self.connect() as connection:

            total = connection.execute("""
                SELECT COUNT(*) FROM telemetry
            """).fetchone()[0]

            current = connection.execute("""
                SELECT COUNT(*)
                FROM telemetry
                WHERE session_id = ?
            """, (self.session_id,)).fetchone()[0]

        return {
            "status": "ONLINE",
            "session_id": self.session_id,
            "total_records": total,
            "session_records": current,
            "database": self.database_path.name,
            "storage_bytes": self.database_path.stat().st_size
        }


    def export_csv(self, limit=10000):

        records = self.history(limit)

        output = io.StringIO()

        writer = csv.writer(output)

        writer.writerow([
            "id",
            "session_id",
            "timestamp",
            "simulation_time",
            "telemetry_json"
        ])

        for record in records:

            writer.writerow([
                record["id"],
                record["session_id"],
                record["timestamp"],
                record["simulation_time"],
                json.dumps(record["telemetry"])
            ])

        return output.getvalue()
