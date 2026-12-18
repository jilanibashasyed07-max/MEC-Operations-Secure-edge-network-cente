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

Candidate nodes must be enabled, Online, and have sufficient CPU and memory. A deterministic score combines available CPU (30%), available memory (25%), bandwidth (25%), and latency (25%), with fallback rejection when no node qualifies.

## Security rules

The security service provides configurable rule-oriented event monitoring for repeated failed logins, unusual request frequency, suspicious IP activity, excessive traffic, abnormal request sizes, and unauthorized access. These are transparent rules, not ML/DL intrusion detection.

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
