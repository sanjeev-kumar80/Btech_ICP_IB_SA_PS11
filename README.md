# Munim AI

Munim AI keeps a small-business khata from WhatsApp voice notes and text. The project runs as four independently started parts:

- `client/`: public landing, contact and feedback pages (Vite, port 5175).
- `dashboard/`: owner dashboard (Vite, port 5174).
- `server/`: Express API, MongoDB ledger, WhatsApp client, and local AI orchestration (port 5050).
- `stt-service/`: local FastAPI + faster-whisper speech recognition service (port 8000).

The server pipeline and feature code are organized under `server/src/{bot,config,controllers,middleware,models,pipeline,routes,services}`. Dashboard pages, reusable UI, layout, and API access are separated under `dashboard/src/{pages,components,services}`. Money is stored as integer paise. Ledger entries are append-only; undo adds a reversal entry.

## Local setup

Requirements: Node.js 20.19+ (or 22.12+), Python 3.10+, MongoDB, Ollama, and FFmpeg/FFprobe on PATH. WhatsApp pairing needs a phone with WhatsApp. AI and speech recognition run locally; the app does not include or need a cloud AI API key.

1. Copy `server/.env.example` to `server/.env`, then set a long random `AUTH_JWT_SECRET` and your local service URLs if they differ from the defaults. Keep `.env` private.
2. Install and start the API:

   ```powershell
   cd server
   npm install
   npm run dev
   ```

3. Start Ollama, then download the model named by `OLLAMA_MODEL` (default `qwen2.5:7b`):

   ```powershell
   ollama pull qwen2.5:7b
   ```

4. Set up the local speech service in another terminal:

   ```powershell
   cd stt-service
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn main:app --host 127.0.0.1 --port 8000
   ```

   The Whisper model downloads on first use. Install FFmpeg/FFprobe separately and ensure both commands work in PowerShell.

5. Start the owner dashboard in another terminal:

   ```powershell
   cd dashboard
   npm install
   npm run dev
   ```

   Open `http://localhost:5174`, create the first owner at `/setup`, then use **Connect WhatsApp** and scan the displayed QR code. Add permitted phone numbers to the allow-list. The landing page is available separately with `cd client; npm install; npm run dev` at `http://localhost:5175`.

## Configuration

The example env files are `server/.env.example`, `dashboard/.env.example`, and `client/.env.example`. The dashboard binds strictly to port 5174 and the public client to port 5175; Vite reports a clear error if either port is occupied instead of silently moving to another port. Both development servers proxy `/api/v1` to port 5050. If your server uses a different port, set `VITE_API_PROXY_TARGET` in each app's `.env.local` and restart it. For separately hosted production frontends, set `VITE_API_BASE_URL` to the full API base path (for example `https://api.example.com/api/v1`) and allow both frontend origins in the server's `CORS_ORIGINS` setting. The dashboard uses real API data by default; `VITE_USE_MOCK_DATA=true` is only for a disconnected UI preview.

For Cloudflare Pages or Netlify, each frontend's `public/_headers` applies immutable one-year caching to Vite's content-hashed `/assets/*` files, disables HTML caching so deployments update promptly, and sets baseline browser security headers. Authenticated and owner-specific API responses are marked `private, no-store` and must never be cached at a shared CDN. The public health response may be cached at the edge for 15 seconds. If the API is behind a trusted reverse proxy, configure `TRUST_PROXY_HOPS` to the exact number of proxy hops so feedback rate limits use the client address.

## Performance

- Owner-scoped report, dashboard and contact-list reads use a short-lived Redis cache. Configure `REDIS_URL` to enable the shared cache; if Redis is unset or unavailable, the server falls back to a bounded in-memory TTL cache. Ledger and contact writes invalidate that owner's cached data.
- Express compresses responses over 1 KB when the browser accepts gzip or deflate. CDN headers only cache Vite's content-hashed assets; never place authenticated API data in a shared cache.
- The public landing page defers below-the-fold sections until they approach the viewport. The dashboard already lazy-loads route chunks; contact search waits 300 ms after typing before requesting a new page.
- Contact, ledger, voice-note, pending-action and reminder lists use bounded pagination with stable sort keys. MongoDB compound indexes target owner-scoped page and status filters, and list queries select only fields needed by the screen and use `.lean()`.
- MongoDB connections use a bounded pool and explicit server-selection and queue timeouts to avoid unbounded request waits.

WhatsApp session credentials are saved under the server's configured local session directory. Back up or remove that directory only when you intend to preserve or reset the linked session. `npm run seed` in `server/` inserts demo records and should only be used with a disposable development database.

## Build

Run `npm run build` from `client/` and `dashboard/` to build the two Vite apps. Run `npm run dev` from `server/` for the API and WhatsApp worker.
