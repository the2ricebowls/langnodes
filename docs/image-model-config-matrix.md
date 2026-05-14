# Image Model Config Matrix

This file summarizes live-tested image model and configuration behavior through the local API server and paired browser runtime.

Runtime:

- Server URL: `http://localhost:4010`
- Owner user id: `codex-live-test`
- Runtime principal: `minhdn.on.company@gmail.com`
- Runtime source key: `chrome-e1e824ba-91a2-4797-a225-34e4512f2e3f`

## Locked Results

| Case | Job | Image mode | API model request | UI model label | Provider model | Aspect request | Provider aspect | References | Result | Output |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `IMG-PORTRAIT-001` | `LFVJOB1` | `text-to-image` | `Nano Banana 2` | unknown | `IMAGEN_3_5` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 0 | `COMPLETED` | `768x1408`, media `d933de92-509e-4826-b582-205aebe3a8c1` |
| `IMG-REFERENCE-ADD-DOG-001` | `LFVJOB3` | `reference-to-image` | omitted | unknown | `GEM_PIX_2` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 1 | `COMPLETED` | `768x1376`, media `8d988c93-af35-4e33-9edb-d97ccab2f9ee` |
| `IMG-TWO-REFERENCES-BEACH-WALK-001` | `LFVJOB4` | `reference-to-image` | omitted | unknown | `GEM_PIX_2` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | `COMPLETED` | `768x1376`, media `30c078fa-cc47-415a-a135-d71935e96024` |
| `IMG-R2I-TWO-REFERENCES-LANDSCAPE-001` | `LFVJOB5` | `reference-to-image` | `R2I` | `Imagen 4` | `R2I` | `16:9` | `IMAGE_ASPECT_RATIO_LANDSCAPE` | 2 | `COMPLETED` | `1408x768`, media `ff7ffe13-2fca-4812-82fe-4463bb3de495` |
| `IMG-R2I-TEXT-LANDSCAPE-001` | `LFVJOB6` | `text-to-image` | `R2I` | `Imagen 4` | unknown | `16:9` | unknown | 0 | `FAILED` | `PROVIDER_TEMPORARY_ERROR`: `Internal error encountered.` |
| `IMG-R2I-ONE-REFERENCE-LANDSCAPE-001` | `LFVJOB7` | `reference-to-image` | `R2I` | `Imagen 4` | `R2I` | `16:9` | `IMAGE_ASPECT_RATIO_LANDSCAPE` | 1 | `COMPLETED` | `1408x768`, media `15a60a49-2453-40cd-9f4e-e5c51d667332` |
| `IMG-IMAGEN4-LABEL-ONE-REFERENCE-LANDSCAPE-001` | `LFVJOB8` | `reference-to-image` | `Imagen 4` | `Imagen 4` | mapped as `IMAGEN_4` | `16:9` | unknown | 1 | `FAILED` | `PROVIDER_FATAL_ERROR`: `Request contains an invalid argument.` |
| `IMG-R2I-TWO-REFERENCES-PORTRAIT-001` | `LFVJOB9` | `reference-to-image` | `R2I` | `Imagen 4` | `R2I` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | `COMPLETED` | `768x1408`, media `fd9fd523-3dc2-4c0d-920f-652008c22ef6` |
| `IMG-DEFAULT-TWO-REFERENCES-LANDSCAPE-001` | `LFVJOB10` | `reference-to-image` | omitted | unknown | expected `GEM_PIX_2` | `16:9` | unknown | 2 | `FAILED` | runtime/captcha failure: `FLOW_VEO_CAPTCHA_REJECTED` |
| `IMG-IMAGEN4-LABEL-ONE-REFERENCE-LANDSCAPE-RETEST-001` | `LFVJOB1` after restart | `reference-to-image` | `Imagen 4` | `Imagen 4` | `R2I` | `16:9` | `IMAGE_ASPECT_RATIO_LANDSCAPE` | 1 | `COMPLETED` | `1408x768`, media `9dceb024-1983-4f21-b11e-85be8aa4f58f` |
| `IMG-NANO-BANANA-2-TWO-REFERENCES-PORTRAIT-RETEST-001` | `LFVJOB2` after restart | `reference-to-image` | `Nano Banana 2` | `Nano Banana 2` | `NARWHAL` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | `COMPLETED` | `768x1376`, media `abb58a6d-455d-4a50-825e-59018fa281c2` |
| `IMG-NANO-BANANA-PRO-TWO-REFERENCES-PORTRAIT-RETEST-001` | `LFVJOB3` after restart | `reference-to-image` | `Nano Banana Pro` | `Nano Banana Pro` | `GEM_PIX_2` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | `COMPLETED` | `768x1376`, media `6bdb07a6-7fa1-4031-a22e-df1805117bda` |
| `IMG-IMAGEN4-THREE-REFERENCES-PORTRAIT-RETEST-001` | `LFVJOB4` after restart | `reference-to-image` | `Imagen 4` | `Imagen 4` | `R2I` | `9:16` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 3 | `COMPLETED` | `768x1408`, media `6a116dad-8803-4f79-9163-ad8bc882b10a` |

## Web Payload Observations

| UI model label | Provider `imageModelName` | Aspect | References | Result observed from web capture | Notes |
| --- | --- | --- | --- | --- | --- |
| `Imagen 4` | `R2I` | `IMAGE_ASPECT_RATIO_LANDSCAPE` | 2 | success, `1408x768` | Server alias updated to map `Imagen 4` -> `R2I`. |
| `Imagen 4` | `R2I` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 3 | success, `768x1408`, media `63523e89-f6b1-47eb-930b-29468c502c1f` | Captured request/response shows one `requests` entry and one returned media item. |
| `Nano Banana 2` | `NARWHAL` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | success, `768x1376`, media `b32b931c-7d62-4111-8b83-3e68c5aa7ace` | Server alias updated to map `Nano Banana 2` -> `NARWHAL`. |
| `Nano Banana Pro` | `GEM_PIX_2` | `IMAGE_ASPECT_RATIO_PORTRAIT` | 2 | request mapping only | Server alias updated to map `Nano Banana Pro` -> `GEM_PIX_2`; no response payload was provided in the thread. |

## Observations

- `PUBLIC_ERROR_UNUSUAL_ACTIVITY` means Google/Flow is throttling unusual or too-frequent activity. The server now classifies it as `RATE_LIMITED`, not a payload-shape failure.
- `IMG-PORTRAIT-001` used the older server alias `Nano Banana 2` -> `IMAGEN_3_5` and worked for portrait text-to-image at that time.
- A later web capture shows the current Flow UI sends `Nano Banana 2` as provider key `NARWHAL`; the server alias has been updated to match the web payload.
- A later web capture shows the current Flow UI sends `Nano Banana Pro` as provider key `GEM_PIX_2`; the server alias has been updated to match the web payload.
- Forcing `Nano Banana 2` on a reference-to-image request failed earlier only because the old alias mapped it to `IMAGEN_3_5`; retest this path after server restart because the alias now maps to `NARWHAL`.
- The user-observed Labs UI label `Imagen 4` corresponds to `imageModelName: "R2I"` in the captured provider payload.
- `R2I` accepts two `IMAGE_INPUT_TYPE_REFERENCE` inputs with `IMAGE_ASPECT_RATIO_LANDSCAPE`.
- `R2I` also accepts one `IMAGE_INPUT_TYPE_REFERENCE` input with `IMAGE_ASPECT_RATIO_LANDSCAPE`.
- `R2I` accepts two reference inputs with portrait `9:16` and returns `768x1408`.
- `R2I` accepts three reference inputs with portrait `9:16` and returns `768x1408`.
- The user-described 4-image-at-once web capture only showed one request entry and one returned media item in the pasted body, so true multi-output batching still needs a fuller capture or a dedicated implementation/test.
- Explicit `R2I` without reference images failed once with a provider internal error after retries; treat this slot as unverified for production until retested or compared with the Labs UI.
- The API-facing label `Imagen 4` previously mapped to `IMAGEN_4` in server code. The live alias test failed with `INVALID_ARGUMENT`, and the alias has now been corrected to `R2I`.
- The default-model `16:9` two-reference slot failed because the runtime/captcha material was rejected, not because the provider confirmed the default model is incompatible.

## Pending Matrix Slots

- `R2I` reference-to-image with square or other supported aspect ratios.
- True 4-output image batch generation shape, if the web sends multiple entries in `requests`.
- Default `GEM_PIX_2` reference-to-image with `16:9` after runtime/captcha refresh.

## Video Observations

| Case | Mode | UI model label | Provider model key | Aspect | Start image | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Web capture I2V start image portrait fast | `image-to-video` | `Veo 3.1 - Fast` | `veo_3_1_i2v_s_fast_portrait` | `VIDEO_ASPECT_RATIO_PORTRAIT` | `startImage.mediaId` plus `cropCoordinates` | initial provider response pending, operation/media `6837ec55-e370-446b-9c9c-45364d4b5df8` |
| Web capture I2V start+end image portrait lite | `image-to-video` | `Veo 3.1 - Lite` | `veo_3_1_interpolation_lite` | `VIDEO_ASPECT_RATIO_PORTRAIT` | `startImage.mediaId` plus `endImage.mediaId`, both with `cropCoordinates` | request mapping only; response payload not provided |
| `VID-I2V-START-IMAGE-PORTRAIT-FAST-001` | `image-to-video` | `Veo 3.1 - Fast` | intended `veo_3_1_i2v_s_fast_portrait` | `9:16` | one start image plus `cropCoordinates` | `FAILED`, account/provider permission: `The caller does not have permission` |
| `VID-I2V-START-END-PORTRAIT-LITE-001` | `image-to-video` | `Veo 3.1 - Lite` | `veo_3_1_interpolation_lite` | `9:16` | start image `6a116dad-8803-4f79-9163-ad8bc882b10a`, end image `6bdb07a6-7fa1-4031-a22e-df1805117bda`, both with `cropCoordinates` | `COMPLETED`, video `0f4d60a2-4bfe-49db-8529-6503cee61b96` |
| Web capture R2V component assets portrait fast | `reference-to-video` | `Veo 3.1 - Fast` | `veo_3_1_r2v_fast_portrait` | `VIDEO_ASPECT_RATIO_PORTRAIT` | up to three `referenceImages`, each `IMAGE_USAGE_TYPE_ASSET` | request mapping only; response payload not provided |
| `VID-R2V-COMPONENTS-PORTRAIT-FAST-001` | `reference-to-video` | `Veo 3.1 - Fast` | intended `veo_3_1_r2v_fast_portrait` | `9:16` | three asset images | `FAILED`, account/provider permission: `The caller does not have permission` |
| `VID-T2V-LANDSCAPE-FAST-RETEST-001` | `text-to-video` | `Veo 3.1 - Fast` | `veo_3_1_t2v_fast_ultra` | `VIDEO_ASPECT_RATIO_LANDSCAPE` | none | `COMPLETED`, video `23ca44e3-36b1-44e4-9939-8606efc1924b` |
| `VID-I2V-START-IMAGE-PORTRAIT-FAST-RETEST-002` | `image-to-video` | `Veo 3.1 - Fast` | `veo_3_1_i2v_s_fast_portrait` | `VIDEO_ASPECT_RATIO_PORTRAIT` | one uploaded start image plus crop | `FAILED`, provider reason `PUBLIC_ERROR_MODEL_ACCESS_DENIED` |
| `VID-R2V-COMPONENTS-PORTRAIT-FAST-RETEST-002` | `reference-to-video` | `Veo 3.1 - Fast` | `veo_3_1_r2v_fast_portrait` | `VIDEO_ASPECT_RATIO_PORTRAIT` | three uploaded asset images | `FAILED`, provider reason `PUBLIC_ERROR_MODEL_ACCESS_DENIED` |

Video notes:

- I2V start-frame requests use endpoint `video:batchAsyncGenerateVideoStartImage`.
- I2V start+end-frame requests use endpoint `video:batchAsyncGenerateVideoStartAndEndImage`.
- The observed web payload uses `mediaGenerationContext.audioFailurePreference: "BLOCK_SILENCED_VIDEOS"` and includes `clientContext.userPaygateTier`. The extension background now reads this tier from the Flow credits endpoint the first time it receives an access token for an account, stores it per account/runtime key, and falls back to `PAYGATE_TIER_TWO` only if credits cannot be read.
- The server mapping has been updated so `model: "Veo 3.1 - Fast"` or `modelTier: "fast"` resolves to `veo_3_1_i2v_s_fast_portrait` for portrait image-to-video.
- The server mapping has been updated so `model: "Veo 3.1 - Lite"` or `modelTier: "lite"` resolves to `veo_3_1_interpolation_lite` when an end image is present.
- For API callers, `referenceImages[0]` is the start image and `referenceImages[1]` is the end image in `image-to-video` jobs.
- R2V component requests use endpoint `video:batchAsyncGenerateVideoReferenceImages`.
- The server exposes component mode as `videoMode: "reference-to-video"` with alias `components-to-video`, validates 1-3 images, and maps `Veo 3.1 - Fast` portrait to `veo_3_1_r2v_fast_portrait`.
- The live API retest reached provider permission failure on runtime `veoanti82444495@anna57.sbs`; retest with a Veo-video-enabled account to lock a success case.
- Text-to-video Fast landscape uses endpoint `video:batchAsyncGenerateVideoText` and maps `Veo 3.1 - Fast` to `veo_3_1_t2v_fast_ultra`; live retest completed successfully on 2026-05-12.
- Retesting I2V Fast portrait and R2V Fast portrait on a second newly paired account still returned provider `403 PERMISSION_DENIED` with reason `PUBLIC_ERROR_MODEL_ACCESS_DENIED`, after upload and correct endpoint dispatch. This points to upstream model access/tier gating for those image-conditioned Fast video modes.
