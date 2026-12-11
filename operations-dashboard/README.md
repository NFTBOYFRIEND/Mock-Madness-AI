# Mock Madness AI Operations Dashboard — Phase 1

This folder contains the Windows-local operations controller. It is deliberately separate from the existing Mock Madness agents.

## Safety boundaries

- The API binds to `127.0.0.1` by default; do not expose it to the LAN or internet.
- Agent entries may only launch Python scripts inside the repository.
- Commands are launched with `shell=False`; no arbitrary shell command endpoint exists.
- Logs and local agent configuration are stored under this folder and ignored by Git.
- Phase 1 supports start, stop, process metrics and log tailing. Cooperative pause/resume is not implemented yet.
- Stop first sends a graceful console signal, then escalates to terminate/kill after timeouts. Existing agents should be updated to handle graceful shutdown before relying on this for production work.

## Setup on Windows

Open PowerShell in the repository root:

```powershell
cd operations-dashboard/backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..\..
Copy-Item operations-dashboard\config\agents.example.json operations-dashboard\config\agents.json
```

Edit `operations-dashboard\config\agents.json` so each `script` matches the actual relative path and filename in your local repository. Do not copy API keys into this file.

Start the API:

```powershell
cd operations-dashboard\backend
..\.venv\Scripts\python.exe -m uvicorn ops_dashboard.main:app --host 127.0.0.1 --port 8765
```

Check:

- Health: http://127.0.0.1:8765/api/health
- Agents: http://127.0.0.1:8765/api/agents
- API docs: http://127.0.0.1:8765/docs

## Current limitations

- Process state is held in memory; a controller restart will not reattach to processes started outside it.
- Existing manually started PowerShell/CMD processes are not automatically adopted or controlled.
- Pause/resume and durable action history are planned for a later phase.
- Validate agent script paths before starting. Do not use this first phase to launch both agents against production data until graceful shutdown behavior has been tested.
