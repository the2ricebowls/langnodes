import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { RuntimeMaterialService } from '../../runtime/services/runtime-material.service';
import { GoogleFlowProviderService } from './google-flow-provider.service';

describe('GoogleFlowProviderService Google Labs payloads', () => {
  const runtimeMaterialService = {
    getRuntimeMaterial: jest.fn(),
    invalidate: jest.fn(),
    releaseRuntimeMaterial: jest.fn(),
  };
  const configService = {
    get: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    configService.get.mockReturnValue(undefined);
    runtimeMaterialService.getRuntimeMaterial.mockResolvedValue({
      accountCode: 'account-1',
      accessToken: 'access-token',
      browserId: 'browser-1',
      captchaToken: 'captcha-token',
      cookieValue: 'SID=sid',
      headers: {
        'x-client-data': 'client-data',
        'x-browser-validation': 'browser-validation',
      },
      requestedEmail: null,
      resolvedEmail: 'user@example.com',
      runtimeSourceKey: 'runtime-1',
      userAgent: 'Mozilla/5.0 Test Chrome',
      userPaygateTier: 'PAYGATE_TIER_TWO',
    });
    global.fetch = jest.fn();
  });

  it('submits default image generation through batchGenerateImages with Viralway-compatible image schema', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
      media: [
        {
          name: 'image-media-1',
          image: {
            generatedImage: {
              url: 'https://cdn.example/image.png',
            },
          },
        },
      ],
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB1',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
        aspectRatio: '16:9',
        seed: 321,
      },
      metadata: {},
    });

    expect(runtimeMaterialService.getRuntimeMaterial).toHaveBeenCalledWith(expect.objectContaining({
      needsCaptcha: true,
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
    }));
    expect(result.mediaUrl).toBe('https://cdn.example/image.png');
    expect(result.providerMediaId).toBe('image-media-1');
    expect(result.runtime).toEqual({
      runtimeSourceKey: 'runtime-1',
      browserId: 'browser-1',
      runtimePrincipalEmail: 'user@example.com',
    });
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://aisandbox-pa.googleapis.com/v1/projects/41413d8c-dab1-4a1b-b426-61d2a559aae8/flowMedia:batchGenerateImages');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      clientContext: {
        projectId: '41413d8c-dab1-4a1b-b426-61d2a559aae8',
        tool: 'PINHOLE',
        recaptchaContext: {
          token: 'captcha-token',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      mediaGenerationContext: {
        batchId: expect.any(String),
      },
      useNewMedia: true,
      requests: [
        {
          imageModelName: 'GEM_PIX_2',
          imageAspectRatio: 'IMAGE_ASPECT_RATIO_LANDSCAPE',
          structuredPrompt: {
            parts: [{ text: 'Make a product photo' }],
          },
          seed: 321,
          imageInputs: [],
        },
      ],
    });
    expect(body).not.toHaveProperty('prompt');
    expect(body.requests[0]).not.toHaveProperty('textInput');
    expect(body.requests[0]).not.toHaveProperty('aspectRatio');
    expect(body.requests[0]).not.toHaveProperty('recaptchaToken');
  });

  it.each([
    ['Nano Banana 2', 'NARWHAL'],
    ['Nano Banana Pro', 'GEM_PIX_2'],
    ['Imagen 4', 'R2I'],
  ])('maps image display name "%s" to observed Flow image model key "%s"', async (displayName, providerKey) => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
      media: [
        {
          name: 'image-media-display-model',
          image: {
            generatedImage: {
              url: 'https://cdn.example/display-model.png',
            },
          },
        },
      ],
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await service.generate({
      jobCode: 'LFVJOBDISPLAY',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
        imageModel: displayName,
      },
      metadata: {},
    });

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    const body = JSON.parse(init.body);
    expect(body.requests[0].imageModelName).toBe(providerKey);
  });

  it.each([
    [undefined, 'LANGFLOW_VEO_IMAGE_MODEL_DEFAULT', 'ENV_DEFAULT_IMAGE_MODEL'],
    ['Nano Banana 2', 'LANGFLOW_VEO_IMAGE_MODEL_NANO_BANANA_2', 'ENV_NANO_BANANA_2'],
    ['Nano Banana Pro', 'LANGFLOW_VEO_IMAGE_MODEL_NANO_BANANA_PRO', 'ENV_NANO_BANANA_PRO'],
    ['Imagen 4', 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_4', 'ENV_IMAGEN_4'],
    ['Imagen 3.5', 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_3_5', 'ENV_IMAGEN_3_5'],
    ['Imagen 4 Ultra', 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_4_ULTRA', 'ENV_IMAGEN_4_ULTRA'],
  ])('uses .env image model %s from %s', async (displayName, envKey, providerKey) => {
    configService.get.mockImplementation((key: string) => key === envKey ? providerKey : undefined);
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
      media: [
        {
          name: 'image-media-env-model',
          image: {
            generatedImage: {
              url: 'https://cdn.example/env-model.png',
            },
          },
        },
      ],
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await service.generate({
      jobCode: 'LFVJOBENVMODEL',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
        ...(displayName ? { imageModel: displayName } : {}),
      },
      metadata: {},
    });

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    const body = JSON.parse(init.body);
    expect(body.requests[0].imageModelName).toBe(providerKey);
  });

  it('passes Viralway-compatible typed reference image inputs in Google Labs image requests', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(Buffer.from('reference-image'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'uploaded-media-1',
          projectId: 'must-not-be-forwarded',
          workflowId: 'must-not-be-forwarded',
          workflowStepId: 'must-not-be-forwarded',
          mediaMetadata: { ignored: true },
          image: { ignored: true },
        },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'image-media-2',
            image: {
              generatedImage: {
                fifeUrl: 'https://cdn.example/reference-result.png',
              },
            },
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB4',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make the bottle held in a hand',
        aspectRatio: '16:9',
        referenceImages: ['https://cdn.example/reference.png'],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/reference-result.png');
    const [, generateInit] = (global.fetch as jest.Mock).mock.calls[2];
    const generateBody = JSON.parse(generateInit.body);
    expect(generateBody.requests[0].imageInputs).toEqual([
      { imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE', name: 'uploaded-media-1' },
    ]);
  });

  it('reuses same-runtime reference media without re-uploading it', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
      media: [
        {
          name: 'image-media-3',
          image: {
            generatedImage: {
              fifeUrl: 'https://cdn.example/same-runtime-result.png',
            },
          },
        },
      ],
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB5',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Use existing media directly',
        aspectRatio: '16:9',
        referenceImages: [
          {
            mediaId: 'same-runtime-media-1',
            mediaUrl: 'https://cdn.example/unused-because-same-runtime.png',
            runtimeSourceKey: 'runtime-1',
            runtimePrincipalEmail: 'user@example.com',
          },
        ],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/same-runtime-result.png');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [, generateInit] = (global.fetch as jest.Mock).mock.calls[0];
    const generateBody = JSON.parse(generateInit.body);
    expect(generateBody.requests[0].imageInputs).toEqual([
      { imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE', name: 'same-runtime-media-1' },
    ]);
  });

  it('uses direct provider media id for runtime-mismatched reference media before upload fallback', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'image-media-4',
            image: {
              generatedImage: {
                fifeUrl: 'https://cdn.example/cross-runtime-result.png',
              },
            },
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB6',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Use media from another account',
        aspectRatio: '16:9',
        referenceImages: [
          {
            mediaId: 'other-runtime-media-1',
            mediaUrl: 'https://cdn.example/other-runtime.png',
            runtimeSourceKey: 'runtime-2',
            runtimePrincipalEmail: 'other@example.com',
          },
        ],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/cross-runtime-result.png');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [, generateInit] = (global.fetch as jest.Mock).mock.calls[0];
    const generateBody = JSON.parse(generateInit.body);
    expect(generateBody.requests[0].imageInputs).toEqual([
      { imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE', name: 'other-runtime-media-1' },
    ]);
  });

  it('falls back to uploading reference mediaUrl when direct provider media id is rejected', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: {
          message: 'Request contains an invalid argument: image_inputs media not found',
        },
      }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(Buffer.from('cross-runtime-reference'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'selected-runtime-upload-1',
        },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'image-media-5',
            image: {
              generatedImage: {
                fifeUrl: 'https://cdn.example/fallback-result.png',
              },
            },
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB8',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Use media from another account',
        aspectRatio: '16:9',
        referenceImages: [
          {
            mediaId: 'other-runtime-media-1',
            mediaUrl: 'https://cdn.example/other-runtime.png',
            runtimeSourceKey: 'runtime-2',
            runtimePrincipalEmail: 'other@example.com',
          },
        ],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/fallback-result.png');
    const [, firstGenerateInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(JSON.parse(firstGenerateInit.body).requests[0].imageInputs).toEqual([
      { imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE', name: 'other-runtime-media-1' },
    ]);
    const [downloadUrl] = (global.fetch as jest.Mock).mock.calls[1];
    expect(downloadUrl).toBe('https://cdn.example/other-runtime.png');
    const [, fallbackGenerateInit] = (global.fetch as jest.Mock).mock.calls[3];
    expect(JSON.parse(fallbackGenerateInit.body).requests[0].imageInputs).toEqual([
      { imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE', name: 'selected-runtime-upload-1' },
    ]);
    errorSpy.mockRestore();
  });

  it('ignores legacy navtools image preset and submits through Flow batchGenerateImages', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(jsonResponse({
      media: [
        {
          name: 'flow-image-media-1',
          image: {
            generatedImage: {
              fifeUrl: 'https://cdn.example/flow-result.png',
            },
          },
        },
      ],
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB9',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Use Flow image generation',
        endpointPreset: 'navtools',
        aspectRatio: '1:1',
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/flow-result.png');
    const [generateUrl, generateInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(generateUrl).toBe('https://aisandbox-pa.googleapis.com/v1/projects/41413d8c-dab1-4a1b-b426-61d2a559aae8/flowMedia:batchGenerateImages');
    const generateBody = JSON.parse(generateInit.body);
    expect(generateBody.requests[0].imageInputs).toEqual([]);
  });

  it('submits image-to-video startImage requests using the observed Veo 3.1 Fast portrait schema', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/i2v-start-image-1' },
            sceneId: '',
            status: 'MEDIA_GENERATION_STATUS_PENDING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/i2v-start-image-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/i2v.mp4',
                },
              },
            },
            status: 'MEDIA_GENERATION_STATUS_COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOBI2V',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_IMAGE_TO_VIDEO',
      input: {
        prompt: 'Làm họ chuyển động đi ạ.',
        model: 'Veo 3.1 - Fast',
        aspectRatio: '9:16',
        seed: 3432,
        imageUrl: {
          providerMediaId: 'start-media-1',
          cropCoordinates: {
            top: 0.01515151515151526,
            left: 0,
            bottom: 0.9848484848484848,
            right: 1,
          },
        },
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/i2v.mp4');
    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe('https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideoStartImage');
    const submitBody = JSON.parse(submitInit.body);
    expect(submitBody).toMatchObject({
      mediaGenerationContext: {
        batchId: 'LFVJOBI2V',
        audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
      },
      clientContext: {
        projectId: '41413d8c-dab1-4a1b-b426-61d2a559aae8',
        tool: 'PINHOLE',
        userPaygateTier: 'PAYGATE_TIER_TWO',
        recaptchaContext: {
          token: 'captcha-token',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      requests: [
        {
          aspectRatio: 'VIDEO_ASPECT_RATIO_PORTRAIT',
          metadata: {},
          seed: 3432,
          startImage: {
            mediaId: 'start-media-1',
            cropCoordinates: {
              top: 0.01515151515151526,
              left: 0,
              bottom: 0.9848484848484848,
              right: 1,
            },
          },
          textInput: {
            structuredPrompt: {
              parts: [{ text: 'Làm họ chuyển động đi ạ.' }],
            },
          },
          videoModelKey: 'veo_3_1_i2v_s_fast_portrait',
        },
      ],
      useV2ModelConfig: true,
    });
  });

  it('submits image-to-video startAndEndImage requests using the observed Veo 3.1 Lite portrait schema', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/i2v-start-end-1' },
            sceneId: '',
            status: 'MEDIA_GENERATION_STATUS_PENDING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/i2v-start-end-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/i2v-start-end.mp4',
                },
              },
            },
            status: 'MEDIA_GENERATION_STATUS_COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOBI2VEND',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_IMAGE_TO_VIDEO',
      input: {
        prompt: 'lam ho chuyen dong di a',
        model: 'Veo 3.1 - Lite',
        aspectRatio: '9:16',
        seed: 30790,
        imageUrl: {
          providerMediaId: 'start-media-1',
          cropCoordinates: {
            top: 0,
            left: 0.3465909090909091,
            bottom: 1,
            right: 0.6534090909090909,
          },
        },
        endImageUrl: {
          providerMediaId: 'end-media-1',
          cropCoordinates: {
            top: 0.01515151515151526,
            left: 0,
            bottom: 0.9848484848484848,
            right: 1,
          },
        },
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/i2v-start-end.mp4');
    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe('https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideoStartAndEndImage');
    const submitBody = JSON.parse(submitInit.body);
    expect(submitBody).toMatchObject({
      mediaGenerationContext: {
        batchId: 'LFVJOBI2VEND',
        audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
      },
      clientContext: {
        projectId: '41413d8c-dab1-4a1b-b426-61d2a559aae8',
        tool: 'PINHOLE',
        userPaygateTier: 'PAYGATE_TIER_TWO',
        recaptchaContext: {
          token: 'captcha-token',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      requests: [
        {
          aspectRatio: 'VIDEO_ASPECT_RATIO_PORTRAIT',
          metadata: {},
          seed: 30790,
          startImage: {
            mediaId: 'start-media-1',
            cropCoordinates: {
              top: 0,
              left: 0.3465909090909091,
              bottom: 1,
              right: 0.6534090909090909,
            },
          },
          endImage: {
            mediaId: 'end-media-1',
            cropCoordinates: {
              top: 0.01515151515151526,
              left: 0,
              bottom: 0.9848484848484848,
              right: 1,
            },
          },
          textInput: {
            structuredPrompt: {
              parts: [{ text: 'lam ho chuyen dong di a' }],
            },
          },
          videoModelKey: 'veo_3_1_interpolation_lite',
        },
      ],
      useV2ModelConfig: true,
    });
  });

  it('falls back to uploading cross-account image-to-video mediaUrls when direct provider media ids are not visible', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: {
          message: 'Requested entity was not found.',
        },
      }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(Buffer.from('cross-runtime-start'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'selected-runtime-start',
        },
      }))
      .mockResolvedValueOnce(new Response(Buffer.from('cross-runtime-end'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'selected-runtime-end',
        },
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/i2v-cross-account-fallback' },
            sceneId: '',
            status: 'MEDIA_GENERATION_STATUS_PENDING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/i2v-cross-account-fallback',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/i2v-cross-account.mp4',
                },
              },
            },
            status: 'MEDIA_GENERATION_STATUS_COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOBI2VCROSS',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_IMAGE_TO_VIDEO',
      input: {
        prompt: 'Animate media from another account',
        model: 'Veo 3.1 - Lite',
        aspectRatio: '9:16',
        seed: 5142113,
        imageUrl: {
          providerMediaId: 'other-runtime-start',
          mediaUrl: 'https://cdn.example/other-start.png',
          runtimePrincipalEmail: 'other@example.com',
        },
        endImageUrl: {
          providerMediaId: 'other-runtime-end',
          mediaUrl: 'https://cdn.example/other-end.png',
          runtimePrincipalEmail: 'other@example.com',
        },
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/i2v-cross-account.mp4');
    const [, firstSubmitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(JSON.parse(firstSubmitInit.body).requests[0]).toMatchObject({
      startImage: { mediaId: 'other-runtime-start' },
      endImage: { mediaId: 'other-runtime-end' },
    });
    expect((global.fetch as jest.Mock).mock.calls[1][0]).toBe('https://cdn.example/other-start.png');
    expect((global.fetch as jest.Mock).mock.calls[3][0]).toBe('https://cdn.example/other-end.png');
    const [, fallbackSubmitInit] = (global.fetch as jest.Mock).mock.calls[5];
    expect(JSON.parse(fallbackSubmitInit.body).requests[0]).toMatchObject({
      startImage: { mediaId: 'selected-runtime-start' },
      endImage: { mediaId: 'selected-runtime-end' },
    });
    errorSpy.mockRestore();
  });

  it('submits reference-to-video component requests using the observed Veo 3.1 Fast portrait schema', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/r2v-components-1' },
            sceneId: '',
            status: 'MEDIA_GENERATION_STATUS_PENDING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/r2v-components-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/r2v-components.mp4',
                },
              },
            },
            status: 'MEDIA_GENERATION_STATUS_COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOBR2V',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_REFERENCE_TO_VIDEO',
      input: {
        prompt: 'Lam ho di chuyen di a',
        model: 'Veo 3.1 - Fast',
        aspectRatio: '9:16',
        seed: 9465,
        referenceImages: [
          { providerMediaId: 'asset-media-1' },
          { providerMediaId: 'asset-media-2' },
          { providerMediaId: 'asset-media-3' },
        ],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/r2v-components.mp4');
    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe('https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideoReferenceImages');
    const submitBody = JSON.parse(submitInit.body);
    expect(submitBody).toMatchObject({
      mediaGenerationContext: {
        batchId: 'LFVJOBR2V',
        audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
      },
      clientContext: {
        projectId: '41413d8c-dab1-4a1b-b426-61d2a559aae8',
        tool: 'PINHOLE',
        userPaygateTier: 'PAYGATE_TIER_TWO',
        recaptchaContext: {
          token: 'captcha-token',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      requests: [
        {
          aspectRatio: 'VIDEO_ASPECT_RATIO_PORTRAIT',
          metadata: {},
          seed: 9465,
          referenceImages: [
            { mediaId: 'asset-media-1', imageUsageType: 'IMAGE_USAGE_TYPE_ASSET' },
            { mediaId: 'asset-media-2', imageUsageType: 'IMAGE_USAGE_TYPE_ASSET' },
            { mediaId: 'asset-media-3', imageUsageType: 'IMAGE_USAGE_TYPE_ASSET' },
          ],
          textInput: {
            structuredPrompt: {
              parts: [{ text: 'Lam ho di chuyen di a' }],
            },
          },
          videoModelKey: 'veo_3_1_r2v_fast_portrait',
        },
      ],
      useV2ModelConfig: true,
    });
  });

  it.each([
    {
      name: 'text-to-video quality portrait',
      envKey: 'LANGFLOW_VEO_MODEL_T2V_QUALITY_PORTRAIT',
      envValue: 'env_t2v_quality_portrait',
      endpoint: 'video:batchAsyncGenerateVideoText',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: 'A cinematic camera move',
        model: 'Veo 3.1 - Quality',
        aspectRatio: '9:16',
      },
    },
    {
      name: 'image-to-video start-end lite interpolation',
      envKey: 'LANGFLOW_VEO_MODEL_I2V_INTERPOLATION_LITE',
      envValue: 'env_i2v_interpolation_lite',
      endpoint: 'video:batchAsyncGenerateVideoStartAndEndImage',
      operationCode: 'VIDEO_IMAGE_TO_VIDEO',
      input: {
        prompt: 'Move between these frames',
        model: 'Veo 3.1 - Lite',
        aspectRatio: '9:16',
        imageUrl: { providerMediaId: 'start-media-1' },
        endImageUrl: { providerMediaId: 'end-media-1' },
      },
    },
    {
      name: 'reference-to-video fast portrait',
      envKey: 'LANGFLOW_VEO_MODEL_R2V_FAST_PORTRAIT',
      envValue: 'env_r2v_fast_portrait',
      endpoint: 'video:batchAsyncGenerateVideoReferenceImages',
      operationCode: 'VIDEO_REFERENCE_TO_VIDEO',
      input: {
        prompt: 'Move these assets',
        modelTier: 'fast',
        aspectRatio: '9:16',
        referenceImages: [{ providerMediaId: 'asset-media-1' }],
      },
    },
  ])('uses .env video model for $name', async ({ envKey, envValue, endpoint, operationCode, input }) => {
    configService.get.mockImplementation((key: string) => key === envKey ? envValue : undefined);
    mockCompletedVideoFetch('operations/env-video-model-1', 'https://cdn.example/env-video.mp4');
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await service.generate({
      jobCode: 'LFVJOBVIDEOENVMODEL',
      ownerUserId: 'user-1',
      operationCode,
      input,
      metadata: {},
    } as never);

    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe(`https://aisandbox-pa.googleapis.com/v1/${endpoint}`);
    const submitBody = JSON.parse(submitInit.body);
    expect(submitBody.requests[0].videoModelKey).toBe(envValue);
  });

  it('maps Veo 3.1 Fast text-to-video portrait to the observed Ultra model key', async () => {
    mockCompletedVideoFetch('operations/t2v-fast-portrait-1', 'https://cdn.example/t2v-fast.mp4');
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await service.generate({
      jobCode: 'LFVJOBT2VFAST',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: 'A cinematic camera move',
        model: 'Veo 3.1 - Fast',
        aspectRatio: '9:16',
      },
      metadata: {},
    });

    const [, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    const submitBody = JSON.parse(submitInit.body);
    expect(submitBody.requests[0].videoModelKey).toBe('veo_3_1_t2v_fast_portrait_ultra');
  });

  it('polls media-only text-to-video submit responses with operations payloads', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 't2v-media-operation-1',
            status: 'MEDIA_GENERATION_STATUS_PENDING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 't2v-media-operation-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/t2v-media-only.mp4',
                },
              },
            },
            status: 'MEDIA_GENERATION_STATUS_COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOBT2VMEDIA',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: 'A cinematic camera move',
        model: 'veo_3_1_t2v_fast_portrait_ultra',
        aspectRatio: '9:16',
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/t2v-media-only.mp4');
    const [, pollInit] = (global.fetch as jest.Mock).mock.calls[1];
    expect(JSON.parse(pollInit.body)).toEqual({
      operations: [
        {
          operation: { name: 't2v-media-operation-1' },
          sceneId: '',
          status: 'MEDIA_GENERATION_STATUS_PENDING',
        },
      ],
    });
  });

  it('ignores legacy navtools video preset and submits through Flow text-to-video', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/flow-video-1' },
            sceneId: 'scene-1',
            status: 'RUNNING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/flow-video-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/video.mp4',
                },
              },
            },
            status: 'COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    const result = await service.generate({
      jobCode: 'LFVJOB2',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: 'A cinematic camera move',
        endpointPreset: 'navtools',
        aspectRatio: '9:16',
        seed: 456,
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/video.mp4');
    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe('https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideoText');
    expect(JSON.parse(submitInit.body)).toMatchObject({
      mediaGenerationContext: {
        batchId: 'LFVJOB2',
        audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
      },
      clientContext: {
        projectId: '08bb0516-6a9b-439d-a4d9-0a3111adcc77',
        tool: 'PINHOLE',
        userPaygateTier: 'PAYGATE_TIER_TWO',
        recaptchaContext: {
          token: 'captcha-token',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      requests: [
        {
          aspectRatio: 'VIDEO_ASPECT_RATIO_PORTRAIT',
          metadata: {},
          textInput: {
            structuredPrompt: {
              parts: [{ text: 'A cinematic camera move' }],
            },
          },
          seed: 456,
          videoModelKey: 'veo_3_1_t2v_fast_portrait_ultra',
        },
      ],
      useV2ModelConfig: true,
    });
    const [, pollInit] = (global.fetch as jest.Mock).mock.calls[1];
    expect(JSON.parse(pollInit.body)).toEqual({
      operations: [
        {
          operation: { name: 'operations/flow-video-1' },
          sceneId: 'scene-1',
          status: 'RUNNING',
        },
      ],
    });
  });

  it('uses the selected runtime account paygate tier in video requests', async () => {
    runtimeMaterialService.getRuntimeMaterial.mockResolvedValueOnce({
      accountCode: 'account-1',
      accessToken: 'access-token',
      browserId: 'browser-1',
      captchaToken: 'captcha-token',
      cookieValue: 'SID=sid',
      headers: {},
      requestedEmail: null,
      resolvedEmail: 'tier-one@example.com',
      runtimeSourceKey: 'runtime-tier-one',
      userAgent: 'Mozilla/5.0 Test Chrome',
      userPaygateTier: 'PAYGATE_TIER_ONE',
    });
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: { name: 'operations/paygate-1' },
            sceneId: 'scene-1',
            status: 'RUNNING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        operations: [
          {
            operation: {
              name: 'operations/paygate-1',
              response: {
                video: {
                  videoUrl: 'https://cdn.example/paygate.mp4',
                },
              },
            },
            status: 'COMPLETED',
          },
        ],
      }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await service.generate({
      jobCode: 'LFVJOBPAYGATE',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: 'A cinematic camera move',
        aspectRatio: '16:9',
      },
      metadata: {},
    });

    const [, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(JSON.parse(submitInit.body).clientContext.userPaygateTier).toBe('PAYGATE_TIER_ONE');
  });

  it('cooldowns the selected runtime when Google returns rate limit', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    (global.fetch as jest.Mock).mockResolvedValueOnce(new Response(JSON.stringify({
      error: {
        message: 'high_traffic: try again later',
      },
    }), {
      status: 429,
      headers: { 'content-type': 'application/json' },
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await expect(service.generate({
      jobCode: 'LFVJOB3',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
        endpointPreset: 'navtools',
      },
      metadata: {},
    })).rejects.toMatchObject({
      errorCode: 'RATE_LIMITED',
    });

    expect(runtimeMaterialService.invalidate).toHaveBeenCalledWith(expect.objectContaining({
      runtimeSourceKey: 'runtime-1',
      browserId: 'browser-1',
      cooldownMs: 300_000,
    }));
    expect(runtimeMaterialService.releaseRuntimeMaterial).toHaveBeenCalledWith(expect.objectContaining({
      runtimeSourceKey: 'runtime-1',
    }));
    errorSpy.mockRestore();
  });

  it('treats PUBLIC_ERROR_UNUSUAL_ACTIVITY recaptcha failures as wait-and-retry rate limits', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    (global.fetch as jest.Mock).mockResolvedValueOnce(new Response(JSON.stringify({
      error: {
        code: 403,
        message: 'reCAPTCHA evaluation failed',
        status: 'PERMISSION_DENIED',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.ErrorInfo',
            reason: 'PUBLIC_ERROR_UNUSUAL_ACTIVITY',
          },
        ],
      },
    }), {
      status: 403,
      headers: { 'content-type': 'application/json' },
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await expect(service.generate({
      jobCode: 'LFVJOBUNUSUAL',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
      },
      metadata: {},
    })).rejects.toMatchObject({
      errorCode: 'RATE_LIMITED',
      message: expect.stringContaining('PUBLIC_ERROR_UNUSUAL_ACTIVITY'),
    });

    expect(runtimeMaterialService.invalidate).toHaveBeenCalledWith(expect.objectContaining({
      runtimeSourceKey: 'runtime-1',
      browserId: 'browser-1',
      cooldownMs: 300_000,
      reason: 'provider rate limited this Flow runtime',
    }));
    errorSpy.mockRestore();
  });

  it('logs full Google error context with sensitive material redacted', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    (global.fetch as jest.Mock).mockResolvedValueOnce(new Response(JSON.stringify({
      error: {
        message: 'Invalid JSON payload received',
        details: [{ reason: 'bad field' }],
      },
    }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    }));
    const service = new GoogleFlowProviderService(
      configService as unknown as ConfigService,
      runtimeMaterialService as unknown as RuntimeMaterialService,
    );

    await expect(service.generate({
      jobCode: 'LFVJOB7',
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'Make a product photo',
      },
      metadata: {},
    })).rejects.toMatchObject({
      errorCode: 'PROVIDER_FATAL_ERROR',
    });

    const logged = errorSpy.mock.calls.map((call) => call.join('\n')).join('\n');
    expect(logged).toContain('Google Flow HTTP error');
    expect(logged).toContain('Invalid JSON payload received');
    expect(logged).toContain('LFVJOB7');
    expect(logged).not.toContain('captcha-token');
    expect(logged).not.toContain('access-token');
    expect(logged).not.toContain('SID=sid');
    expect(logged).toContain('[REDACTED]');
    errorSpy.mockRestore();
  });
});

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function mockCompletedVideoFetch(operationName: string, videoUrl: string): void {
  (global.fetch as jest.Mock)
    .mockResolvedValueOnce(jsonResponse({
      operations: [
        {
          operation: { name: operationName },
          sceneId: '',
          status: 'RUNNING',
        },
      ],
    }))
    .mockResolvedValueOnce(jsonResponse({
      operations: [
        {
          operation: {
            name: operationName,
            response: {
              video: {
                videoUrl,
              },
            },
          },
          status: 'COMPLETED',
        },
      ],
    }));
}
