from __future__ import annotations

import os
import signal
import subprocess
import sys
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import psutil

from .config import LOG_DIR, REPO_ROOT, resolve_script

@dataclass
class ManagedAgent:
    agent_id: str
    name: str
    script: Path
    args: list[str] = field(default_factory=list)
    process: subprocess.Popen | None = None
    started_at: float | None = None
    log_path: Path | None = None
    last_exit_code: int | None = None
    lock: threading.RLock = field(default_factory=threading.RLock)

    def status(self) -> str:
        with self.lock:
            if self.process is None:
                return "stopped"
            code = self.process.poll()
            if code is None:
                return "running"
            self.last_exit_code = code
            self.process = None
            return "stopped"

class ProcessManager:
    def __init__(self) -> None:
        self._agents: dict[str, ManagedAgent] = {}
        self._lock = threading.RLock()

    def register(self, raw: dict[str, Any]) -> None:
        required = {"id", "name", "script"}
        if not required.issubset(raw):
            raise ValueError("Each agent requires id, name and script")
        agent_id = str(raw["id"]).strip()
        if not agent_id or not agent_id.replace("-", "").replace("_", "").isalnum():
            raise ValueError("Agent id may contain only letters, numbers, hyphens and underscores")
        script = resolve_script(str(raw["script"]))
        args = raw.get("args", [])
        if not isinstance(args, list) or not all(isinstance(x, str) for x in args):
            raise ValueError(f"Agent {agent_id}: args must be a list of strings")
        with self._lock:
            if agent_id in self._agents:
                raise ValueError(f"Duplicate agent id: {agent_id}")
            self._agents[agent_id] = ManagedAgent(agent_id, str(raw["name"]), script, args)

    def list_agents(self) -> list[dict[str, Any]]:
        with self._lock:
            agents = list(self._agents.values())
        return [self.describe(a) for a in agents]

    def get(self, agent_id: str) -> ManagedAgent:
        with self._lock:
            if agent_id not in self._agents:
                raise KeyError(f"Unknown agent: {agent_id}")
            return self._agents[agent_id]

    def describe(self, agent: ManagedAgent) -> dict[str, Any]:
        status = agent.status()
        pid = agent.process.pid if agent.process and agent.process.poll() is None else None
        cpu = memory = None
        if pid:
            try:
                proc = psutil.Process(pid)
                cpu = proc.cpu_percent(interval=0.0)
                memory = proc.memory_info().rss
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        return {
            "id": agent.agent_id,
            "name": agent.name,
            "script": str(agent.script.relative_to(REPO_ROOT)),
            "status": status,
            "pid": pid,
            "started_at": agent.started_at,
            "last_exit_code": agent.last_exit_code,
            "cpu_percent": cpu,
            "memory_bytes": memory,
            "log_file": str(agent.log_path.relative_to(REPO_ROOT)) if agent.log_path else None,
        }

    def start(self, agent_id: str) -> dict[str, Any]:
        agent = self.get(agent_id)
        with agent.lock:
            if agent.process and agent.process.poll() is None:
                raise RuntimeError(f"{agent.name} is already running")
            LOG_DIR.mkdir(parents=True, exist_ok=True)
            log_path = LOG_DIR / f"{agent.agent_id}.log"
            log_handle = log_path.open("a", encoding="utf-8", buffering=1)
            kwargs: dict[str, Any] = {
                "cwd": str(REPO_ROOT),
                "stdin": subprocess.DEVNULL,
                "stdout": log_handle,
                "stderr": subprocess.STDOUT,
                "shell": False,
            }
            if os.name == "nt":
                kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
            else:
                kwargs["start_new_session"] = True
            try:
                agent.process = subprocess.Popen(
                    [sys.executable, "-u", str(agent.script), *agent.args],
                    **kwargs,
                )
            except Exception:
                log_handle.close()
                raise
            # The child inherits the file handle. Close the parent's copy.
            log_handle.close()
            agent.started_at = time.time()
            agent.log_path = log_path
            agent.last_exit_code = None
            return self.describe(agent)

    def stop(self, agent_id: str, timeout_seconds: float = 12.0) -> dict[str, Any]:
        agent = self.get(agent_id)
        with agent.lock:
            proc = agent.process
            if proc is None or proc.poll() is not None:
                agent.process = None
                return self.describe(agent)
            try:
                if os.name == "nt":
                    proc.send_signal(signal.CTRL_BREAK_EVENT)
                else:
                    proc.send_signal(signal.SIGTERM)
                proc.wait(timeout=timeout_seconds)
            except subprocess.TimeoutExpired:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait(timeout=3)
            except (OSError, ValueError):
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait(timeout=3)
            agent.last_exit_code = proc.returncode
            agent.process = None
            return self.describe(agent)

    def read_log(self, agent_id: str, lines: int = 150) -> dict[str, Any]:
        agent = self.get(agent_id)
        if not agent.log_path or not agent.log_path.exists():
            return {"agent_id": agent_id, "lines": []}
        lines = max(1, min(int(lines), 1000))
        with agent.log_path.open("r", encoding="utf-8", errors="replace") as handle:
            content = handle.readlines()[-lines:]
        return {"agent_id": agent_id, "lines": [line.rstrip("\r\n") for line in content]}
