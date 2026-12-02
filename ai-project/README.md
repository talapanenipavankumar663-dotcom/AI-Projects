# NEXUS AI

NEXUS AI is an enterprise AI knowledge management and multi-agent RAG platform.
This repository contains the initial full-stack foundation; product workflows
and business functionality are intentionally not implemented yet.

## Project structure

- `frontend/` — React, Vite, Tailwind CSS, routing, icons, and the shared API client.
- `backend/` — FastAPI application and modular Python packages.
- `docs/` — Architecture and project documentation.

## Important files

- `frontend/src/main.jsx` — React application entry point and router setup.
- `frontend/src/App.jsx` — Minimal landing page and API connectivity indicator.
- `frontend/src/services/api.js` — Axios client configured with the API base URL.
- `frontend/.env.example` — Frontend API URL configuration template.
- `backend/app/main.py` — FastAPI app, CORS configuration, and route registration.
- `backend/app/routes/health.py` — Versioned API health-check endpoint.
- `backend/app/core/config.py` — Environment-backed application configuration.
- `backend/requirements.txt` — Backend dependencies for the planned stack.
- `backend/.env.example` — Backend configuration template; secret values are blank.

## Local development

### Backend

From `backend/`, create and activate a virtual environment, install dependencies,
and copy `.env.example` to `.env`. Then run:

```powershell
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The health endpoint is available at `http://localhost:8000/api/v1/health`.

### Frontend

From `frontend/`, install dependencies and copy `.env.example` to `.env.local`.
Then run:

```powershell
npm install
npm run dev
```

The frontend reads `VITE_API_BASE_URL` to connect to the backend. Do not put
secrets in frontend environment variables; Vite exposes them to browser code.

## Configuration and security

Provide credentials through local environment files or deployment environment
settings. Never commit real API keys, passwords, database credentials, or JWT
secrets. The checked-in `.env.example` files contain names and safe defaults only.

## Deployment

The frontend is suitable for Vercel and the backend for Render. Configure
`DATABASE_URL` to use a persistent PostgreSQL database with the required
pgvector extension.

Document uploads use the private Supabase Storage bucket `nexus-documents` so
files remain available across backend deployments and restarts. Create that
bucket in the Supabase project, then configure `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in the backend environment (including local
`backend/.env`). Keep the service-role key secret and only in the backend.
Document records and processed chunks are stored in the configured PostgreSQL
database.
