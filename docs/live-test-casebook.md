# Live Test Casebook

This file records live provider cases that were verified against a real paired browser runtime.

## Error Classification Note - PUBLIC_ERROR_UNUSUAL_ACTIVITY

- Recorded at: 2026-05-12 Asia/Bangkok
- Provider HTTP status: `403`
- Provider status field: `PERMISSION_DENIED`
- Provider detail reason: `PUBLIC_ERROR_UNUSUAL_ACTIVITY`
- Meaning: Google/Flow is throttling the runtime for unusual or too-frequent activity.
- Server classification: `RATE_LIMITED`
- Server behavior: cooldown the selected runtime, keep the job in retry/resource-wait flow, and wait before trying again.
- This is not recorded as a payload-shape failure and should not be treated as a permanent permission/configuration error.

## Web Payload Observation - R2I Landscape With Two References

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/projects/<flow-project-id>/flowMedia:batchGenerateImages`
- Provider image model name: `R2I`
- UI model label shown by Labs: `Imagen 4`
- UI aspect ratio: `16:9`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_LANDSCAPE`
- UI count/multiplier: `1x`
- Reference input shape: two entries with `imageInputType: "IMAGE_INPUT_TYPE_REFERENCE"` and provider media ids in `name`.
- Observed successful provider output model: `R2I`
- Observed successful provider output dimensions: `1408x768`

Sanitized provider request shape:

```json
{
  "clientContext": {
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    },
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "sessionId": ";<timestamp>"
  },
  "mediaGenerationContext": {
    "batchId": "<batch-id>"
  },
  "useNewMedia": true,
  "requests": [
    {
      "clientContext": {
        "recaptchaContext": {
          "token": "[REDACTED]",
          "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
        },
        "projectId": "<flow-project-id>",
        "tool": "PINHOLE",
        "sessionId": ";<timestamp>"
      },
      "imageModelName": "R2I",
      "imageAspectRatio": "IMAGE_ASPECT_RATIO_LANDSCAPE",
      "structuredPrompt": {
        "parts": [
          {
            "text": "<prompt>"
          }
        ]
      },
      "seed": 605582,
      "imageInputs": [
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-1>"
        },
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-2>"
        }
      ]
    }
  ]
}
```

## Web Payload Observation - NARWHAL Portrait With Two References

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/projects/<flow-project-id>/flowMedia:batchGenerateImages`
- Provider image model name: `NARWHAL`
- UI model label shown by Labs: `Nano Banana 2`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Reference input shape: two entries with `imageInputType: "IMAGE_INPUT_TYPE_REFERENCE"` and provider media ids in `name`.
- Seed: `381596`
- Observed successful provider output model: `NARWHAL`
- Observed successful provider output media id: `b32b931c-7d62-4111-8b83-3e68c5aa7ace`
- Observed successful provider output dimensions: `768x1376`
- Media URL: `https://flow-content.google/image/b32b931c-7d62-4111-8b83-3e68c5aa7ace?Expires=1778546813&KeyName=labs-flow-prod-cdn-key&Signature=NlaDE41o8rZmMhm6ph2JlPQWaGM`

Sanitized provider request shape:

```json
{
  "clientContext": {
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    },
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "sessionId": ";<timestamp>"
  },
  "mediaGenerationContext": {
    "batchId": "<batch-id>"
  },
  "useNewMedia": true,
  "requests": [
    {
      "clientContext": {
        "recaptchaContext": {
          "token": "[REDACTED]",
          "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
        },
        "projectId": "<flow-project-id>",
        "tool": "PINHOLE",
        "sessionId": ";<timestamp>"
      },
      "imageModelName": "NARWHAL",
      "imageAspectRatio": "IMAGE_ASPECT_RATIO_PORTRAIT",
      "structuredPrompt": {
        "parts": [
          {
            "text": "<prompt>"
          }
        ]
      },
      "seed": 381596,
      "imageInputs": [
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-1>"
        },
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-2>"
        }
      ]
    }
  ]
}
```

Notes:

- This web observation supersedes the older server-side assumption that `Nano Banana 2` maps to `IMAGEN_3_5` for the Flow image path.
- The local server mapping was updated so API callers can send `imageModel: "Nano Banana 2"` and get provider key `NARWHAL`.

## Web Payload Observation - GEM_PIX_2 Portrait With Two References

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/projects/<flow-project-id>/flowMedia:batchGenerateImages`
- Provider image model name: `GEM_PIX_2`
- UI model label shown by Labs: `Nano Banana Pro`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Reference input shape: two entries with `imageInputType: "IMAGE_INPUT_TYPE_REFERENCE"` and provider media ids in `name`.
- Seed: `809444`
- Response payload in thread: not provided

Sanitized provider request shape:

```json
{
  "clientContext": {
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    },
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "sessionId": ";<timestamp>"
  },
  "mediaGenerationContext": {
    "batchId": "<batch-id>"
  },
  "useNewMedia": true,
  "requests": [
    {
      "clientContext": {
        "recaptchaContext": {
          "token": "[REDACTED]",
          "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
        },
        "projectId": "<flow-project-id>",
        "tool": "PINHOLE",
        "sessionId": ";<timestamp>"
      },
      "imageModelName": "GEM_PIX_2",
      "imageAspectRatio": "IMAGE_ASPECT_RATIO_PORTRAIT",
      "structuredPrompt": {
        "parts": [
          {
            "text": "<prompt>"
          }
        ]
      },
      "seed": 809444,
      "imageInputs": [
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-1>"
        },
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-2>"
        }
      ]
    }
  ]
}
```

Notes:

- The local server mapping was updated so API callers can send `imageModel: "Nano Banana Pro"` and get provider key `GEM_PIX_2`.
- Because no response payload was included for this capture, this entry records the web request mapping only.

## Web Payload Observation - R2I Portrait With Three References

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- User note: this was described as creating 4 images at once with web label `Imagen 4` in portrait mode.
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/projects/<flow-project-id>/flowMedia:batchGenerateImages`
- Provider image model name: `R2I`
- UI model label shown by Labs: `Imagen 4`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Reference input shape: three entries with `imageInputType: "IMAGE_INPUT_TYPE_REFERENCE"` and provider media ids in `name`.
- Seed: `480024`
- Observed successful provider output model: `R2I`
- Observed successful provider output media id: `63523e89-f6b1-47eb-930b-29468c502c1f`
- Observed successful provider output dimensions: `768x1408`
- Media URL: `https://flow-content.google/image/63523e89-f6b1-47eb-930b-29468c502c1f?Expires=1778547031&KeyName=labs-flow-prod-cdn-key&Signature=AFmMNjDBtfTYo5qWEadleZ1_5f4`

Sanitized provider request shape:

```json
{
  "clientContext": {
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    },
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "sessionId": ";<timestamp>"
  },
  "mediaGenerationContext": {
    "batchId": "<batch-id>"
  },
  "useNewMedia": true,
  "requests": [
    {
      "clientContext": {
        "recaptchaContext": {
          "token": "[REDACTED]",
          "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
        },
        "projectId": "<flow-project-id>",
        "tool": "PINHOLE",
        "sessionId": ";<timestamp>"
      },
      "imageModelName": "R2I",
      "imageAspectRatio": "IMAGE_ASPECT_RATIO_PORTRAIT",
      "structuredPrompt": {
        "parts": [
          {
            "text": "<prompt>"
          }
        ]
      },
      "seed": 480024,
      "imageInputs": [
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-1>"
        },
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-2>"
        },
        {
          "imageInputType": "IMAGE_INPUT_TYPE_REFERENCE",
          "name": "<reference-media-id-3>"
        }
      ]
    }
  ]
}
```

Notes:

- The pasted request/response body shows one entry in `requests` and one returned media item. It confirms `R2I` accepts three reference images in portrait mode.
- A separate payload with multiple entries in `requests` would be needed to document true multi-output or 4-image batch generation shape.

## Web Payload Observation - I2V Start Image Portrait Fast

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/video:batchAsyncGenerateVideoStartImage`
- UI mode: video from image, start-frame image only
- UI model label shown by Labs: `Veo 3.1 - Fast`
- Provider video model key: `veo_3_1_i2v_s_fast_portrait`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Provider start image shape: `startImage.mediaId` plus `startImage.cropCoordinates`
- Prompt: `Làm họ chuyển động đi ạ.`
- Seed: `3432`
- Initial provider status: `MEDIA_GENERATION_STATUS_PENDING`
- Initial operation/media id: `6837ec55-e370-446b-9c9c-45364d4b5df8`
- UI credit estimate shown in screenshot: `20` credits
- Response media status: pending, not a completed video URL yet

Sanitized provider request shape:

```json
{
  "mediaGenerationContext": {
    "batchId": "<batch-id>",
    "audioFailurePreference": "BLOCK_SILENCED_VIDEOS"
  },
  "clientContext": {
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "userPaygateTier": "PAYGATE_TIER_ONE",
    "sessionId": ";<timestamp>",
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    }
  },
  "requests": [
    {
      "aspectRatio": "VIDEO_ASPECT_RATIO_PORTRAIT",
      "textInput": {
        "structuredPrompt": {
          "parts": [
            {
              "text": "Làm họ chuyển động đi ạ."
            }
          ]
        }
      },
      "videoModelKey": "veo_3_1_i2v_s_fast_portrait",
      "metadata": {},
      "seed": 3432,
      "startImage": {
        "mediaId": "<start-image-media-id>",
        "cropCoordinates": {
          "top": 0.01515151515151526,
          "left": 0,
          "bottom": 0.9848484848484848,
          "right": 1
        }
      }
    }
  ],
  "useV2ModelConfig": true
}
```

Notes:

- This observation differs from the older server defaults: I2V portrait fast should use `veo_3_1_i2v_s_fast_portrait`, not `veo_3_1_i2v_s_fast_portrait_ultra_relaxed`.
- The local server now preserves `cropCoordinates` from the start image reference object and maps display label `Veo 3.1 - Fast` to the observed provider key for I2V portrait.

## IMG-PORTRAIT-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 01:06 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `text-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Nano Banana 2`
- Provider model: `IMAGEN_3_5`
- Output dimensions: `768x1408`
- Provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Media URL: `https://flow-content.google/image/d933de92-509e-4826-b582-205aebe3a8c1?Expires=1778544370&KeyName=labs-flow-prod-cdn-key&Signature=gHslH8hEOaNamEV1r-rBAI8YD14`

Prompt:

```text
A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat, lying beside a large decorated tree, warm soft lighting, digital illustration style, 8K resolution.
```

Request:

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

Notes:

- This case confirms the Flow image path works after removing the legacy preset/NavTools path.
- At the time of this older server test, the display model name `Nano Banana 2` was mapped to provider model key `IMAGEN_3_5`.
- Later web payload observation shows the current Flow UI sends `Nano Banana 2` as provider model key `NARWHAL`; the server alias mapping has been updated accordingly.
- Runtime capacity returned to `availableCapacity = 4` after completion.

## IMG-REFERENCE-ADD-DOG-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 01:13 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB3`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Provider model: `GEM_PIX_2`
- Reference provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Output provider media id: `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output dimensions: `768x1376`
- Media URL: `https://flow-content.google/image/8d988c93-af35-4e33-9edb-d97ccab2f9ee?Expires=1778544806&KeyName=labs-flow-prod-cdn-key&Signature=0YWBP05FHfAAPVPT_sp1DpVL6QI`

Prompt:

```text
Use the reference image as the base composition. Keep the fluffy chocolate point ragdoll cat wearing the red Christmas hat beside the decorated Christmas tree, and add a friendly golden retriever puppy lying next to the cat. Match the warm soft lighting, cozy holiday mood, and digital illustration style. Preserve a vertical portrait composition with rich detail, 8K resolution.
```

Request:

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

Notes:

- The same request failed before the alias update when forcing `imageModel: "Nano Banana 2"` because the old mapped provider model `IMAGEN_3_5` rejected reference image input with `INVALID_ARGUMENT`.
- Omitting `imageModel` let the provider use default `GEM_PIX_2`, which accepted the same reference media id and completed successfully.

## IMG-TWO-REFERENCES-BEACH-WALK-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 01:38 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB4`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Provider model: `GEM_PIX_2`
- Reference provider media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output provider media id: `30c078fa-cc47-415a-a135-d71935e96024`
- Output dimensions: `768x1376`
- Media URL: `https://flow-content.google/image/30c078fa-cc47-415a-a135-d71935e96024?Expires=1778546306&KeyName=labs-flow-prod-cdn-key&Signature=SZ9oc1ogXnY2uOHk6UgJbVizEz8`

Prompt:

```text
Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.
```

Request:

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

Notes:

- This case confirms two reference images can be passed in a single Flow image job.
- Google response recorded both reference media ids in `imageGenerationImageInputs`.

## IMG-R2I-TWO-REFERENCES-LANDSCAPE-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 01:46 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB5`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `16:9`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_LANDSCAPE`
- Image model request: `R2I`
- UI model label observed from Labs: `Imagen 4`
- Provider model: `R2I`
- Seed: `605582`
- Reference provider media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output provider media id: `ff7ffe13-2fca-4812-82fe-4463bb3de495`
- Output dimensions: `1408x768`
- Media URL: `https://flow-content.google/image/ff7ffe13-2fca-4812-82fe-4463bb3de495?Expires=1778546780&KeyName=labs-flow-prod-cdn-key&Signature=0ObHtCg-KIto-iW4h9DRfoMnUQ4`

Prompt:

```text
cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, landscape 16:9 composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, landscape 16:9 composition, rich detail, 8K resolution.",
  "aspectRatio": "16:9",
  "imageModel": "R2I",
  "seed": 605582,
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

Notes:

- This case confirms server-side `imageModel: "R2I"` matches the user-observed Labs UI model label `Imagen 4`.
- With two `IMAGE_INPUT_TYPE_REFERENCE` inputs and `aspectRatio: "16:9"`, the provider returned landscape dimensions `1408x768`.
- The user-provided bearer token and recaptcha token from the captured curl were not stored.

## IMG-R2I-TEXT-LANDSCAPE-001 - LOCKED_FAILURE

- Verified at: 2026-05-12 01:52 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB6`
- Status: `FAILED`
- Input mode: `image`
- Image mode: `text-to-image`
- Aspect ratio request: `16:9`
- Image model request: `R2I`
- UI model label being tested: `Imagen 4`
- Seed: `605583`
- Reference provider media ids: none
- Retry attempts: `4`
- Retry exhausted: `true`
- Last error code: `PROVIDER_TEMPORARY_ERROR`
- Last error message: `Internal error encountered.`
- Runtime capacity after failure: `availableCapacity = 4`

Prompt:

```text
A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat, lying beside a large decorated tree, warm soft lighting, digital illustration style, landscape 16:9 composition, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "text-to-image",
  "prompt": "A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat, lying beside a large decorated tree, warm soft lighting, digital illustration style, landscape 16:9 composition, 8K resolution.",
  "aspectRatio": "16:9",
  "imageModel": "R2I",
  "seed": 605583,
  "referenceImages": [],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This failure is for explicit `R2I` with no reference images.
- The same provider model `R2I` succeeded in `IMG-R2I-TWO-REFERENCES-LANDSCAPE-001` when two reference inputs were provided.
- The provider reported a retryable internal error until the server exhausted retries; no output media id was produced.

## IMG-R2I-ONE-REFERENCE-LANDSCAPE-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 01:54 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB7`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `16:9`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_LANDSCAPE`
- Image model request: `R2I`
- UI model label being tested: `Imagen 4`
- Provider model: `R2I`
- Seed: `605584`
- Reference provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Output provider media id: `15a60a49-2453-40cd-9f4e-e5c51d667332`
- Output dimensions: `1408x768`
- Media URL: `https://flow-content.google/image/15a60a49-2453-40cd-9f4e-e5c51d667332?Expires=1778547242&KeyName=labs-flow-prod-cdn-key&Signature=_tVlQTMTbL3iiOCU4zmwfYPkSzU`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.",
  "aspectRatio": "16:9",
  "imageModel": "R2I",
  "seed": 605584,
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

Notes:

- `R2I` accepted exactly one `IMAGE_INPUT_TYPE_REFERENCE` input.
- The provider returned the same landscape output size as the two-reference R2I case: `1408x768`.
- The job had one transient `RUNTIME_CAPACITY_UNAVAILABLE` retry before completing; final job status is still `COMPLETED`.

## IMG-IMAGEN4-LABEL-ONE-REFERENCE-LANDSCAPE-001 - LOCKED_FAILURE

- Verified at: 2026-05-12 01:55 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB8`
- Status: `FAILED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `16:9`
- Image model request: `Imagen 4`
- Server mapping at test time: `Imagen 4` -> `IMAGEN_4`
- UI model label from captured Labs request: `Imagen 4`
- Provider key observed in captured Labs request: `R2I`
- Seed: `605586`
- Reference provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Last error code: `PROVIDER_FATAL_ERROR`
- Last error message: `Request contains an invalid argument.`
- Retry attempts: `0`
- Retryable: `false`

Prompt:

```text
Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.",
  "aspectRatio": "16:9",
  "imageModel": "Imagen 4",
  "seed": 605586,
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

Notes:

- This case indicates the API-facing display label `Imagen 4` is not safe for the current reference-to-image path.
- The user-captured Labs request shows the same UI label sends `imageModelName: "R2I"` to the provider.
- Fixed after this test: the server alias mapping now resolves `Imagen 4` to provider key `R2I`.

## IMG-R2I-TWO-REFERENCES-PORTRAIT-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:00 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB9`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `R2I`
- UI model label being tested: `Imagen 4`
- Provider model: `R2I`
- Seed: `605587`
- Reference provider media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output provider media id: `fd9fd523-3dc2-4c0d-920f-652008c22ef6`
- Output dimensions: `768x1408`
- Media URL: `https://flow-content.google/image/fd9fd523-3dc2-4c0d-920f-652008c22ef6?Expires=1778547607&KeyName=labs-flow-prod-cdn-key&Signature=u7Nvqgu37WBZIIkqdc8UhD59J1U`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Create a vertical portrait scene where they walk together on a quiet snowy holiday street with warm shop lights and gentle snowfall, a happy child holding their leashes, cohesive digital illustration style, soft warm lighting, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Create a vertical portrait scene where they walk together on a quiet snowy holiday street with warm shop lights and gentle snowfall, a happy child holding their leashes, cohesive digital illustration style, soft warm lighting, rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "imageModel": "R2I",
  "seed": 605587,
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

Notes:

- This case confirms explicit `R2I` supports portrait `9:16` with two reference images.
- The provider returned `IMAGE_ASPECT_RATIO_PORTRAIT` and dimensions `768x1408`.
- The job saw several retryable `FLOW_VEO_CAPTCHA_REJECTED` attempts before succeeding; final job status is `COMPLETED`.

## IMG-DEFAULT-TWO-REFERENCES-LANDSCAPE-001 - LOCKED_RUNTIME_FAILURE

- Verified at: 2026-05-12 02:05 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB10`
- Status: `FAILED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `16:9`
- Image model request: omitted
- Expected provider default: `GEM_PIX_2`
- Seed: `605588`
- Reference provider media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Retry attempts: `4`
- Retry exhausted: `true`
- Last error code: `FLOW_VEO_CAPTCHA_REJECTED`
- Last error message: `reCAPTCHA evaluation failed`
- Runtime capacity after failure: `availableCapacity = 4`
- Runtime cooldown after failure: provider rejected captcha/runtime material until `2026-05-11T19:06:41.775Z`
- Runtime logged-in email observed after failure: `null`

Prompt:

```text
Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Place them together in a warm seaside walk at golden hour with a happy child holding their leashes, sandy beach, gentle ocean waves, cohesive digital illustration style, 16:9 landscape composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Place them together in a warm seaside walk at golden hour with a happy child holding their leashes, sandy beach, gentle ocean waves, cohesive digital illustration style, 16:9 landscape composition, rich detail, 8K resolution.",
  "aspectRatio": "16:9",
  "seed": 605588,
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

Notes:

- This is recorded as a runtime/captcha failure, not a confirmed model/config incompatibility.
- No provider output media id was produced.
- Because the runtime email was observed as `null` after this failure and the account entered cooldown, pause live testing until the extension/runtime refreshes cleanly.

## IMG-IMAGEN4-LABEL-ONE-REFERENCE-LANDSCAPE-RETEST-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:20 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after image model alias update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate an older pre-restart case.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `16:9`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_LANDSCAPE`
- Image model request: `Imagen 4`
- Server mapping after fix: `Imagen 4` -> `R2I`
- Provider model: `R2I`
- Seed: `605589`
- Reference provider media id: `d933de92-509e-4826-b582-205aebe3a8c1`
- Output provider media id: `9dceb024-1983-4f21-b11e-85be8aa4f58f`
- Output dimensions: `1408x768`
- Media URL: `https://flow-content.google/image/9dceb024-1983-4f21-b11e-85be8aa4f58f?Expires=1778548814&KeyName=labs-flow-prod-cdn-key&Signature=gTFBBAgg6n0f2RL9JKZea3jkAZA`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use the reference image to preserve the same fluffy chocolate point ragdoll cat wearing the cute red Christmas hat. Recompose it into a cozy landscape Christmas living room scene beside a large decorated tree, warm soft lighting, digital illustration style, 16:9 composition, rich detail, 8K resolution.",
  "aspectRatio": "16:9",
  "imageModel": "Imagen 4",
  "seed": 605589,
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

Notes:

- This retest confirms the API-facing display label `Imagen 4` now resolves to provider model `R2I` and succeeds.
- The job saw retryable `FLOW_VEO_CAPTCHA_REJECTED` attempts before succeeding; final job status is `COMPLETED`.

## IMG-NANO-BANANA-2-TWO-REFERENCES-PORTRAIT-RETEST-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:21 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after image model alias update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB2`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Nano Banana 2`
- Server mapping after fix: `Nano Banana 2` -> `NARWHAL`
- Provider model: `NARWHAL`
- Seed: `381596`
- Reference provider media ids:
  - `d933de92-509e-4826-b582-205aebe3a8c1`
  - `8d988c93-af35-4e33-9edb-d97ccab2f9ee`
- Output provider media id: `abb58a6d-455d-4a50-825e-59018fa281c2`
- Output dimensions: `768x1376`
- Media URL: `https://flow-content.google/image/abb58a6d-455d-4a50-825e-59018fa281c2?Expires=1778548866&KeyName=labs-flow-prod-cdn-key&Signature=UzB4T7cAypIImFGjlLv8Yr7eCKs`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "imageModel": "Nano Banana 2",
  "seed": 381596,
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

Notes:

- This retest confirms the API-facing display label `Nano Banana 2` now resolves to provider model `NARWHAL` and succeeds with two reference inputs.
- The output dimensions match the user-captured Labs response for `NARWHAL` portrait: `768x1376`.

## IMG-NANO-BANANA-PRO-TWO-REFERENCES-PORTRAIT-RETEST-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:22 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after image model alias update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB3`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Nano Banana Pro`
- Server mapping after fix: `Nano Banana Pro` -> `GEM_PIX_2`
- Provider model: `GEM_PIX_2`
- Seed: `809444`
- Reference provider media ids:
  - `abb58a6d-455d-4a50-825e-59018fa281c2`
  - `9dceb024-1983-4f21-b11e-85be8aa4f58f`
- Output provider media id: `6bdb07a6-7fa1-4031-a22e-df1805117bda`
- Output dimensions: `768x1376`
- Media URL: `https://flow-content.google/image/6bdb07a6-7fa1-4031-a22e-df1805117bda?Expires=1778548924&KeyName=labs-flow-prod-cdn-key&Signature=Fz4g735xXiQUhk0wAP4UAnukWz8`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use both reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "imageModel": "Nano Banana Pro",
  "seed": 809444,
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/abb58a6d-455d-4a50-825e-59018fa281c2?Expires=1778548866&KeyName=labs-flow-prod-cdn-key&Signature=UzB4T7cAypIImFGjlLv8Yr7eCKs",
      "providerMediaId": "abb58a6d-455d-4a50-825e-59018fa281c2",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/9dceb024-1983-4f21-b11e-85be8aa4f58f?Expires=1778548814&KeyName=labs-flow-prod-cdn-key&Signature=gTFBBAgg6n0f2RL9JKZea3jkAZA",
      "providerMediaId": "9dceb024-1983-4f21-b11e-85be8aa4f58f",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This retest confirms the API-facing display label `Nano Banana Pro` now resolves to provider model `GEM_PIX_2` and succeeds with two reference inputs.
- The output dimensions match the portrait reference-output family from `GEM_PIX_2`: `768x1376`.

## IMG-IMAGEN4-THREE-REFERENCES-PORTRAIT-RETEST-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:25 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after image model alias update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB4`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `reference-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Imagen 4`
- Server mapping after fix: `Imagen 4` -> `R2I`
- Provider model: `R2I`
- Seed: `480024`
- Reference provider media ids:
  - `abb58a6d-455d-4a50-825e-59018fa281c2`
  - `6bdb07a6-7fa1-4031-a22e-df1805117bda`
  - `9dceb024-1983-4f21-b11e-85be8aa4f58f`
- Output provider media id: `6a116dad-8803-4f79-9163-ad8bc882b10a`
- Output dimensions: `768x1408`
- Media URL: `https://flow-content.google/image/6a116dad-8803-4f79-9163-ad8bc882b10a?Expires=1778549087&KeyName=labs-flow-prod-cdn-key&Signature=1MkDT6DktcvSb5pDM7zZBj5Qxjs`
- Runtime capacity after completion: `availableCapacity = 4`

Prompt:

```text
Use the three reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "reference-to-image",
  "prompt": "Use the three reference images to preserve the same fluffy chocolate point ragdoll cat in the red Christmas hat and the same friendly golden retriever puppy. Transform the scene into a warm seaside walk at golden hour: the cat and dog are walking together on a sandy beach near gentle ocean waves, and a happy child is gently holding their leashes and walking beside them. Keep a cohesive digital illustration style, soft warm lighting, charming holiday details, vertical portrait composition, rich detail, 8K resolution.",
  "aspectRatio": "9:16",
  "imageModel": "Imagen 4",
  "seed": 480024,
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/abb58a6d-455d-4a50-825e-59018fa281c2?Expires=1778548866&KeyName=labs-flow-prod-cdn-key&Signature=UzB4T7cAypIImFGjlLv8Yr7eCKs",
      "providerMediaId": "abb58a6d-455d-4a50-825e-59018fa281c2",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/6bdb07a6-7fa1-4031-a22e-df1805117bda?Expires=1778548924&KeyName=labs-flow-prod-cdn-key&Signature=Fz4g735xXiQUhk0wAP4UAnukWz8",
      "providerMediaId": "6bdb07a6-7fa1-4031-a22e-df1805117bda",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/9dceb024-1983-4f21-b11e-85be8aa4f58f?Expires=1778548814&KeyName=labs-flow-prod-cdn-key&Signature=gTFBBAgg6n0f2RL9JKZea3jkAZA",
      "providerMediaId": "9dceb024-1983-4f21-b11e-85be8aa4f58f",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This case confirms the API server accepts three `referenceImages` and forwards them as three `IMAGE_INPUT_TYPE_REFERENCE` entries.
- The provider returned `modelNameType: "R2I"`, `IMAGE_ASPECT_RATIO_PORTRAIT`, and dimensions `768x1408`.
- This case does not yet prove true 4-output batching because the provider response contains one generated media item.

## VID-I2V-START-IMAGE-PORTRAIT-FAST-001 - LOCKED_PERMISSION_FAILURE

- Verified at: 2026-05-12 02:32 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after I2V payload update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Runtime diagnostics: usable runtime with access token, authorization header, cookie, and Flow page URL `https://labs.google/fx/tools/flow`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoStartImage`
- Operation: `VIDEO_IMAGE_TO_VIDEO`
- Job code: `LFVJOB1`
- Status: `FAILED`
- Input mode: `video`
- Video mode: `image-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio intended: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Fast`
- Server mapping after fix: `Veo 3.1 - Fast` -> `veo_3_1_i2v_s_fast_portrait`
- Start image provider media id: `6a116dad-8803-4f79-9163-ad8bc882b10a`
- Start image crop coordinates:
  - top: `0.01515151515151526`
  - left: `0`
  - bottom: `0.9848484848484848`
  - right: `1`
- Seed: `3432`
- Last error code: `PROVIDER_FATAL_ERROR`
- Last error message: `The caller does not have permission`
- Retry attempts: `0`
- Retryable: `false`
- Runtime capacity after failure: `availableCapacity = 4`

Prompt:

```text
Làm họ chuyển động đi ạ.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "Làm họ chuyển động đi ạ.",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "9:16",
  "seed": 3432,
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/6a116dad-8803-4f79-9163-ad8bc882b10a?Expires=1778549087&KeyName=labs-flow-prod-cdn-key&Signature=1MkDT6DktcvSb5pDM7zZBj5Qxjs",
      "providerMediaId": "6a116dad-8803-4f79-9163-ad8bc882b10a",
      "cropCoordinates": {
        "top": 0.01515151515151526,
        "left": 0,
        "bottom": 0.9848484848484848,
        "right": 1
      },
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This is recorded as an account/provider permission failure, not a confirmed payload-shape failure.
- Unit tests verify the server now emits the observed Labs payload shape: `audioFailurePreference`, runtime account `userPaygateTier` fetched once by the extension background from the credits endpoint with fallback `PAYGATE_TIER_TWO`, `startImage.cropCoordinates`, and `videoModelKey: "veo_3_1_i2v_s_fast_portrait"`.
- To complete a live success case, pair or select a runtime account that has access to Veo video generation. The user-captured web response showed a permitted account receiving pending operation/media id `6837ec55-e370-446b-9c9c-45364d4b5df8`.

## Web Payload Observation - I2V Start And End Image Portrait Lite

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/video:batchAsyncGenerateVideoStartAndEndImage`
- UI mode: video from image, start-frame image plus end-frame image
- UI model label shown by Labs: `Veo 3.1 - Lite`
- Provider video model key: `veo_3_1_interpolation_lite`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Provider start image shape: `startImage.mediaId` plus `startImage.cropCoordinates`
- Provider end image shape: `endImage.mediaId` plus `endImage.cropCoordinates`
- Start image provider media id: `ced20fdc-442a-4b4c-92ad-2767801ae7f4`
- End image provider media id: `a202805a-21fd-4bf3-993a-34b0a3041649`
- Prompt: `lam ho chuyen dong di a` (original capture used Vietnamese accents)
- Seed: `30790`
- Response payload in thread: not provided

Sanitized provider request shape:

```json
{
  "mediaGenerationContext": {
    "batchId": "<batch-id>",
    "audioFailurePreference": "BLOCK_SILENCED_VIDEOS"
  },
  "clientContext": {
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "userPaygateTier": "PAYGATE_TIER_ONE",
    "sessionId": ";<timestamp>",
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    }
  },
  "requests": [
    {
      "aspectRatio": "VIDEO_ASPECT_RATIO_PORTRAIT",
      "textInput": {
        "structuredPrompt": {
          "parts": [
            {
              "text": "<prompt>"
            }
          ]
        }
      },
      "videoModelKey": "veo_3_1_interpolation_lite",
      "metadata": {},
      "seed": 30790,
      "startImage": {
        "mediaId": "ced20fdc-442a-4b4c-92ad-2767801ae7f4",
        "cropCoordinates": {
          "top": 0,
          "left": 0.3465909090909091,
          "bottom": 1,
          "right": 0.6534090909090909
        }
      },
      "endImage": {
        "mediaId": "a202805a-21fd-4bf3-993a-34b0a3041649",
        "cropCoordinates": {
          "top": 0.01515151515151526,
          "left": 0,
          "bottom": 0.9848484848484848,
          "right": 1
        }
      }
    }
  ],
  "useV2ModelConfig": true
}
```

Notes:

- The local server now treats `referenceImages[0]` as the start image and `referenceImages[1]` as the end image for API `image-to-video` jobs.
- When an end image is present, the server uses endpoint `video:batchAsyncGenerateVideoStartAndEndImage`.
- Unit tests verify the server emits `videoModelKey: "veo_3_1_interpolation_lite"` for `model: "Veo 3.1 - Lite"` with start+end image input.

## VID-I2V-START-END-PORTRAIT-LITE-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 02:42 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after start+end I2V payload update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Runtime diagnostics before test: usable runtime with access token, authorization header, cookie, and Flow page URL `https://labs.google/fx/tools/flow`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoStartAndEndImage`
- Operation: `VIDEO_IMAGE_TO_VIDEO`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `video`
- Video mode: `image-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Lite`
- Server mapping after fix: `Veo 3.1 - Lite` with an end image -> `veo_3_1_interpolation_lite`
- Provider output model: `veo_3_1_interpolation_lite`
- Start image provider media id: `6a116dad-8803-4f79-9163-ad8bc882b10a`
- End image provider media id: `6bdb07a6-7fa1-4031-a22e-df1805117bda`
- Output provider operation/media id: `0f4d60a2-4bfe-49db-8529-6503cee61b96`
- Output video URL: `https://flow-content.google/video/0f4d60a2-4bfe-49db-8529-6503cee61b96?Expires=1778550126&KeyName=labs-flow-prod-cdn-key&Signature=NjsxfFd_lEDRBz-Pkjg1pkb1cmk`
- Remaining credits reported by provider: `24360`
- Retry attempts: `0`

Prompt:

```text
lam ho chuyen dong di a
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "lam ho chuyen dong di a",
  "model": "Veo 3.1 - Lite",
  "aspectRatio": "9:16",
  "seed": 30790,
  "runtimePrincipalEmail": "veoanti82444495@anna57.sbs",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/6a116dad-8803-4f79-9163-ad8bc882b10a?Expires=1778549087&KeyName=labs-flow-prod-cdn-key&Signature=1MkDT6DktcvSb5pDM7zZBj5Qxjs",
      "providerMediaId": "6a116dad-8803-4f79-9163-ad8bc882b10a",
      "cropCoordinates": {
        "top": 0,
        "left": 0.3465909090909091,
        "bottom": 1,
        "right": 0.6534090909090909
      },
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/6bdb07a6-7fa1-4031-a22e-df1805117bda?Expires=1778548924&KeyName=labs-flow-prod-cdn-key&Signature=Fz4g735xXiQUhk0wAP4UAnukWz8",
      "providerMediaId": "6bdb07a6-7fa1-4031-a22e-df1805117bda",
      "cropCoordinates": {
        "top": 0.01515151515151526,
        "left": 0,
        "bottom": 0.9848484848484848,
        "right": 1
      },
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This case locks the local API contract for start+end image-to-video: `referenceImages[0]` -> `startImage`, `referenceImages[1]` -> `endImage`.
- The provider completed in about 63 seconds and returned `MEDIA_GENERATION_STATUS_SUCCESSFUL`.
- The earlier start-only Fast case failed on account permission, but this Lite interpolation case succeeded on the same paired runtime account.

## Web Payload Observation - R2V Component Assets Portrait Fast

- Recorded at: 2026-05-12 Asia/Bangkok
- Source: user-captured Labs/Flow web request and screenshot
- Secret handling: bearer token and recaptcha token were intentionally not stored.
- Provider endpoint shape: `POST /v1/video:batchAsyncGenerateVideoReferenceImages`
- UI mode: video from components/assets
- UI model label shown by Labs: `Veo 3.1 - Fast`
- Provider video model key: `veo_3_1_r2v_fast_portrait`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- UI aspect ratio: `9:16`
- UI count/multiplier: `1x`
- Reference input shape: up to three entries in `referenceImages`, each with `mediaId` and `imageUsageType: "IMAGE_USAGE_TYPE_ASSET"`
- Captured reference media ids:
  - `a202805a-21fd-4bf3-993a-34b0a3041649`
  - `63523e89-f6b1-47eb-930b-29468c502c1f`
  - `ced20fdc-442a-4b4c-92ad-2767801ae7f4`
- Prompt: `Lam ho di chuyen di a` (original capture used Vietnamese accents)
- Seed: `9465`
- UI credit estimate shown in screenshot: `20` credits
- Response payload in thread: not provided

Sanitized provider request shape:

```json
{
  "mediaGenerationContext": {
    "batchId": "<batch-id>",
    "audioFailurePreference": "BLOCK_SILENCED_VIDEOS"
  },
  "clientContext": {
    "projectId": "<flow-project-id>",
    "tool": "PINHOLE",
    "userPaygateTier": "PAYGATE_TIER_ONE",
    "sessionId": ";<timestamp>",
    "recaptchaContext": {
      "token": "[REDACTED]",
      "applicationType": "RECAPTCHA_APPLICATION_TYPE_WEB"
    }
  },
  "requests": [
    {
      "aspectRatio": "VIDEO_ASPECT_RATIO_PORTRAIT",
      "textInput": {
        "structuredPrompt": {
          "parts": [
            {
              "text": "<prompt>"
            }
          ]
        }
      },
      "videoModelKey": "veo_3_1_r2v_fast_portrait",
      "metadata": {},
      "seed": 9465,
      "referenceImages": [
        {
          "mediaId": "<asset-media-id-1>",
          "imageUsageType": "IMAGE_USAGE_TYPE_ASSET"
        },
        {
          "mediaId": "<asset-media-id-2>",
          "imageUsageType": "IMAGE_USAGE_TYPE_ASSET"
        },
        {
          "mediaId": "<asset-media-id-3>",
          "imageUsageType": "IMAGE_USAGE_TYPE_ASSET"
        }
      ]
    }
  ],
  "useV2ModelConfig": true
}
```

Notes:

- The local server now exposes this as API `videoMode: "reference-to-video"` with alias `videoMode: "components-to-video"`.
- The server validates this mode to 1-3 `referenceImages`.
- Unit tests verify the server emits endpoint `video:batchAsyncGenerateVideoReferenceImages`, asset image usage type, and `videoModelKey: "veo_3_1_r2v_fast_portrait"` for `model: "Veo 3.1 - Fast"` in portrait mode.

## VID-R2V-COMPONENTS-PORTRAIT-FAST-001 - LOCKED_PERMISSION_FAILURE

- Verified at: 2026-05-12 02:48 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after R2V component payload update
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime principal: `veoanti82444495@anna57.sbs`
- Runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Runtime capacity before and after failure: `availableCapacity = 4`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoReferenceImages`
- Operation: `VIDEO_REFERENCE_TO_VIDEO`
- Job code: `LFVJOB1`
- Status: `FAILED`
- Input mode: `video`
- Video mode: `reference-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio intended: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Fast`
- Server mapping after fix: `Veo 3.1 - Fast` + component mode -> `veo_3_1_r2v_fast_portrait`
- Reference provider media ids:
  - `6a116dad-8803-4f79-9163-ad8bc882b10a`
  - `6bdb07a6-7fa1-4031-a22e-df1805117bda`
  - `9dceb024-1983-4f21-b11e-85be8aa4f58f`
- Seed: `9465`
- Last error code: `PROVIDER_FATAL_ERROR`
- Last error message: `The caller does not have permission`
- Retry attempts: `0`
- Retryable: `false`

Prompt:

```text
Lam ho di chuyen di a
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "reference-to-video",
  "prompt": "Lam ho di chuyen di a",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "9:16",
  "seed": 9465,
  "runtimePrincipalEmail": "veoanti82444495@anna57.sbs",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/6a116dad-8803-4f79-9163-ad8bc882b10a?Expires=1778549087&KeyName=labs-flow-prod-cdn-key&Signature=1MkDT6DktcvSb5pDM7zZBj5Qxjs",
      "providerMediaId": "6a116dad-8803-4f79-9163-ad8bc882b10a",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/6bdb07a6-7fa1-4031-a22e-df1805117bda?Expires=1778548924&KeyName=labs-flow-prod-cdn-key&Signature=Fz4g735xXiQUhk0wAP4UAnukWz8",
      "providerMediaId": "6bdb07a6-7fa1-4031-a22e-df1805117bda",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    },
    {
      "mediaUrl": "https://flow-content.google/image/9dceb024-1983-4f21-b11e-85be8aa4f58f?Expires=1778548814&KeyName=labs-flow-prod-cdn-key&Signature=gTFBBAgg6n0f2RL9JKZea3jkAZA",
      "providerMediaId": "9dceb024-1983-4f21-b11e-85be8aa4f58f",
      "runtime": {
        "runtimeSourceKey": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "browserId": "chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a",
        "runtimePrincipalEmail": "veoanti82444495@anna57.sbs"
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This is recorded as an account/provider permission failure, not a confirmed payload-shape failure.
- The provider rejected the live request before returning an operation id.
- Unit tests lock the local payload shape against the user-captured Labs request.

## VID-T2V-LANDSCAPE-FAST-RETEST-001 - LOCKED_SUCCESS

- Verified at: 2026-05-12 22:45 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: restarted from built `dist/main` on port `4010`
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime capacity before test: `freshRuntimeCount = 1`, `availableCapacity = 4`
- Runtime capacity after completion: `freshRuntimeCount = 2`, `availableCapacity = 8`
- Runtime principal used by job: `veoanti82444495@anna57.sbs`
- Runtime source key used by job: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoText`
- Operation: `VIDEO_TEXT_TO_VIDEO`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `video`
- Video mode: `text-to-video`
- Aspect ratio request: `16:9`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_LANDSCAPE`
- Model request: `Veo 3.1 - Fast`
- Server mapping: `Veo 3.1 - Fast` + text-to-video landscape -> `veo_3_1_t2v_fast_ultra`
- Provider output model: `veo_3_1_t2v_fast_ultra`
- Seed: `120512`
- Output provider operation/media id: `23ca44e3-36b1-44e4-9939-8606efc1924b`
- Output video URL: `https://flow-content.google/video/23ca44e3-36b1-44e4-9939-8606efc1924b?Expires=1778622312&KeyName=labs-flow-prod-cdn-key&Signature=f8wAkYpHKTLVYVAXXLPgPKZPHZM`
- Remaining credits reported by provider: `20095`
- Retry attempts: `0`

Prompt:

```text
A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat walks through a cozy Christmas living room beside a glowing decorated tree, warm soft cinematic lighting, gentle camera movement, charming digital illustration style.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "text-to-video",
  "prompt": "A fluffy chocolate point ragdoll cat wearing a cute red Christmas hat walks through a cozy Christmas living room beside a glowing decorated tree, warm soft cinematic lighting, gentle camera movement, charming digital illustration style.",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "16:9",
  "seed": 120512,
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This locks the local API contract for plain text-to-video through `video:batchAsyncGenerateVideoText`.
- The provider completed in about 64 seconds and returned `MEDIA_GENERATION_STATUS_SUCCESSFUL`.
- No `PUBLIC_ERROR_UNUSUAL_ACTIVITY`, quota, or permission failure occurred in this slot.

## VID-I2V-START-IMAGE-PORTRAIT-FAST-RETEST-002 - LOCKED_MODEL_ACCESS_DENIED

- Verified at: 2026-05-12 22:49 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: restarted from built `dist/main` on port `4010`
- Owner user id: `codex-live-test`
- Runtime principal forced by request: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Runtime capacity before and after failure: `freshRuntimeCount = 2`, `availableCapacity = 8`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoStartImage`
- Operation: `VIDEO_IMAGE_TO_VIDEO`
- Job code: `LFVJOB2`
- Status: `FAILED`
- Input mode: `video`
- Video mode: `image-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio intended: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Fast`
- Server mapping: `Veo 3.1 - Fast` + portrait image-to-video -> `veo_3_1_i2v_s_fast_portrait`
- Uploaded start image media id: `0dd3cc82-f8d4-4281-ae8c-efc4995985e2`
- Start image source: fresh `servingBaseUri` thumbnail from text-to-video success `23ca44e3-36b1-44e4-9939-8606efc1924b`
- Start image crop coordinates: `top=0`, `left=0.3465909090909091`, `bottom=1`, `right=0.6534090909090909`
- Seed: `3432`
- Provider HTTP status: `403 PERMISSION_DENIED`
- Provider reason from server log: `PUBLIC_ERROR_MODEL_ACCESS_DENIED`
- Last error code: `PROVIDER_FATAL_ERROR`
- Last error message: `The caller does not have permission`
- Retry attempts: `0`
- Retryable: `false`

Prompt:

```text
Make the Christmas cat gently walk forward, the camera slowly pushing in, tree lights twinkling softly, cozy cinematic holiday motion.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "Make the Christmas cat gently walk forward, the camera slowly pushing in, tree lights twinkling softly, cozy cinematic holiday motion.",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "9:16",
  "seed": 3432,
  "runtimePrincipalEmail": "s4524h24h1948@emikoktognogxas8.com",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/23ca44e3-36b1-44e4-9939-8606efc1924b?Expires=1778622312&KeyName=labs-flow-prod-cdn-key&Signature=3NVqt_qWyahpaUYsQSXvobvnze4",
      "cropCoordinates": {
        "top": 0,
        "left": 0.3465909090909091,
        "bottom": 1,
        "right": 0.6534090909090909
      }
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This retest used the second newly paired runtime account, not the older `veoanti82444495@anna57.sbs` account.
- The server uploaded the start image and emitted the correct provider payload shape before the provider rejected the model.
- This is classified as upstream model/tier access denial, not `PUBLIC_ERROR_UNUSUAL_ACTIVITY` and not a local payload-shape failure.

## VID-R2V-COMPONENTS-PORTRAIT-FAST-RETEST-002 - LOCKED_MODEL_ACCESS_DENIED

- Verified at: 2026-05-12 22:50 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: restarted from built `dist/main` on port `4010`
- Owner user id: `codex-live-test`
- Runtime principal forced by request: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Runtime capacity before and after failure: `freshRuntimeCount = 2`, `availableCapacity = 8`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoReferenceImages`
- Operation: `VIDEO_REFERENCE_TO_VIDEO`
- Job code: `LFVJOB3`
- Status: `FAILED`
- Input mode: `video`
- Video mode: `reference-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio intended: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Fast`
- Server mapping: `Veo 3.1 - Fast` + portrait component video -> `veo_3_1_r2v_fast_portrait`
- Uploaded component asset media ids:
  - `5d6db850-c699-414b-8c41-43d888010fa3`
  - `901edefb-c2ec-4aab-aa67-73e4c3b7402c`
  - `504a24ec-0e7b-475f-8b54-0d031c7d3991`
- Component source: same fresh `servingBaseUri` thumbnail from text-to-video success repeated three times to exercise the three-asset payload path
- Seed: `9465`
- Provider HTTP status: `403 PERMISSION_DENIED`
- Provider reason from server log: `PUBLIC_ERROR_MODEL_ACCESS_DENIED`
- Last error code: `PROVIDER_FATAL_ERROR`
- Last error message: `The caller does not have permission`
- Retry attempts: `0`
- Retryable: `false`

Prompt:

```text
Make the Christmas cat and holiday scene come alive with gentle motion, soft camera movement, warm lights, and a cozy cinematic feel.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "reference-to-video",
  "prompt": "Make the Christmas cat and holiday scene come alive with gentle motion, soft camera movement, warm lights, and a cozy cinematic feel.",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "9:16",
  "seed": 9465,
  "runtimePrincipalEmail": "s4524h24h1948@emikoktognogxas8.com",
  "referenceImages": [
    {
      "mediaUrl": "https://flow-content.google/image/23ca44e3-36b1-44e4-9939-8606efc1924b?Expires=1778622312&KeyName=labs-flow-prod-cdn-key&Signature=3NVqt_qWyahpaUYsQSXvobvnze4"
    },
    {
      "mediaUrl": "https://flow-content.google/image/23ca44e3-36b1-44e4-9939-8606efc1924b?Expires=1778622312&KeyName=labs-flow-prod-cdn-key&Signature=3NVqt_qWyahpaUYsQSXvobvnze4"
    },
    {
      "mediaUrl": "https://flow-content.google/image/23ca44e3-36b1-44e4-9939-8606efc1924b?Expires=1778622312&KeyName=labs-flow-prod-cdn-key&Signature=3NVqt_qWyahpaUYsQSXvobvnze4"
    }
  ],
  "wait": true,
  "timeoutMs": 900000
}
```

Notes:

- This retest used the second newly paired runtime account and a fresh uploaded asset path.
- The server uploaded all three asset inputs and emitted the correct provider payload shape before the provider rejected the model.
- This is classified as upstream model/tier access denial, not `PUBLIC_ERROR_UNUSUAL_ACTIVITY` and not a local payload-shape failure.

## VID-T2V-PORTRAIT-FAST-FLOWUI-20260514-001 - LOCKED_SUCCESS

- Verified at: 2026-05-14 16:17 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: rebuilt and restarted after aligning text-to-video payload with the Labs/Flow web request captured on 2026-05-14.
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime capacity before test: `freshRuntimeCount = 2`, `availableCapacity = 8`
- Runtime principal used by job: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoText`
- Operation: `VIDEO_TEXT_TO_VIDEO`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `video`
- Video mode: `text-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Fast`
- Server mapping after fix: `Veo 3.1 - Fast` + text-to-video portrait -> `veo_3_1_t2v_fast_portrait_ultra`
- Provider output model: `veo_3_1_t2v_fast_portrait_ultra`
- Provider project id: `08bb0516-6a9b-439d-a4d9-0a3111adcc77`
- Seed: `15297`
- Output provider operation/media id: `1abe5ea3-a50a-4ef2-b6b7-860c6c5cddbb`
- Output video URL: `https://flow-content.google/video/1abe5ea3-a50a-4ef2-b6b7-860c6c5cddbb?Expires=1778771817&KeyName=labs-flow-prod-cdn-key&Signature=OiPRpuVHnULqf2UiDR4ZQkCukpE`
- Remaining credits reported by provider: `41210`
- Retry attempts: `0`
- Completion time: about `66` seconds from job creation to terminal status.

Prompt:

```text
tạo video con chó nhảy
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "text-to-video",
  "prompt": "tạo video con chó nhảy",
  "model": "Veo 3.1 - Fast",
  "aspectRatio": "9:16",
  "seed": 15297,
  "wait": false
}
```

Provider payload facts locked by this case:

- The server sends `mediaGenerationContext.batchId` and `audioFailurePreference: "BLOCK_SILENCED_VIDEOS"` for T2V.
- The server sends captcha under `clientContext.recaptchaContext`, not legacy `clientContext.recaptchaToken`.
- The server sends prompt as `textInput.structuredPrompt.parts[0].text`, not legacy `textInput.prompt`.
- The server sends `metadata: {}` and `useV2ModelConfig: true`.
- Media-only submit responses are monitored through `video:batchCheckAsyncVideoGenerationStatus` with an `operations` payload.

Notes:

- This live case was produced after the user-captured Flow UI request showed `videoModelKey: "veo_3_1_t2v_fast_portrait_ultra"` and provider project id `08bb0516-6a9b-439d-a4d9-0a3111adcc77`.
- The prior local default `veo_3_1_t2v_fast_portrait_ultra_relaxed` returned provider `500 INTERNAL` for this account/tier and is no longer used as the portrait T2V Fast default.

## IMG-DOG-PORTRAIT-001 - LOCKED_SUCCESS

- Verified at: 2026-05-14 16:23 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal used by job: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Endpoint: `POST /v1/veo3/generate`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB3`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `text-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Nano Banana Pro`
- Provider model: `GEM_PIX_2`
- Seed: `5142030`
- Output provider media id: `ead0d276-f634-491b-8c58-9512869861c4`
- Output dimensions: `768x1376`
- Output image URL: `https://flow-content.google/image/ead0d276-f634-491b-8c58-9512869861c4?Expires=1778772192&KeyName=labs-flow-prod-cdn-key&Signature=Vy_aTceOrOjBggIEJyZKUaDO1Mw`
- Retry attempts: `0`

Prompt:

```text
A joyful golden retriever puppy sitting in a sunlit green park, soft fluffy fur, bright friendly eyes, wearing a simple blue collar, warm natural light, shallow depth of field, charming digital illustration style, high detail, clean portrait composition, no text, no watermark.
```

Notes:

- A first attempt with `imageModel: "Imagen 4"` / provider key `R2I` returned provider `500 Internal error` twice on this runtime.
- Retrying the same dog prompt with `Nano Banana Pro` / `GEM_PIX_2` completed successfully.

## VID-DOG-I2V-START-END-LITE-001 - LOCKED_SUCCESS

- Verified at: 2026-05-14 16:28 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal used by job: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoStartAndEndImage`
- Operation: `VIDEO_IMAGE_TO_VIDEO`
- Job code: `LFVJOB6`
- Status: `COMPLETED`
- Input mode: `video`
- Video mode: `image-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Lite`
- Provider model: `veo_3_1_interpolation_lite`
- Start image provider media id: `ead0d276-f634-491b-8c58-9512869861c4`
- End image provider media id: `ead0d276-f634-491b-8c58-9512869861c4`
- Seed: `5142033`
- Output provider operation/media id: `8d968fce-7e1d-43aa-9767-5bdeb46ff2ba`
- Output video URL: `https://flow-content.google/video/8d968fce-7e1d-43aa-9767-5bdeb46ff2ba?Expires=1778772520&KeyName=labs-flow-prod-cdn-key&Signature=dxROSFa3oyFTIFN2wnIGJPsx9AU`
- Remaining credits reported by provider: `41205`
- Retry attempts: `0`

Prompt:

```text
Create a gentle animated portrait from this image: the golden retriever puppy wags its tail, blinks, breathes softly, and turns its head slightly while the park sunlight shimmers subtly. Preserve the same dog, blue collar, composition, and illustration style.
```

Notes:

- Start-only `Veo 3.1 - Lite` returned provider `500 Internal error` twice on this runtime.
- Start-only `Veo 3.1 - Fast` returned `The caller does not have permission`.
- Using the same generated dog image as both `startImage` and `endImage` with `Veo 3.1 - Lite` routed through `veo_3_1_interpolation_lite` and completed successfully.

## IMG-DOG-NARWHAL-PORTRAIT-20260514-001 - LOCKED_SUCCESS

- Verified at: 2026-05-14 16:37 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Server state: restarted after setting the current Flow image project id from the user-captured Labs request.
- Storage note: in-memory job code counter reset after restart, so this job code may duplicate older pre-restart cases.
- Owner user id: `codex-live-test`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/projects/8760cafc-8b8e-4df6-895e-57e105c4affe/flowMedia:batchGenerateImages`
- Operation: `IMAGE_TEXT_TO_IMAGE`
- Job code: `LFVJOB1`
- Status: `COMPLETED`
- Input mode: `image`
- Image mode: `text-to-image`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Image model request: `Nano Banana 2`
- Server mapping after fix: `Nano Banana 2` -> `NARWHAL`
- Provider output model: `NARWHAL`
- Provider project id: `8760cafc-8b8e-4df6-895e-57e105c4affe`
- Seed: `475258`
- Output provider media id: `609f3424-ed04-4136-8c99-89047408734e`
- Output dimensions: `768x1376`
- Output image URL: `https://flow-content.google/image/609f3424-ed04-4136-8c99-89047408734e?Expires=1778773013&KeyName=labs-flow-prod-cdn-key&Signature=mlv_qQ8i9Fx2QTAx35Vwxzs3mCA`
- Retry attempts: `0`

Prompt:

```text
A joyful golden retriever puppy sitting in a sunlit green park, soft fluffy fur, bright friendly eyes, wearing a simple blue collar, warm natural light, shallow depth of field, charming digital illustration style, high detail, clean portrait composition, no text, no watermark.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "image",
  "imageMode": "text-to-image",
  "prompt": "A joyful golden retriever puppy sitting in a sunlit green park, soft fluffy fur, bright friendly eyes, wearing a simple blue collar, warm natural light, shallow depth of field, charming digital illustration style, high detail, clean portrait composition, no text, no watermark.",
  "aspectRatio": "9:16",
  "imageModel": "Nano Banana 2",
  "seed": 475258,
  "wait": false
}
```

Provider payload facts locked by this case:

- Image generation uses `clientContext.recaptchaContext.token` with `applicationType: "RECAPTCHA_APPLICATION_TYPE_WEB"`.
- Image generation uses `mediaGenerationContext.batchId`, `useNewMedia: true`, and repeats `clientContext` inside each item in `requests`.
- The prompt is sent as `structuredPrompt.parts[0].text`.
- Text-to-image sends `imageInputs: []`.
- Current Flow UI image project id for this account/test path is `8760cafc-8b8e-4df6-895e-57e105c4affe`.

Notes:

- This case supersedes the earlier dog image fallback case when the intended UI model is `Nano Banana 2`.
- The older `Imagen 4` / `R2I` dog prompt returned provider `500 Internal error` on the previous image project path; this current Flow UI shape succeeded.

## VID-DOG-NARWHAL-I2V-START-END-LITE-20260514-001 - LOCKED_SUCCESS

- Verified at: 2026-05-14 16:41 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal used by successful provider output: `s4524h24h1948@emikoktognogxas8.com`
- Runtime source key used by job: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`
- Endpoint: `POST /v1/veo3/generate`
- Provider endpoint shape used by server: `POST /v1/video:batchAsyncGenerateVideoStartAndEndImage`
- Operation: `VIDEO_IMAGE_TO_VIDEO`
- Job code: `LFVJOB2`
- Status: `COMPLETED`
- Input mode: `video`
- Video mode: `image-to-video`
- Aspect ratio request: `9:16`
- Provider aspect ratio: `VIDEO_ASPECT_RATIO_PORTRAIT`
- Model request: `Veo 3.1 - Lite`
- Provider model: `veo_3_1_interpolation_lite`
- Start image provider media id: `609f3424-ed04-4136-8c99-89047408734e`
- End image provider media id: `609f3424-ed04-4136-8c99-89047408734e`
- Seed: `5142034`
- Output provider operation/media id: `b67dd1e3-70ef-4bdd-afd5-333bff233a63`
- Output video URL: `https://flow-content.google/video/b67dd1e3-70ef-4bdd-afd5-333bff233a63?Expires=1778773266&KeyName=labs-flow-prod-cdn-key&Signature=Cqve8cz0pC9ojE1mH1UyZyGS-lU`
- Local video artifact saved during verification: `D:\Minh\langnodeserver\artifacts\dog-video-b67dd1e3.mp4`
- Remaining credits reported by provider: `41200`
- Retry attempts before success: `2`
- Last retryable error before success: `TOKEN_ACQUISITION_FAILED` / `Captcha token was not returned`

Prompt:

```text
Create a gentle animated portrait from this image: the golden retriever puppy wags its tail, blinks, breathes softly, and turns its head slightly while the park sunlight shimmers subtly. Preserve the same dog, blue collar, composition, and illustration style.
```

Request:

```json
{
  "ownerUserId": "codex-live-test",
  "mode": "video",
  "videoMode": "image-to-video",
  "prompt": "Create a gentle animated portrait from this image: the golden retriever puppy wags its tail, blinks, breathes softly, and turns its head slightly while the park sunlight shimmers subtly. Preserve the same dog, blue collar, composition, and illustration style.",
  "model": "Veo 3.1 - Lite",
  "aspectRatio": "9:16",
  "seed": 5142034,
  "referenceImages": [
    {
      "providerMediaId": "609f3424-ed04-4136-8c99-89047408734e",
      "mediaUrl": "https://flow-content.google/image/609f3424-ed04-4136-8c99-89047408734e?Expires=1778773013&KeyName=labs-flow-prod-cdn-key&Signature=mlv_qQ8i9Fx2QTAx35Vwxzs3mCA"
    },
    {
      "providerMediaId": "609f3424-ed04-4136-8c99-89047408734e",
      "mediaUrl": "https://flow-content.google/image/609f3424-ed04-4136-8c99-89047408734e?Expires=1778773013&KeyName=labs-flow-prod-cdn-key&Signature=mlv_qQ8i9Fx2QTAx35Vwxzs3mCA"
    }
  ],
  "wait": false
}
```

Provider payload facts locked by this case:

- Using two image inputs for API-facing image-to-video routes through the start+end provider endpoint.
- `Veo 3.1 - Lite` with start+end image input maps to `videoModelKey: "veo_3_1_interpolation_lite"`.
- The same provider media id can be reused for both `startImage.mediaId` and `endImage.mediaId` to animate a single generated still image.
- The provider returned a successful operation with `MEDIA_GENERATION_STATUS_SUCCESSFUL` and an MP4 `fifeUrl`.

Notes:

- Captcha acquisition can fail transiently even with two fresh connected runtimes. This case confirms the retry path can recover and complete on a later attempt.
- The video URL was checked with an HTTP `HEAD` request and returned `200` with `Content-Type: video/mp4` and `Content-Length: 2225485`.

## EXTENSION-AUTO-RECONNECT-20260514-001 - LOCKED_CONTRACT

- Recorded at: 2026-05-14 Asia/Bangkok
- File: `extension/background.js`
- Contract test: `src/extension-runtime-contract.spec.ts`
- Test command: `npm.cmd test -- src/extension-runtime-contract.spec.ts`
- Result: `8` tests passed

Behavior locked by this case:

- If the extension service worker starts and a saved `deviceToken` exists, it calls `ensureRuntimeConnection()` and reconnects to the configured server without requiring the popup Connect button.
- `chrome.runtime.onStartup` also calls `ensureRuntimeConnection()`.
- `connectRuntime()` is idempotent for the same saved `serverUrl` and `deviceToken`; if a Socket.IO client already exists but is not yet connected/reconnecting, the extension reuses it instead of creating duplicate socket clients.
- `CLEAR_RUNTIME_DEVICE` remains the explicit disconnect path and clears the socket plus connection identity.

Notes:

- Socket.IO still owns low-level transport retry. The added behavior covers MV3 service worker restart/load where saved pairing material exists but no socket object has been recreated yet.

## CROSS-ACCOUNT-IMAGE-REFERENCE-AND-I2V-20260514-001 - LOCKED_SUCCESS_WITH_START_ONLY_ACCESS_DENIED

- Verified at: 2026-05-14 17:05-17:11 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Cat runtime principal: `veoanti82444495@anna57.sbs`
- Cat runtime source key: `chrome-22bbbcbf-4380-46bd-9fb5-1a2484fea52a`
- Dog runtime principal: `s4524h24h1948@emikoktognogxas8.com`
- Dog runtime source key: `chrome-216510ca-a472-4c7b-9860-f38df33c9542`

Source images:

- Cat image job: `LFVJOB3`
- Cat image provider media id: `9d93a019-17e2-4cf4-bc4d-44abb42ebfec`
- Cat image URL: `https://flow-content.google/image/9d93a019-17e2-4cf4-bc4d-44abb42ebfec?Expires=1778774723&KeyName=labs-flow-prod-cdn-key&Signature=rrL1SerHdN1sJ6T_S7pmiBs7WE0`
- Dog image job: `LFVJOB4`
- Dog image provider media id: `788eb72d-3393-40d4-a030-33d66e31e861`
- Dog image URL: `https://flow-content.google/image/788eb72d-3393-40d4-a030-33d66e31e861?Expires=1778774723&KeyName=labs-flow-prod-cdn-key&Signature=FAbnP0-w5vHIMKz4JC2kY7znScc`
- Image model request for both source images: `Nano Banana 2`
- Provider model for both source images: `NARWHAL`
- Aspect ratio for both source images: `IMAGE_ASPECT_RATIO_PORTRAIT`
- Dimensions for both source images: `768x1376`

Cross-account reference image results:

- Cat account combined image job: `LFVJOB5`
- Cat account used references: cat media id `9d93a019-17e2-4cf4-bc4d-44abb42ebfec` plus dog media id `788eb72d-3393-40d4-a030-33d66e31e861`
- Cat account combined output media id: `85aeba19-1a9e-451d-b6e4-bf3a4ac33352`
- Cat account combined image URL: `https://flow-content.google/image/85aeba19-1a9e-451d-b6e4-bf3a4ac33352?Expires=1778774820&KeyName=labs-flow-prod-cdn-key&Signature=Q9gGO_S_vwN3UlAFxjgV_sVI2Lo`
- Dog account combined image job: `LFVJOB6`
- Dog account used references: dog media id `788eb72d-3393-40d4-a030-33d66e31e861` plus cat media id `9d93a019-17e2-4cf4-bc4d-44abb42ebfec`
- Dog account combined output media id: `64d514bf-0754-4fbd-b9e5-0d350b483a8c`
- Dog account combined image URL: `https://flow-content.google/image/64d514bf-0754-4fbd-b9e5-0d350b483a8c?Expires=1778774821&KeyName=labs-flow-prod-cdn-key&Signature=OjYtU6Xfa1Dgg56lYj3Wu83V2d8`
- Provider model for both combined images: `NARWHAL`
- Result: both accounts successfully accepted a reference image created by the other account.

Video results:

- Start-only first-frame cat video job: `LFVJOB7`
- Start-only first-frame dog video job: `LFVJOB8`
- Model request for start-only jobs: `Veo 3.1 - Fast`
- Provider model intended for start-only jobs: `veo_3_1_i2v_s_fast_portrait`
- Start-only result for both accounts: `FAILED`
- Start-only error for both accounts: `PROVIDER_FATAL_ERROR` / `The caller does not have permission`
- Cat fallback video job: `LFVJOB10`
- Cat fallback model request: `Veo 3.1 - Lite`
- Cat fallback provider model: `veo_3_1_interpolation_lite`
- Cat fallback used the same cat media id as both start and end image: `9d93a019-17e2-4cf4-bc4d-44abb42ebfec`
- Cat fallback video media id: `79c76ea5-a780-428d-a6fc-08e2af424bdd`
- Cat fallback video URL: `https://flow-content.google/video/79c76ea5-a780-428d-a6fc-08e2af424bdd?Expires=1778775057&KeyName=labs-flow-prod-cdn-key&Signature=_z5iBtq8s60xi-MKVqkKzUAcCT4`
- Dog fallback video job: `LFVJOB9`
- Dog fallback model request: `Veo 3.1 - Lite`
- Dog fallback provider model: `veo_3_1_interpolation_lite`
- Dog fallback used the same dog media id as both start and end image: `788eb72d-3393-40d4-a030-33d66e31e861`
- Dog fallback video media id: `0f754285-08a9-43a5-8886-826af7633638`
- Dog fallback video URL: `https://flow-content.google/video/0f754285-08a9-43a5-8886-826af7633638?Expires=1778775057&KeyName=labs-flow-prod-cdn-key&Signature=9NkdoJ_xiYCFY_-o8Ui9bySxB_w`
- Result: account-local start+end Lite videos succeeded for both source images.

Local artifacts saved for review:

- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\cat-source-9d93.jpg`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\dog-source-788e.jpg`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\cat-account-combined-85ae.jpg`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\dog-account-combined-64d5.jpg`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\cat-video-79c7.mp4`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\dog-video-0f75.mp4`

## CROSS-ACCOUNT-I2V-REFERENCE-COPY-20260514-001 - LOCKED_SUCCESS_WITH_COPY_UPLOAD

- Verified at: 2026-05-14 17:23-17:26 Asia/Bangkok
- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Cat source runtime principal: `veoanti82444495@anna57.sbs`
- Cat source media id: `9d93a019-17e2-4cf4-bc4d-44abb42ebfec`
- Cat source image URL: `https://flow-content.google/image/9d93a019-17e2-4cf4-bc4d-44abb42ebfec?Expires=1778774723&KeyName=labs-flow-prod-cdn-key&Signature=rrL1SerHdN1sJ6T_S7pmiBs7WE0`
- Dog source runtime principal: `s4524h24h1948@emikoktognogxas8.com`
- Dog source media id: `788eb72d-3393-40d4-a030-33d66e31e861`
- Dog source image URL: `https://flow-content.google/image/788eb72d-3393-40d4-a030-33d66e31e861?Expires=1778774723&KeyName=labs-flow-prod-cdn-key&Signature=FAbnP0-w5vHIMKz4JC2kY7znScc`

Direct cross-account media id attempts:

- Cat image from cat account used directly as start+end image in dog account: job `LFVJOB11`
- Dog image from dog account used directly as start+end image in cat account: job `LFVJOB12`
- Model request for both: `Veo 3.1 - Lite`
- Provider model intended for both: `veo_3_1_interpolation_lite`
- Result for both direct media id attempts: `FAILED`
- Error for both direct media id attempts: `PROVIDER_FATAL_ERROR` / `Requested entity was not found.`

Copy/upload cross-account attempts:

- Cat image copied into dog account by passing only `mediaUrl` as both start and end image: job `LFVJOB14`
- Cat-on-dog-account video media id: `d595167b-78ff-4348-b6ea-49d79584a38e`
- Cat-on-dog-account video URL: `https://flow-content.google/video/d595167b-78ff-4348-b6ea-49d79584a38e?Expires=1778775967&KeyName=labs-flow-prod-cdn-key&Signature=B_duou6XAFdHDbp09qUfgx2rzms`
- Provider base image media id after copy/upload: `673bc26f-5fd5-456a-9ff5-b63be942ae85`
- Dog image copied into cat account by passing only `mediaUrl` as both start and end image: job `LFVJOB13`
- Dog-on-cat-account video media id: `2684dcb6-e50e-4e0a-a1da-c7d22beeb289`
- Dog-on-cat-account video URL: `https://flow-content.google/video/2684dcb6-e50e-4e0a-a1da-c7d22beeb289?Expires=1778775966&KeyName=labs-flow-prod-cdn-key&Signature=DJbBEpQk-ZO15DPlA63BDt7j2FM`
- Provider base image media id after copy/upload: `cec378b0-359c-4065-8ea5-23a8a53508af`
- Result for both copy/upload attempts: `COMPLETED`

Locked behavior:

- Video image-to-video provider endpoints cannot necessarily see another account's private media id directly.
- For cross-account video I2V, the safe path is to copy the source image into the selected target runtime/account first by using `mediaUrl` upload, then submit the target-account media id.
- Server code was updated after this live finding so image-to-video now falls back to uploading `mediaUrl` when a direct provider media id returns `Requested entity was not found.`
- The fallback is covered by `GoogleFlowProviderService` unit tests and requires a server restart to affect the running process.

Verification:

- Video URL HEAD checks returned `200` with `Content-Type: video/mp4`.
- `npm.cmd test -- src/modules/jobs/providers/google-flow-provider.service.spec.ts src/extension-runtime-contract.spec.ts` passed `37/37`.
- `npm.cmd run build` completed successfully.

Local artifacts saved for review:

- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\cross-cat-on-dog-account-d595.mp4`
- `D:\Minh\langnodeserver\artifacts\cross-account-20260514\cross-dog-on-cat-account-2684.mp4`
