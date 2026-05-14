# Backend Integration Guide

This server is a portable Veo 3 provider node for Langflow. Backend and Langflow should treat it as the only place that owns Flow runtime queueing, captcha requests, retry policy, and runtime load balancing.

## Responsibilities

Backend responsibilities:

- Own application users, billing, permissions, product quotas, and UI.
- Create runtime pairing codes for each backend user.
- Pass the same `ownerUserId` into Langflow/Veo generation calls.
- Display capacity/job status if useful.

Langflow responsibilities:

- Call `POST /v1/veo3/generate` for one Veo 3 node.
- Use `wait: true` for synchronous flow execution, or `wait: false` and poll.
- Consume `output.mediaUrl` only when the job is `COMPLETED`.

This server responsibilities:

- Accept every valid generation request into the job queue.
- Keep jobs durable when `LANGFLOW_VEO_DATABASE_URL` is configured.
- Select user-owned browser runtimes by `ownerUserId`.
- Ask the paired extension for captcha tokens.
- Classify provider/runtime errors.
- Retry or wait when the issue can clear later.

## Pairing Flow

1. Backend calls:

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

2. User pastes the returned code into the extension.

3. Extension exchanges the code, receives a device token, and publishes runtime snapshots over WebSocket.

4. Every generation request for that user must use:

```json
{
  "ownerUserId": "backend-user-123"
}
```

## Queue Semantics

Valid jobs are not rejected because a runtime is offline, busy, cooling down, or rate-limited.

Expected waiting states:

- `QUEUED`: accepted and not yet claimed by a worker slot. This is also where overflow waits when a user has more jobs than available runtime slots.
- `RUNNING`: currently using, or trying to acquire, a runtime.
- `RETRYING` with `RUNTIME_CAPACITY_UNAVAILABLE`: a claimed job could not acquire runtime material because capacity disappeared or became stale.
- `RETRYING` with `RATE_LIMITED`: Google/Flow returned 429, quota/high-traffic, or `PUBLIC_ERROR_UNUSUAL_ACTIVITY`. This means wait/cooldown; do not treat it as a bad payload.
- `RETRYING` with `TOKEN_ACQUISITION_FAILED`: captcha token was not returned in time.

Terminal states:

- `COMPLETED`: use `output.mediaUrl`.
- `FAILED`: fail the Langflow node and surface `lastErrorCode` / `lastErrorMessage`.
- `CANCELLED`: reserved for future cancellation support.

Resource-wait retry does not consume normal retry attempts:

```json
{
  "statusCode": "RETRYING",
  "lastErrorCode": "RUNTIME_CAPACITY_UNAVAILABLE",
  "retry": {
    "attemptCount": 0,
    "resourceWait": true,
    "retryable": true
  }
}
```

For normal capacity overflow, jobs should stay `QUEUED` rather than being claimed and bounced through retry. Example: one user submits 100 jobs with 20 paired accounts. The server dispatches 80 jobs immediately and leaves 20 jobs queued. As running jobs release slots, queued jobs are claimed in order.

## Capacity Model

Default production mode:

```env
LANGFLOW_VEO_RUNTIME_SCOPE_MODE=owner
LANGFLOW_VEO_DEFAULT_RUNTIME_CAPACITY=4
LANGFLOW_VEO_RESOURCE_WAIT_DELAY_MS=10000
LANGFLOW_VEO_RATE_LIMIT_COOLDOWN_MS=300000
```

One paired extension/browser runtime is one Flow account. Each account can run up to four concurrent jobs by default, shared across image and video generation. If a user pairs 20 runtimes, that user's available capacity can reach 80 concurrent jobs. Jobs for another user cannot use these runtimes in owner mode.

The extension can publish `maxConcurrentJobs`, but the server caps it at four per runtime/account.

There is no server-side worker concurrency cap. The dispatcher counts claimable jobs in Postgres/Supabase, starts dispatcher workers for those jobs, and lets runtime acquisition enforce per-user capacity. A deployment with 100 users x 20 paired runtimes can therefore dispatch against roughly 8,000 runtime slots without changing a server cap.

Distribution is least-loaded first. For one user with 20 paired accounts:

- 4 jobs use 4 different accounts.
- 20 jobs use 20 different accounts.
- 80 jobs fill all 20 accounts to 4 jobs each.

This is not the product quota. Backend should enforce product quota separately before calling this server.

## Langflow Call Pattern

Synchronous node:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "Animate this frame with a slow push-in.",
  "modelTier": "fast",
  "aspectRatio": "16:9",
  "referenceImages": ["data:image/png;base64,..."],
  "wait": true,
  "timeoutMs": 900000
}
```

Async node:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "image",
  "imageMode": "text-to-image",
  "prompt": "A product render on white background.",
  "wait": false
}
```

Passing a previous image job to a later image/video node:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Keep the same scene and add a hand holding the product.",
  "referenceImages": [
    {
      "mediaUrl": "<previousJob.output.mediaUrl>",
      "providerMediaId": "<previousJob.output.providerMediaId>",
      "runtime": {
        "runtimeSourceKey": "<previousJob.output.runtime.runtimeSourceKey>",
        "browserId": "<previousJob.output.runtime.browserId>",
        "runtimePrincipalEmail": "<previousJob.output.runtime.runtimePrincipalEmail>"
      }
    }
  ],
  "wait": true
}
```

The provider node tries `providerMediaId` directly first, even when the later job is assigned to a different Flow account/runtime. If Google rejects the direct media reference and `mediaUrl` is present, the provider node downloads that URL, uploads it into the selected runtime account, and retries with the new upload id. Backend should keep both `output.providerMediaId` and `output.mediaUrl`; passing only a media id is faster when it works, but gives the provider no fallback if Google later rejects that id.

For image-to-video, the first `referenceImages` item is sent as `startImage`. If a second item is present, it is sent as `endImage` and the server uses the Flow start+end-image endpoint:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "video",
  "videoMode": "image-to-video",
  "model": "Veo 3.1 - Lite",
  "prompt": "Animate from this start frame to this end frame.",
  "aspectRatio": "9:16",
  "referenceImages": [
    {
      "providerMediaId": "<start-frame-media-id>",
      "cropCoordinates": { "top": 0, "left": 0, "bottom": 1, "right": 1 }
    },
    {
      "providerMediaId": "<end-frame-media-id>",
      "cropCoordinates": { "top": 0, "left": 0, "bottom": 1, "right": 1 }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

For component/reference video, set `videoMode` to `reference-to-video` or `components-to-video`. The server accepts 1-3 `referenceImages` and sends them as Flow asset images:

```json
{
  "ownerUserId": "backend-user-123",
  "mode": "video",
  "videoMode": "reference-to-video",
  "model": "Veo 3.1 - Fast",
  "prompt": "Make the subjects move together.",
  "aspectRatio": "9:16",
  "referenceImages": [
    { "providerMediaId": "<asset-media-id-1>" },
    { "providerMediaId": "<asset-media-id-2>" },
    { "providerMediaId": "<asset-media-id-3>" }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Then poll:

```http
GET /v1/jobs/LFVJOB1
```

or long-poll:

```http
POST /v1/jobs/LFVJOB1/wait
Content-Type: application/json

{ "timeoutMs": 900000 }
```

## Backend Admission Rule

Do not call `/v1/runtime/capacity` to decide whether to reject a valid generation request. Capacity can change seconds later when the user opens a browser, pairs another account, or a cooldown expires.

Use capacity endpoint for visibility:

```http
GET /v1/runtime/capacity?ownerUserId=backend-user-123
```

Use diagnostics when capacity is zero after pairing:

```http
GET /v1/runtime/diagnostics?ownerUserId=backend-user-123
```

Diagnostics returns booleans such as `hasCookie`, `hasAccessToken`, `isFresh`, and `isUsable`; it does not return cookie or token values.

Suggested UI messages:

- `freshRuntimeCount = 0`: user needs to open/pair the extension runtime.
- `availableCapacity = 0`: jobs are queued and will run when a current runtime job finishes.
- `cooldownUntil != null`: this account hit a temporary provider/captcha/rate condition.

The backend should still submit jobs unless its own business rules say no.

## Runtime Attach Checklist

- Backend creates one pairing code per backend user/account setup action.
- User installs/loads the extension in the browser profile that owns one Flow account.
- User opens `https://labs.google/...`, pairs the extension, then refreshes the Flow tab once.
- Backend checks `/v1/runtime/capacity?ownerUserId=...`.
- Treat the runtime as ready only when `freshRuntimeCount > 0` and `availableCapacity > 0`.
- Use one browser profile/extension install per Flow account. Multiple Labs tabs inside one profile do not increase capacity.
