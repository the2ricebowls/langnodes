# Langflow Veo Server

Standalone API server for Langflow to call Flow/Veo image and video generation through user-owned browser runtimes.

## Endpoints

- `POST /v1/veo3/generate`: main endpoint for a single Langflow "Veo 3" node.
- `POST /v1/runtime/pairing-codes`: create a short-lived pairing code for a user's browser runtime.
- `POST /v1/runtime/pairing-codes/exchange`: extension exchanges pairing code for a signed device token.
- `GET /v1/runtime/capacity?ownerUserId=...`: inspect fresh runtime capacity for a user.
- `GET /v1/runtime/diagnostics?ownerUserId=...`: debug paired runtimes without exposing cookie/token values.
- `POST /v1/generations/images`: submit text-to-image and wait by default.
- `POST /v1/generations/videos`: submit text-to-video or image-to-video and wait by default.
- `GET /v1/jobs/:jobCode`: check current status.
- `POST /v1/jobs/:jobCode/wait`: long-poll until terminal status or timeout.

Set `wait: false` in generation requests if Langflow should submit and poll separately. By default, the request waits until the job is terminal or `timeoutMs` expires.

Jobs are always accepted into the queue after DTO validation. Missing runtime capacity, user-owned runtime offline, provider 429/rate-limit, and temporary upstream failures do not reject the Langflow request. They move the job to `RETRYING` with `retry.resourceWait` or a retry backoff. Permanent failures such as invalid input, bad cookies, or provider fatal errors move the job to `FAILED` with `lastErrorCode` and `lastErrorMessage`.

## Langflow Node Contract

Use one Langflow custom node named `Veo 3` and call:

```http
POST http://localhost:4010/v1/veo3/generate
Content-Type: application/json
```

Image generation:

```json
{
  "ownerUserId": "langflow-user-1",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "A clean product image on a white cyclorama.",
  "endpointPreset": "navtools",
  "imageModel": "Nano Banana 2",
  "aspectRatio": "1:1",
  "seed": 123,
  "referenceImages": ["https://example.com/ref.png"],
  "parameters": {
    "guidance": 7
  },
  "wait": true,
  "timeoutMs": 900000
}
```

Video generation:

```json
{
  "ownerUserId": "langflow-user-1",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "Animate the product with a slow cinematic push-in.",
  "endpointPreset": "google-labs-v2",
  "model": "veo_3_1_i2v_s_fast_ultra_relaxed",
  "modelTier": "fast",
  "aspectRatio": "16:9",
  "durationSeconds": 8,
  "quality": "720p",
  "referenceImages": ["data:image/png;base64,..."],
  "parameters": {
    "cameraMotion": "slow_push_in"
  },
  "wait": true,
  "timeoutMs": 900000
}
```

For `videoMode: "text-to-video"`, omit `referenceImages` and `imageUrl`.

Recommended Langflow node fields:

- `mode`: `image` or `video`.
- `imageMode`: `text-to-image` or `reference-to-image`.
- `videoMode`: `text-to-video` or `image-to-video`.
- `endpointPreset`: `google-labs-v2` for the current structured Flow video endpoints, or `navtools` for the NAVTools-compatible `:runImageFx` / `video:batchAsyncGenerateVideo` payload style.
- `model`: raw Flow model key. This wins over `modelTier`.
- `modelTier`: `quality`, `fast`, `lite`, `fast-lower-priority`, or `lite-lower-priority`.
- `imageModel`: image display/model name such as `Nano Banana 2`, `Imagen 4`, or a raw image model enum.
- `aspectRatio`: `16:9`, `9:16`, `1:1`, `LANDSCAPE`, or `PORTRAIT`.
- `durationSeconds`: video duration to pass to NAVTools-compatible payloads. Defaults to `8`.
- `quality`: video quality string for NAVTools-compatible payloads. Defaults to `720p`.
- `referenceImages`: HTTP(S) image URLs, `data:image/...` strings, or reference objects from a previous job. For `image-to-video`, the first image is used as the start image.
- `runtimePrincipalEmail`: optional Google account email filter when a user has multiple paired runtimes.
- `parameters`: advanced passthrough object. Reserved keys such as `endpointPreset`, `model`, `modelTier`, `durationSeconds`, `quality`, `projectId`, and `sessionId` are consumed by the server and not duplicated into provider payloads.

The server stores the whole node payload in job input, maps it to the concrete operation, queues it, waits by default, and returns a terminal job object with `output.mediaUrl` when successful. Successful jobs also include `output.providerMediaId` and `output.runtime` when Google returns reusable media identity. If Langflow wants async behavior, send `wait: false`, then poll `GET /v1/jobs/:jobCode` or call `POST /v1/jobs/:jobCode/wait`.

Reference object form:

```json
{
  "mediaUrl": "https://flow-content.google/image/...",
  "providerMediaId": "94cd8fa7-a4a3-4395-ae44-c0704505d856",
  "runtime": {
    "runtimeSourceKey": "chrome-...",
    "browserId": "chrome-...",
    "runtimePrincipalEmail": "flow-account@example.com"
  }
}
```

When `providerMediaId` or `mediaId` is present, the server tries that Google media id directly first, even if the selected runtime is a different Flow account. If Google rejects that direct media reference and `mediaUrl`/`url` is available, the server downloads the URL, uploads it into the selected runtime account, and retries with the new uploaded media id. If only a media id is provided and Google rejects it, the job fails with the provider error because there is no URL fallback to upload.

## Runtime Capacity Model

Default mode is user-owned capacity:

```env
LANGFLOW_VEO_RUNTIME_SCOPE_MODE=owner
LANGFLOW_VEO_DEFAULT_RUNTIME_CAPACITY=4
LANGFLOW_VEO_RATE_LIMIT_COOLDOWN_MS=300000
```

One paired extension/browser tab is treated as one Flow account runtime. By default it can run up to four jobs at a time across image and video generation. If a user pairs 20 extensions from 20 Flow accounts, that user has up to 80 parallel runtime slots. Jobs for `ownerUserId=A` only use runtimes paired for `ownerUserId=A`; they never silently fall back to another user's runtime.

The dispatcher has no server-side concurrency cap. On each queue kick it counts claimable jobs in Postgres/Supabase and starts dispatcher workers for those jobs. Runtime capacity is enforced only by each user's paired runtime pool: one user with 20 paired accounts can run up to 80 jobs, while another user with one account runs up to four.

Load balancing is least-loaded first, then oldest-selected first. With 20 accounts, 4 jobs go to 4 accounts, 20 jobs go to 20 accounts, and 80 jobs fill all 20 accounts to 4 jobs each. A runtime is eligible only when it has fresh cookie/access-token material, is not cooling down after a provider rejection, matches `runtimePrincipalEmail` if requested, and has available capacity. The extension popup can publish `maxConcurrentJobs`, capped at 4 by the server; otherwise `LANGFLOW_VEO_DEFAULT_RUNTIME_CAPACITY` is used.

When claimable jobs exceed a user's available runtime slots, the extra jobs remain `QUEUED` in Postgres/Supabase. In the 100 jobs / 20 accounts case, 80 jobs run and 20 stay queued until one of the 80 running jobs releases a slot.

If a job is already claimed and capacity disappears before runtime material is acquired, the worker records:

```json
{
  "statusCode": "RETRYING",
  "lastErrorCode": "RUNTIME_CAPACITY_UNAVAILABLE",
  "retry": {
    "attemptCount": 0,
    "resourceWait": true,
    "nextRunAt": "..."
  }
}
```

This is not a failed job. The worker retries after `LANGFLOW_VEO_RESOURCE_WAIT_DELAY_MS`, and the queue is kicked immediately when a paired extension publishes a fresh runtime snapshot.

Provider 429/rate-limit is classified as `RATE_LIMITED` and also uses resource-wait behavior. Captcha rejection and temporary upstream failures use bounded retry attempts. Cookie invalid, invalid input, and provider fatal errors fail fast because waiting will not fix them.

When a runtime/account returns 429, that runtime is put on cooldown for `LANGFLOW_VEO_RATE_LIMIT_COOLDOWN_MS`. The job stays queued/retrying; if the same user has another paired runtime with capacity, later jobs can continue there. If not, the job waits until cooldown/resource capacity becomes available.

Operational rule for backend/Langflow: submit everything that passes validation. Do not pre-reject because capacity is zero. Let this server hold the queue and return/poll job state. Backend should only use `/v1/runtime/capacity` for UI visibility, warnings, or dashboards, not as a hard admission gate.

## Backend Integration

If another backend owns users/accounts, keep this server as the provider node runtime and let the backend create pairing codes per user.

See `docs/backend-integration.md` for the portable backend contract, queue semantics, capacity sizing, and recommended Langflow call pattern.

1. Backend creates a runtime pairing code:

```http
POST /v1/runtime/pairing-codes
X-Langflow-Veo-Key: <server key>
Content-Type: application/json
```

```json
{
  "ownerUserId": "backend-user-123",
  "deviceName": "flow-account-1"
}
```

2. User pastes that pairing code into the extension popup. The extension exchanges it for a device token and starts publishing runtime snapshots for `backend-user-123`.

3. Langflow calls generation with the same `ownerUserId`:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "video",
  "videoMode": "text-to-video",
  "prompt": "A cinematic scene",
  "wait": true,
  "timeoutMs": 900000
}
```

4. Backend can inspect capacity:

```http
GET /v1/runtime/capacity?ownerUserId=backend-user-123
X-Langflow-Veo-Key: <server key>
```

Response includes `freshRuntimeCount`, `totalCapacity`, `inFlightCount`, `availableCapacity`, and per-runtime email/cooldown details.

For standalone/private deployments where runtimes are intentionally shared, set `LANGFLOW_VEO_RUNTIME_SCOPE_MODE=shared`. Do not use shared mode for a multi-tenant backend unless that is explicitly the product policy.

## Storage

For durable jobs, apply `sql/schema.sql` to Supabase Postgres or regular Postgres and set:

```env
LANGFLOW_VEO_DATABASE_URL=postgres://...
```

Without `LANGFLOW_VEO_DATABASE_URL`, the server uses in-memory storage for local development only.

## Runtime Extension

Load the unpacked extension from `extension/`, create a pairing code, paste it into the popup, and keep a Google Labs Flow tab open. The extension publishes cookies, access token, browser headers, user agent, and serves captcha tokens over the socket when the server asks for runtime material.

Attach checklist:

- Run this server with `.env` configured. For real queue persistence, set `LANGFLOW_VEO_DATABASE_URL` to Supabase Postgres.
- Load `extension/` as an unpacked Chrome extension in the browser profile that owns one Flow account.
- Create a pairing code for the backend user, paste it into the extension popup, and click Pair Device.
- Keep one `https://labs.google/...` Flow tab open and refresh it once after connecting. The extension captures cookies and auth headers from real Labs requests.
- Check `GET /v1/runtime/capacity?ownerUserId=...`. The account is ready when `freshRuntimeCount > 0` and `availableCapacity > 0`.
- Use a separate browser profile/extension install per Flow account. Opening multiple Labs tabs in one profile does not create extra runtime capacity.
