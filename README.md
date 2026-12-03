<div align="center">

# Munim AI

### Apna khata, ab WhatsApp pe.

Voice-first digital ledger for small shops. Send a WhatsApp voice note or text; review the interpreted entry, track customer balances, and keep every correction in an append-only ledger.

[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-43853D?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Python](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

**Owner:** [Sanjeev Kumar (@sanjeev-kumar80)](https://github.com/sanjeev-kumar80)

</div>

---

## What it does

Munim AI helps a shop owner keep track of *lena* and *dena* without stopping to type into a ledger. The owner links WhatsApp, adds allowed numbers, and receives an updated balance after a message is understood and applied.

- Record credit, debit, payments and contact details from Hindi, Hinglish or English messages.
- Transcribe voice notes with a local faster-whisper service and analyze intent with a local Ollama model.
- Cross-check recognized amounts with a deterministic Hindi-number parser. Ask for confirmation when confidence is low, a name is ambiguous, or a large/sensitive action is requested.
- Keep entries append-only. Undo adds a reversal entry so the original history stays available.
- Manage contacts, individual ledgers, pending confirmations, voice-note history, reports, reminders, WhatsApp access, owner profile and feedback in the dashboard.
- Keep API data owner-scoped, paginate longer lists, and support short-lived Redis caching with an in-memory fallback.

## Product tour

| Area | What you can do |
| --- | --- |
| Public site | Learn how the WhatsApp workflow works, review privacy and technology details, and send feedback. |
| Owner dashboard | See totals, recent transactions, outstanding balances and pending actions. |
| Contacts and ledger | Search customers, record a transaction, review history, and add a reversal to correct a mistake. |
| Voice log | Review the transcript, parsed amount, confidence, processing state and audio for each note. |
| Reports | Review monthly activity and aging balances; export the ledger as CSV. |
| Owner profile | Update shop and owner details, WhatsApp number, and password. |
| Feedback inbox | Review and update the status of feedback sent from the public pages. |

## Architecture

![Munim AI architecture](docs/architecture.svg)

The dashboard and landing page are separate React/Vite apps. The Express API owns authentication, contacts, the ledger and WhatsApp orchestration. Speech recognition runs in the FastAPI service; intent analysis uses Ollama on the local machine.

### Repository layout

```text
client/       Public landing, contact and feedback pages (Vite, :5175)
dashboard/    Owner dashboard (Vite, :5174)
server/       Express API, MongoDB models, ledger and WhatsApp pipeline (:5050)
stt-service/  FastAPI + faster-whisper transcription service (:8000)
docs/         Architecture and project documentation
```

### Message-to-ledger flow

1. An allowed WhatsApp sender sends a voice note or text.
2. The server checks the sender and deduplicates the message. Voice audio is passed to the local transcription service.
3. The analysis pipeline combines Ollama output, speech confidence, Hindi-number parsing and contact matching.
4. If confirmation is required, a time-limited pending action is created and the owner is asked to confirm or cancel.
5. The ledger service writes an entry and updates the contact balance. The reply includes the transaction and resulting balance.

## Screenshots

The local landing page was opened and inspected, but the available Windows browser capture path could not save screenshots into the repository. No screenshot mockups are presented as real application captures. The architecture diagram above is generated from the documented application layers.

To complete this section, save genuine captures under `docs/screenshots/` and add them here. Suggested captures: `landing.png`, `dashboard.png`, `contacts-ledger.png`, `pending-actions.png`, `voice-log.png`, `reports.png`, `profile.png`, and `feedback.png`. Use sample data only; do not capture real customer names, phone numbers, balances, WhatsApp QR codes, passwords or tokens.

## Technology

| Layer | Main tools |
| --- | --- |
| Web UI | React, Vite, React Router, Tailwind CSS, Recharts |
| API | Node.js, Express, Zod, JWT |
| Persistence | MongoDB, Mongoose |
| WhatsApp | `whatsapp-web.js` |
| Language model | Ollama (default model: `qwen2.5:7b`) |
| Speech-to-text | FastAPI, faster-whisper, FFmpeg |
| Performance | Redis-compatible cache, in-memory cache fallback, gzip/deflate response compression, MongoDB compound indexes, pagination and debounced search |

## Requirements

- Node.js **20.19+** or **22.12+**
- Python **3.10+**
- MongoDB
- Ollama and the model configured by `OLLAMA_MODEL`
- FFmpeg and FFprobe on `PATH`
- A WhatsApp account to link the shop number
- Optional: Redis, for a shared cache across API processes. If `REDIS_URL` is unset or Redis is unavailable, the API uses a bounded in-memory TTL cache.

Munim does not require a cloud AI API key. Ollama and speech-to-text run locally. WhatsApp itself remains an external messaging service.

## Run locally

Run each service in its own terminal from the repository root.

### 1. API and MongoDB

```powershell
Copy-Item server/.env.example server/.env
```

Edit `server/.env` and set a private `AUTH_JWT_SECRET` (at least 32 characters), MongoDB URI and local service URLs as needed. Keep `.env` out of Git.

```powershell
cd server
npm install
npm run dev
```

The API connects to MongoDB and initializes the WhatsApp client on startup. Open `http://localhost:5050/health` to inspect dependency status.

### 2. Local language model

Start Ollama, then install the default model (or the model named by `OLLAMA_MODEL`):

```powershell
ollama pull qwen2.5:7b
```

### 3. Speech-to-text service

```powershell
cd stt-service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

The Whisper model downloads when first used. Install FFmpeg/FFprobe separately and make sure both commands work in PowerShell.

### 4. Owner dashboard

```powershell
cd dashboard
npm install
npm run dev
```

Open `http://localhost:5174`. Create the first owner at `/setup`, then use **Connect WhatsApp** to scan the QR code. Configure the allowed WhatsApp numbers before sending messages.

### 5. Public site

```powershell
cd client
npm install
npm run dev
```

Open `http://localhost:5175` for the landing page and `/contact` for the contact and feedback form.

## Configuration

Copy `server/.env.example` to `server/.env`. The frontend example files are `client/.env.example` and `dashboard/.env.example`.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string. |
| `AUTH_JWT_SECRET` | Private signing secret for owner sessions. |
| `PORT` | API port; defaults to `5050`. |
| `OLLAMA_URL`, `OLLAMA_MODEL` | Local Ollama endpoint and model. |
| `STT_URL`, `STT_MODEL` | Local transcription endpoint and model. |
| `REDIS_URL` | Optional Redis connection string, e.g. `redis://127.0.0.1:6379`. |
| `DASHBOARD_URL`, `CLIENT_URL`, `CORS_ORIGINS` | Allowed browser origins. |
| `TRUST_PROXY_HOPS` | Trusted reverse proxy hops; set to the exact deployed value. |
| `VITE_API_PROXY_TARGET` | API origin used by the Vite development proxies. |
| `VITE_API_BASE_URL` | Full API base path for separately hosted frontends, e.g. `https://api.example.com/api/v1`. |
| `VITE_USE_MOCK_DATA` | Set `true` only for an isolated UI preview. Real API mode is the default. |

The dashboard binds to `5174` and the public site to `5175`, both with strict ports. If a Vite dev process is already running for the project, stop that process before starting another instance. Both frontends proxy `/api/v1` to `http://localhost:5050` by default.

## API overview

All API routes use the `/api/v1` prefix. Owner endpoints require a valid owner token and scope data to that owner.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/setup`, `/auth/login` | Create the first owner or sign in. |
| `GET/PATCH` | `/auth/me` | Read or update the owner profile. |
| `PATCH` | `/auth/me/password` | Change owner password and refresh the session token. |
| `GET/POST` | `/contacts` | List/search or create contacts. Supports `page` and `limit`. |
| `GET/PATCH` | `/contacts/:id` | Read or update a contact. |
| `GET/POST` | `/contacts/:id/entries` | Page through a contact ledger or add a manual transaction. |
| `POST` | `/entries/:id/undo` | Add a reversal for a transaction. |
| `GET` | `/voice`, `/pending`, `/reports`, `/reports/summary` | Read voice history, pending actions or reports. |
| `POST` | `/pending/:id/confirm`, `/pending/:id/cancel` | Confirm or cancel a pending action. |
| `GET/POST/PATCH` | `/feedback` | Public feedback submission; authenticated inbox and status updates. |
| `GET` | `/health` | Check API dependencies. |

Paginated endpoints accept `page` (starts at `1`) and `limit` (maximum `100`) and return `items`, `page`, `limit`, `total` and `totalPages`.

## Data integrity and performance

- Money amounts are stored as integer paise. Ledger entries are append-only; corrections create reversal entries.
- A deterministic parser checks spoken Hindi amounts against model output. Low confidence, uncertain names, large amounts and sensitive intents require confirmation.
- MongoDB compound indexes support owner-scoped contact, ledger, voice-note and pending-action queries. List screens use bounded pagination and stable sorting.
- The API caches selected owner-specific reads for a short TTL. Mutations invalidate the owner's cache. Owner API responses remain `private, no-store`; do not cache them at a shared CDN.
- Express compresses responses over 1 KB when the client accepts gzip or deflate. For Cloudflare Pages or Netlify, `client/public/_headers` and `dashboard/public/_headers` give hashed Vite assets one-year immutable caching and keep HTML revalidatable.
- The landing page defers below-the-fold sections; dashboard route chunks are lazy-loaded. Contact searches are debounced by 300 ms.

## Build and checks

```powershell
cd client; npm run lint; npm run build
cd ..\dashboard; npm run lint; npm run build
cd ..\server; npm test
```

## Privacy and local files

Keep `server/.env`, `server/.wwebjs_auth/` and stored audio private. They may contain credentials or session data. Do not commit them or include customer data in screenshots. `npm run seed` in `server/` writes demo records; run it only against a disposable development database.

## License

No license file is currently included. Add a license before redistributing or publishing this project for reuse.
