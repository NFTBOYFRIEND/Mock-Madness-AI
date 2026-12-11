from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

DASHBOARD_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = DASHBOARD_DIR.parent
DATA_DIR = DASHBOARD_DIR / "data"
LOG_DIR = DATA_DIR / "logs"
AGENT_CONFIG = DASHBOARD_DIR / "config" / "agents.json"

def ensure_local_dirs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    AGENT_CONFIG.parent.mkdir(parents=True, exist_ok=True)

def load_agents() -> list[dict[str, Any]]:
    ensure_local_dirs()
    if not AGENT_CONFIG.exists():
        example = DASHBOARD_DIR / "config" / "agents.example.json"
        if example.exists():
            AGENT_CONFIG.write_text(example.read_text(encoding="utf-8"), encoding="utf-8")
        else:
            AGENT_CONFIG.write_text("[]", encoding="utf-8")
    try:
        data = json.loads(AGENT_CONFIG.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read agent configuration: {exc}") from exc
    if not isinstance(data, list):
        raise RuntimeError("config/agents.json must contain a JSON array")
    return data

def resolve_script(script_value: str) -> Path:
    candidate = (REPO_ROOT / script_value).resolve()
    # Agent scripts must remain inside this repository; no arbitrary executable paths.
    if candidate != REPO_ROOT and REPO_ROOT not in candidate.parents:
        raise ValueError("Agent script must be located inside the Mock Madness repository")
    if candidate.suffix.lower() != ".py":
        raise ValueError("Only Python (.py) agent scripts are allowed")
    if not candidate.is_file():
        raise FileNotFoundError(f"Agent script not found: {candidate}")
    return candidate

def api_host() -> str:
    # Local-only by design. Do not expose process controls to the LAN.
    return os.getenv("OPS_DASHBOARD_HOST", "127.0.0.1")

def api_port() -> int:
    return int(os.getenv("OPS_DASHBOARD_PORT", "8765"))
