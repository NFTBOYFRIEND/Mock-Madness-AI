from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .config import api_host, api_port, load_agents
from .process_manager import ProcessManager

manager = ProcessManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        for raw in load_agents():
            manager.register(raw)
    except Exception as exc:
        # Keep the API available so the dashboard can display configuration errors.
        app.state.startup_error = str(exc)
    else:
        app.state.startup_error = None
    yield
    for agent in manager.list_agents():
        if agent["status"] == "running":
            try:
                manager.stop(agent["id"])
            except Exception:
                pass

app = FastAPI(title="Mock Madness Operations Controller", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:3000", "http://localhost:3000"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

class AgentActionResponse(BaseModel):
    id: str
    name: str
    script: str
    status: str
    pid: int | None = None
    started_at: float | None = None
    last_exit_code: int | None = None
    cpu_percent: float | None = None
    memory_bytes: int | None = None
    log_file: str | None = None

@app.get("/api/health")
def health():
    return {"ok": True, "service": "mock-madness-ops", "host": api_host(), "port": api_port()}

@app.get("/api/agents", response_model=list[AgentActionResponse])
def agents():
    return manager.list_agents()

@app.get("/api/agents/{agent_id}", response_model=AgentActionResponse)
def agent_detail(agent_id: str):
    try:
        return manager.describe(manager.get(agent_id))
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@app.post("/api/agents/{agent_id}/start", response_model=AgentActionResponse)
def start_agent(agent_id: str):
    try:
        return manager.start(agent_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (RuntimeError, ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

@app.post("/api/agents/{agent_id}/stop", response_model=AgentActionResponse)
def stop_agent(agent_id: str):
    try:
        return manager.stop(agent_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

@app.get("/api/agents/{agent_id}/logs")
def agent_logs(agent_id: str, lines: int = Query(default=150, ge=1, le=1000)):
    try:
        return manager.read_log(agent_id, lines)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@app.get("/api/system")
def system_metrics():
    import psutil
    return {
        "cpu_percent": psutil.cpu_percent(interval=0.1),
        "memory_percent": psutil.virtual_memory().percent,
        "memory_used_bytes": psutil.virtual_memory().used,
        "memory_total_bytes": psutil.virtual_memory().total,
        "disk_percent": psutil.disk_usage(str(Path.home().anchor or "/")).percent,
    }

@app.get("/api/config/status")
def config_status():
    return {"startup_error": getattr(app.state, "startup_error", None)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("ops_dashboard.main:app", host=api_host(), port=api_port(), reload=False)
