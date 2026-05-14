# Portrait Image Flow Package

Status: `LOCKED_SUCCESS`

This package summarizes the live-tested portrait image generation flow using a real paired browser runtime.

## Runtime

- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Runtime mode: owner-scoped user runtime
- Expected capacity after each completed job: `availableCapacity = 4`

## Endpoint

Use the single Langflow node endpoint:

```http
POST /v1/veo3/generate
Content-Type: application/json
```

The portrait flow uses:

- `mode: "image"`
- `aspectRatio: "9:16"`
- `wait: true`
- `timeoutMs: 900000`

Do not send `endpointPreset`. The server now uses the Flow image path directly.

## Text-To-Image Portrait

Locked case: `IMG-PORTRAIT-001`

Result:

- Job: `LFVJOB1`
- Status: `COMPLETED`
- Provider model: `IMAGEN_3_5`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Output dimensions: `768x1408`
- Provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Media URL: `https://flow-content.google/image/d933de92-509e-4826-b582-205aebe3a8c1?Expires=1778544370&KeyName=labs-flow-prod-cdn-key&Signature=gHslH8hEOaNamEV1r-rBAI8YD14`

Request template:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "text-to-image",
  "prompt": "A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat, lying beside a large decorated tree, warm soft lighting, digital illustration style, 8K resolution.",
  "aspectRatio": "9:16",
  "imageModel": "Nano Banana 2",
  "wait": true,
  "timeoutMs": 900000
}
```

## One-Reference Portrait Edit

Locked case: `IMG-REFERENCE-ADD-DOG-001`

Result:

- Job: `LFVJOB3`
- Status: `COMPLETED`
- Provider model: `GEM_PIX_2`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Reference media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Output dimensions: `768x1376`
- Output provider media id: `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Media URL: `https://flow-content.google/image/8d988c93-af35-4e33-9edb-d97ccab2f9ee?Expires=1778544806&KeyName=labs-flow-prod-cdn-key&Signature=0YWBP05FHfAAPVPT_sp1DpVL6QI`

Request template:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use the reference image as the base composition. Keep the fluffy chocolate point ragdoll cat wearing the red Christmas hat beside the decorated Christmas tree, and add a friendly golden retriever puppy lying next to the cat. Match the warm soft lighting, cozy holiday mood, and digital illustration style. Preserve a vertical portrait composition with rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/d933de92-509e-4826-b582-205aebe3a8c1?Expires=1778544370&KeyName=labs-flow-prod-cdn-key&Signature=gHslH8hEOaNamEV1r-rBAI8YD14",
      "providerMediaId": "d933de92-509e-4826-b582-205aebe3a8c1",
      "runtime": {
        "runtimeSourceKey": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "browserId": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "runtimePrincipalEmail": "minhdn.on.company@gmail.com"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

## Two-Reference Portrait Edit

Locked case: `IMG-TWO-REFERENCES-BEACH-WALK-001`

Result:

- Job: `LFVJOB4`
- Status: `COMPLETED`
- Provider model: `GEM_PIX_2`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Reference media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output dimensions: `768x1376`
- Output provider media id: `30c078fa-cc47-415a-a135-d71935e96024`
- Media URL: `https://flow-content.google/image/30c078fa-cc47-415a-a135-d71935e96024?Expires=1778546306&KeyName=labs-flow-prod-cdn-key&Signature=SZ9oc1ogXnY2uOHk6UgJbVizEz8`

Request template:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/d933de92-509e-4826-b582-205aebe3a8c1?Expires=1778544370&KeyName=labs-flow-prod-cdn-key&Signature=gHslH8hEOaNamEV1r-rBAI8YD14",
      "providerMediaId": "d933de92-509e-4826-b582-205aebe3a8c1",
      "runtime": {
        "runtimeSourceKey": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "browserId": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "runtimePrincipalEmail": "minhdn.on.company@gmail.com"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/8d988c93-af35-4e33-9edb-d97ccab2f9ee?Expires=1778544806&KeyName=labs-flow-prod-cdn-key&Signature=0YWBP05FHfAAPVPT_sp1DpVL6QI",
      "providerMediaId": "8d988c93-af35-4e33-9edb-d97ccab2f9ee",
      "runtime": {
        "runtimeSourceKey": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "browserId": "chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f",
        "runtimePrincipalEmail": "minhdn.on.company@gmail.com"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

## Model Notes

- Text-to-image portrait succeeded in the older locked case with `imageModel: "Nano Banana 2"`, which mapped to `IMAGEN_3_5` at that time.
- Later web payload observations show current Flow UI mappings: `Nano Banana 2` -> `NARWHAL`, `Nano Banana Pro` -> `GEM_PIX_2`, and `Imagen 4` -> `R2I`.
- Reference-to-image succeeds when `imageModel` is omitted and the provider defaults to `GEM_PIX_2`.
- Reference-to-image failed before the alias update when forcing `imageModel: "Nano Banana 2"` because the old `IMAGEN_3_5` alias rejected reference image input with `INVALID_ARGUMENT`; retest after server restart because this label now resolves to `NARWHAL`.

## Evidence

Detailed live logs and full request/result records are in:

- `docs/live-test-casebook.md`
