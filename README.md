# Stremio OneDrive Addon

Stream video files from your **OneDrive** inside Stremio. Self-hosted, single-account — you deploy your own Cloudflare Worker with your own Microsoft credentials. No central server ever sees your tokens or files.

Ported from [`Viren070/stremio-gdrive-addon`](https://github.com/Viren070/stremio-gdrive-addon) for Google Drive.

## How it works

A movie/series you open in Stremio → the addon resolves the title (Cinemeta/TMDB/Kitsu) → searches your OneDrive via Microsoft Graph → parses filenames for quality → returns playable streams. Playback `302`-redirects to a fresh, pre-authenticated OneDrive download URL that supports seeking.

## Setup

### 1. Register an Azure application
1. Go to <https://entra.microsoft.com> → **App registrations** → **New registration**.
2. Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**.
3. **Authentication** → **Add a platform** → **Web** → redirect URI `http://localhost:53682/callback`.
4. **Certificates & secrets** → **New client secret** → copy the **value**.
5. Note the **Application (client) ID** from the Overview page.

### 2. Get a refresh token
```bash
CLIENT_ID=<your-client-id> CLIENT_SECRET=<your-client-secret> node scripts/get-refresh-token.mjs
```
Open the printed URL, sign in, and copy the `REFRESH_TOKEN` from the terminal.

### 3. Deploy to Cloudflare
```bash
npm install
npx wrangler secret put CLIENT_ID
npx wrangler secret put CLIENT_SECRET
npx wrangler secret put REFRESH_TOKEN
# optional: npx wrangler secret put TMDB_API_KEY
npx wrangler deploy
```

(Optional, recommended) enable refresh-token rotation persistence by creating a KV namespace and uncommenting the `[[kv_namespaces]]` block in `wrangler.toml`:
```bash
npx wrangler kv namespace create TOKENS
```

### 4. Install in Stremio
Add `https://<your-worker>.<subdomain>.workers.dev/manifest.json` in Stremio (Addons → Add addon).

## Configuration

Set as `wrangler secret`s or `vars`. Behavior toggles use env vars; see `src/config/config.ts`.

| Variable | Default | Purpose |
|---|---|---|
| `CLIENT_ID` / `CLIENT_SECRET` / `REFRESH_TOKEN` | — | Azure app credentials (required) |
| `TENANT` | `common` | `common` / `consumers` / tenant id |
| `TMDB_API_KEY` | — | Enable TMDB metadata |
| `ADDON_NAME` | `OneDrive` | Display name |
| `PROXIED_PLAYBACK` | `false` | `true` = proxy bytes; `false` = 302 redirect |
| `SHOW_AUDIO_FILES` | `false` | Include audio-only files |
| `STRICT_TITLE_CHECK` | `true` | Enforce fuzzy title verification |
| `ENABLE_LIST_CATALOG` | `false` | Browse-all catalog |
| `ENABLE_SEARCH_CATALOG` | `false` | Search catalog |
| `DRIVE_IDS` / `FOLDER_IDS` | — | Comma-separated extra drives / folders |
| `MAX_FILES` | `1000` | Pagination cap |

## Security

Anyone with your addon URL can stream your OneDrive videos (the Worker has no per-user auth) — keep the URL private. Tokens are never exposed to the client or logged.

## Development

```bash
npm test            # run the test suite
npm run coverage    # coverage (≥95% gate)
npm run dev         # local wrangler dev (uses .dev.vars)
```
