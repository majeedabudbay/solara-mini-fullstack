# Solara AI – Fullstack Challenge Implementation

Modern, mobile‑first campaign generator that produces AI text and images from a prompt with real‑time updates.

## Architecture
- Angular 17 frontend (`angular-frontend/`) using Angular Material, infinite scroll, theme toggle, and Socket.IO client
- NestJS 10 API (`nestjs-service/`) with TypeORM (PostgreSQL), Socket.IO gateway, static file serving for images
- Python FastAPI generator (`python-generator/`) that calls Gemini for text and Stability AI for images, writes files to `output/`
- PostgreSQL + optional pgAdmin via Docker Compose

Folder layout
```
angular-frontend/         # Angular app
nestjs-service/            # NestJS API + WebSocket gateway
python-generator/          # FastAPI text+image generator
docker-compose.yml         # DB + backend services
docker-compose.fullstack.yml  # Optional Angular via Docker
output/                    # Generated images (mounted into services)
```

## Features
- Create campaigns, view dashboard and details
- Infinite scroll on mobile and desktop, status filter
- Real‑time updates via Socket.IO (status/text/image)
- Image serving from `/static/...` (NestJS serves `output/`)
- Delete with confirmation dialog
- Light/Dark theme toggle (Angular Material‑based)

## Prerequisites
- Docker Desktop (recommended)
- Node.js 18+ (if running services locally)
- Python 3.10+ (if running generator locally)

## Quick Start (Docker recommended)
1) Create `.env` at repo root (used by docker‑compose):
```
GEMINI_API_KEY=your_gemini_api_key
STABILITY_API_KEY=your_stability_api_key
CORS_ORIGIN=http://localhost:4200
```

2) Start backend stack (DB + API + generator):
```
docker-compose up --build
```
This brings up:
- Postgres: 5432 (db name: campaigns, user/pass: postgres/postgres)
- pgAdmin: 9090 (email: admin@solara.ai, pass: admin123)
- NestJS: 3000
- Python generator: 8000

3) Start frontend locally:
```
cd angular-frontend
npm install
npm start
```
Open `http://localhost:4200`.

Optional: run everything in Docker (including Angular)
```
docker-compose -f docker-compose.fullstack.yml up --build
```

## Manual Start (without Docker)
Database (choose one):
- Use local Postgres, or run only DB via Docker:
```
docker compose up -d postgres pgadmin
```

NestJS API:
```
cd nestjs-service
npm install
set DATABASE_HOST=localhost
set DATABASE_PORT=5432
set DATABASE_NAME=campaigns
set DATABASE_USER=postgres
set DATABASE_PASSWORD=postgres
set CORS_ORIGIN=http://localhost:4200
set STABILITY_API_KEY=your_stability_api_key
npm start
```

Python generator:
```
cd python-generator
python -m venv .venv && .venv\Scripts\activate  # Windows
pip install -r requirements.txt
set GEMINI_API_KEY=your_gemini_api_key
set STABILITY_API_KEY=your_stability_api_key
python app.py
```

Angular frontend:
```
cd angular-frontend
npm install
npm start
```

## API
Base URL: `http://localhost:3000`

REST
- POST `/campaigns` body: `{ "prompt": "Your idea" }` → `{ campaignId, status }`
- GET `/campaigns?limit=10&offset=0&status=completed` → `{ total, items: Campaign[] }`
- GET `/campaigns/:id` → single Campaign
- DELETE `/campaigns/:id` → `{ message }`
- GET `/campaigns/:id/image` → `{ imagePath }`
- Static images: `/static/<filename>`

Socket.IO (real‑time)
- Namespace/path: default (`ws://localhost:3000`)
- Event: `campaign_update`
- Payload shape:
```
{
  campaignId: string,
  status: 'pending' | 'processing' | 'completed' | 'failed',
  textOutput?: string,
  imagePath?: string,
  updatedAt: string
}
```

## Data Model (Campaign)
```
id (uuid)
userId (string)
prompt (text)
status ('pending' | 'processing' | 'completed' | 'failed')
textOutput (text | null)
imagePath (string | null)  # served from /static
createdAt, updatedAt
```

## Frontend Notes
- Mobile‑first design with Angular Material
- Infinite scroll and status filter
- Real‑time via `WebSocketService` (Socket.IO)
- Confirmation dialog for deletes
- Theme toggle in header

## Development Scripts
Angular (`angular-frontend/package.json`)
- `npm start` → ng serve on 4200
- `npm run build` → production build

NestJS (`nestjs-service/package.json`)
- `npm start` → ts-node `src/main.ts`
- `npm run start:dev` → same (can be customized to use nodemon)

## Inspecting the Database
- pgAdmin at `http://localhost:9090` (admin@solara.ai / admin123)
- Connect to server: host `postgres`, user `postgres`, pass `postgres`
- DB name: `campaigns`

## Troubleshooting
- Socket.IO errors: ensure NestJS is running at 3000 and CORS_ORIGIN matches `http://localhost:4200`
- No campaigns displayed: clear status filter; backend returns all when status is empty
- Images not showing: check that `output/` is mounted and `/static/...` path resolves to `http://localhost:3000/static/...`
- Python generator failures: verify `GEMINI_API_KEY` and `STABILITY_API_KEY`; check `python-generator` logs
- TypeScript/NestJS module errors: run `npm install` in `nestjs-service`

## Security & Git Hygiene
- Secrets must go in local `.env` (not committed)
- `.gitignore` present in each service (Node/Python) to exclude `node_modules`, build output, envs, and generated files as per project needs