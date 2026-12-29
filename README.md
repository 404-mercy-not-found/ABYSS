<div align="center">

<img src="static/images/logo.png" width="180" alt="ABYSS Logo">

# ABYSS

### Submarine Engineering System

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Release](https://img.shields.io/badge/Release-v1.0-blue)

**Developed by OE-SS**

Offensive Engineering - Shankar Squad

**A PURP.CO Group Initiative**

</div>

---

## Overview

ABYSS is an interactive submarine engineering simulation
platform designed for educational exploration of control
systems, marine engineering, system monitoring and
integrated simulation environments.

It combines a Python simulation engine with a web-based
engineering interface and persistent telemetry recording.

## Engineering Workspaces

| Workspace | Function |
|---|---|
| Command Centre | Central simulation monitoring |
| Navigation | Navigation and safety supervision |
| Engineering | Engineering telemetry |
| Propulsion | Propulsion system simulation |
| Power Systems | Electrical power monitoring |
| Life Support | Internal environmental monitoring |
| Ocean Sensors | Simulated ocean measurements |
| Damage Control | Fault simulation and alarm management |
| Data Historian | SQLite telemetry recording and CSV export |
| Sonar | Simulated underwater contact visualization |
| Naval Systems | Virtual equipment inventory and diagnostics |

## Core Features

- Interactive engineering dashboard
- PID-based control simulation
- Simulated submarine dynamics
- Environmental and system telemetry
- Fault injection and alarm acknowledgement
- Scenario-based protective simulation pause
- Underwater contact visualization
- Persistent SQLite data historian
- Session-based telemetry recording
- CSV data export
- Simulation pause, resume and reset
- REST API

## Technology Stack

- Python
- FastAPI
- Uvicorn
- NumPy
- SciPy
- SQLite
- HTML
- CSS
- JavaScript

## Installation

Download or clone this repository and open a terminal
inside the ABYSS directory.

Use a Python version compatible with the pinned dependencies.

### Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app
```

### Linux / macOS

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app
```

## Access the Interface

Open the following URL in your browser:

http://127.0.0.1:8000/dashboard

Interactive API documentation:

http://127.0.0.1:8000/docs

## Project Structure

```text
ABYSS/
|-- engine/
|-- static/
|   |-- css/
|   |-- js/
|   |-- images/
|-- templates/
|-- tests/
|-- data/
|-- main.py
|-- requirements.txt
|-- README.md
|-- .gitignore
```

## Testing

Run the included automated tests:

```bash
python -m unittest discover -s tests -v
```

Development verification includes PID controller tests,
API integration checks, system diagnostics and global
reset verification.

## Limitations

ABYSS is an educational software simulation, not a
validated submarine digital twin or operational control
system.

Sonar contacts and navigation safety conditions are
simulated. Naval equipment features are limited to
virtual inventory, diagnostics and visual demonstrations.

The software does not implement operational weapon
deployment, targeting, guidance or autonomous evasion.

## Development

Developed by **OE-SS (Offensive Engineering - Shankar Squad)**.

**PURP.CO Group Initiative**

---
