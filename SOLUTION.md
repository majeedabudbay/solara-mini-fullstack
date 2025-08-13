# Solution Architecture and Engineering Notes

This document explains the end-to-end design decisions, trade-offs, and future work for the Solara AI full‑stack application. It complements the README (how to run) with the “why” behind the architecture.

## 1) High‑Level Architecture

The system consists of four primary components:

- Angular Frontend (Angular 17)
  - Angular Material for UI components and theming
  - Mobile‑first responsive layout
  - Infinite scroll for listing campaigns
  - Socket.IO client for real‑time updates

- NestJS API (Nest 10)
  - TypeORM with PostgreSQL for persistence
  - REST endpoints for campaigns (create, list, get, delete)
  - Socket.IO Gateway for real‑time campaign updates
  - Static file serving for generated images (`/static/...`)

- Python Generator (FastAPI)
  - Generates text (Gemini) and images (Stability AI)
  - Writes images to a shared `output/` directory

- PostgreSQL (+ optional pgAdmin)
  - Stores campaigns and their lifecycle

Data flow (happy path):
1. User submits a prompt (Angular → NestJS `POST /campaigns`).
2. NestJS persists a new campaign with status `pending`, broadcasts creation, then sets status `processing` and calls the Python generator.
3. Python returns generated text + a relative image path. NestJS updates the record to `completed` and broadcasts an update.
4. Angular receives real‑time updates and re-renders the card (text preview, image, status chip).

Static files: NestJS serves the `output/` directory via `/static`, so any returned `imagePath` is resolvable at `http://localhost:3000/static/<filename>`.

Real‑time: Socket.IO broadcasts uniform `campaign_update` events for creation, status, text and image completion, and failure.

## 2) Frontend Architecture (Angular)

- Technology
  - Angular 17 Standalone Components
  - Angular Material (chips, buttons, dialogs, toolbar, spinner, etc.)
  - RxJS for real‑time subscriptions

- Key Modules
  - `WebSocketService`: Owns the single Socket.IO client connection and exposes Observables for connection state and campaign updates.
  - `CampaignService`: REST calls to NestJS for CRUD and list operations.
  - Feature pages: `campaign-list`, `campaign-create`, `campaign-detail`.

- UI/UX
  - Mobile‑first card layout with rounded containers
  - Infinite scroll (list fetches `limit/offset`) instead of pagination
  - Status filter (“All” returns everything; empty state differentiated for filter vs no data)
  - Delete confirmation dialog (Material Dialog) honoring dark/light themes
  - Loading indicators for generating state (spinner + text)
  - Theme toggle in header; Material theming with minimal custom CSS

- Real‑time Update Handling
  - The list component subscribes to `WebSocketService.campaignUpdates`
  - When a known campaign updates, it replaces the item immutably (new array reference) to trigger change detection
  - If a new campaign is created while the user is on another page of results, we refresh the list when relevant statuses arrive

- Notable Decisions
  - Angular Material instead of custom CSS per requirement; only minimal CSS for layout and theme adjustments
  - Infinite scroll for both mobile and web to keep UX consistent and simple
  - Removed redundant per‑card “details” buttons (entire card is clickable)

## 3) Backend Architecture (NestJS)

- Technology
  - NestJS 10, TypeORM, PostgreSQL
  - Socket.IO Gateway (`@nestjs/websockets` + `@nestjs/platform-socket.io`)
  - `@nestjs/serve-static` for `/static` image serving from `output/`

- Modules
  - `CampaignModule`: Controller, Service, Gateway, Entity, DTOs
  - `TypeOrmModule.forRoot` config reads env vars; `synchronize: true` during development

- REST Endpoints
  - `POST /campaigns`: create campaign and trigger processing
  - `GET /campaigns?limit&offset&status`: list with filters; returns `{ total, items }`
  - `GET /campaigns/:id`: retrieve one
  - `GET /campaigns/:id/image`: resolve a campaign’s image path
  - `DELETE /campaigns/:id`: remove campaign (+ deletes image file if present)

- Real‑time
  - Gateway broadcasts a normalized `campaign_update` payload across all clients
  - Events emitted on creation, status change, completed (with text/image), and failed

- Processing Workflow
  - `create()` persists a record with `pending`, then calls `processCampaign()`
  - `processCampaign()` updates to `processing`, calls Python, writes final `completed` or `failed` status
  - On any status change, an appropriate broadcast is emitted

- Notable Decisions
  - Socket.IO chosen over raw `ws` for reliability and automatic reconnection; consistent event framing
  - File system storage for images (simple, fast for the challenge) with static serving; mounted `output/` volume so Python and Nest share files
  - Hardcoded `userId` (single‑user) to keep focus on core functionality

## 4) Python Generator (FastAPI)

- Technology
  - FastAPI for HTTP endpoints
  - External providers: Gemini (text), Stability AI (image)
  - Writes outputs to `output/`; responds with `{ text, imagePath }`

- Provider Decisions
  - Started with Gemini + Stable Diffusion via Hugging Face, but moved image generation to Stability AI’s official API for reliability
  - Clearer quotas and authentication behavior, fewer authorization pitfalls compared to ad‑hoc HF models

## 5) Key Engineering Decisions & Trade‑offs

- Angular Material vs Custom CSS
  - Decision: Material everywhere, minimal CSS for layout/theming only (per requirements)
  - Trade‑off: Slightly less visual uniqueness vs speed, consistency, and accessibility

- Infinite Scroll vs Pagination
  - Decision: Infinite scroll on all form factors
  - Trade‑off: Simpler UX and code path, but harder to “jump” to arbitrary pages; mitigated with filters

- Socket.IO vs Raw WebSocket
  - Decision: Socket.IO
  - Trade‑off: Slightly more overhead; gains auto‑reconnect, event semantics, CORS handling, better DX

- File Storage vs Object Storage (S3) for Images
  - Decision: Local file system via Docker volume (fast to implement, easy to serve)
  - Trade‑off: Not horizontally scalable without shared storage; good enough for the challenge

- TypeORM `synchronize: true`
  - Decision: Enabled for development speed
  - Trade‑off: Not suitable for production; migrations should be used later

- Minimal State Management
  - Decision: Avoid NgRx in favor of simple services and Observables
  - Trade‑off: Less boilerplate and faster delivery; could add NgRx if app grows

- Hardcoded `userId`
  - Decision: Single‑user scope for challenge
  - Trade‑off: No multi‑tenant logic; low risk for demo

- Error Handling & Logs
  - Decision: Verbose logs in backend for debugging filters, queries, and updates
  - Trade‑off: Noisy logs; should be toned down and structured in production

## 6) What I’d Add With More Time

- Production‑grade builds and deploy
  - Docker multi‑stage builds, slim images, health checks, graceful shutdowns
  - Reverse proxy (Nginx/Caddy) with TLS and HTTP/2 for assets and API

- Storage & media
  - Move generated images to S3/Cloud Storage; serve via CDN
  - Signed URLs and lifecycle policies; metadata (dimensions, size)

- Robust background processing
  - Queue (BullMQ/RabbitMQ) for campaign processing instead of inline calls
  - Retries with backoff, dead‑letter queue, idempotency keys

- Database hardening
  - Migrations (TypeORM CLI), strict schemas, indices for status/createdAt
  - Remove `synchronize: true`; seed scripts for demo data

- Observability & Quality
  - Structured logs (pino/winston), distributed tracing, metrics, dashboards
  - Error reporting (Sentry), audit logs for deletes
  - Unit/E2E tests (Jest for Nest, Cypress/Playwright for Angular)

- Frontend
  - Extract large templates into smaller presentational components
  - Skeleton loaders, better empty and error states
  - Accessibility audits (focus management, contrast, screen readers)
  - Search query and multi‑facet filters; saved filters

- Security and auth
  - AuthN/AuthZ (JWT or OAuth), multi‑tenant userId associations
  - Rate limiting, helmet, CORS hardening, input validation everywhere

- Real‑time polish
  - Use Socket.IO rooms (e.g., per‑user) instead of broadcasting to all
  - Offline handling & optimistic UIs

## 7) Known Limitations (current state)

- No authentication/multi‑user support; `userId` is a placeholder
- Local disk storage for images; not scalable across replicas
- Verbose debug logs in backend; acceptable for a challenge
- Some UI layout and style logic resides inline; could be extracted/refined

## 8) Screenshots
you can view at /screenshots