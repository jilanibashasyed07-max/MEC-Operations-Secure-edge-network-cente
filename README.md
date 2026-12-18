# AI-Secured Mobile Edge Computing Operations

Production-style final-year project for deterministic mobile edge task allocation, simulated network operations, rule-based security monitoring, and Gemini-assisted recommendations.

## Stack

- React 18, Vite, TypeScript, Recharts, Lucide
- FastAPI, SQLAlchemy, Pydantic, JWT
- SQLite; PostgreSQL-compatible via `DATABASE_URL`
- WebSockets and background metric simulation
- Google Gemini API through the backend only

## Installation

```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python seed.py
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. API documentation is at `http://localhost:8000/docs`.

## Demo credentials

Local seed accounts:

- Administrator: `admin@mec.example.com` / `Admin@123!`
- Standard user: `user@mec.example.com` / `User@123!`

Change or remove demo passwords in `backend/.env` before using beyond local development.

## Gemini setup

Set `GEMINI_API_KEY` in `backend/.env`. Gemini may analyze context and recommend actions, but this application does not allow Gemini to allocate tasks, modify records, or block IP addresses. Without a key or when unavailable, deterministic operations continue normally.

## Allocation algorithm

New tasks are allocated immediately in the FastAPI backend. Candidate nodes must be enabled and Online, satisfy CPU cores, available memory MB, bandwidth Mbps, and maximum latency constraints. The deterministic suitability score is 35% latency, 15% geographic distance, 20% available CPU, 15% available memory, and 15% available bandwidth. Geographic distance is supplemental and never the only selection factor. Unsuitable tasks remain `WAITING` and can be retried when resources change. The background simulator advances `ASSIGNED` tasks through `PROCESSING` to `COMPLETED` or `FAILED` for demonstration only.

## Security rules

The security service provides configurable rule-oriented event monitoring for repeated failed logins, unusual request frequency, suspicious IP activity, excessive traffic, abnormal request sizes, and unauthorized access. These are transparent rules, not ML/DL intrusion detection.

## Advanced features

### Automatic failover

When an enabled edge node changes to `Offline` or `Failed`, the backend finds unfinished `ASSIGNED` or `PROCESSING` allocations for that node and reuses the existing multi-factor allocator. Reassignment creates a failover event and a notification, while duplicate execution is prevented with task execution and event checks. Tasks remain `WAITING` when no replacement qualifies.

Admin endpoints: `GET /api/failover/events`, `GET /api/failover/history`, `POST /api/failover/retry`, and `GET /api/failover/statistics`. USER accounts can view only events associated with their own tasks.

### What-if simulator

The what-if module runs entirely from temporary in-memory node and task structures. It does not update live nodes, tasks or allocations. Admins can test node failures, CPU or memory overload, network congestion, traffic growth, new nodes and multiple failures. Controls and results are exposed through `/api/simulator/*`.

### Performance benchmarking

Benchmarks compare Random, Nearest-Node and Proposed Multi-Factor strategies using identical generated workloads and a user-configurable deterministic seed. The backend calculates allocation latency, simulated processing time, success/waiting counts, CPU/memory/bandwidth utilization and node load distribution. Results are persisted in `benchmark_experiments`.

## Fernly workspace animations

The Admin and USER dashboards use standard responsive card grids, animated progress bars and activity calendars. The Task Allocation workspace includes a drag-and-drop Kanban board with status persistence and interactive Low/Medium/High priority pills. Status and priority changes are validated by FastAPI endpoints and respect task ownership and administrator permissions. Components respect `prefers-reduced-motion`.

## Frontend design system

The application uses a single CSS design system for navy text, blue/cyan accents, light surfaces, standardized card radii and shadows, consistent button/input heights, responsive metric grids and aligned chart/table containers. Lucide icons follow the functional meaning of navigation and resource types. Monitoring, node, security, task, failover and benchmark pages use Recharts for real backend or isolated experiment data, with empty states and responsive overflow handling.

## Dashboard V22 glassmorphism

The interface includes a first-load splash curtain, frosted cards and sidebars, card hover bloom and edge glints, layered parallax orbs, route/profile crossfade transitions, a translucent live-status pill, Recharts glass tooltips, and a mobile magnifying navigation dock. Motion respects `prefers-reduced-motion`. These effects are frontend presentation only and do not change MEC allocation, authentication or database behavior.

## Admin menu and account management

The Admin sidebar groups related operations into Dashboard, Edge Nodes, Task Management, Network Monitoring, Security Center, Failover & Simulator, Performance Analytics, User & Admin Management, Reports and Settings. Authorized Admin accounts can create Admin or USER accounts, edit names and roles, activate or deactivate accounts and delete accounts. Account lifecycle APIs require an Admin JWT and record audit entries. Public registration always creates a USER account.

## Visualization architecture

The dashboard frontend uses Recharts and custom responsive SVG/CSS visualization components for donut, pie, radial, radar, scatter, treemap and gauge views. Heatmaps, timelines, geographic node maps and waterfalls use real or clearly simulated frontend data. Task allocation flow uses a custom SVG flow diagram rather than an unstable external diagram implementation. Traditional bar and line chart components are not used in dashboards or operational pages.

## Docker

```powershell
docker compose up --build
```

Set `GEMINI_API_KEY` in the shell or an environment file if Gemini integration is required.

## Tests

```powershell
cd backend
pytest
```
