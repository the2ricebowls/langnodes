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

  it('uploads multiple NAVTools reference URLs with the current flow/uploadImage schema', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(new Response(Buffer.from('navtools-reference'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'navtools-uploaded-media-1',
          id: 'navtools-uploaded-media-1',
        },
      }))
      .mockResolvedValueOnce(new Response(Buffer.from('navtools-reference-2'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: {
          mediaId: 'navtools-uploaded-media-2',
          id: 'navtools-uploaded-media-2',
        },
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'navtools-image-media-1',
            image: {
              generatedImage: {
                fifeUrl: 'https://cdn.example/navtools-result.png',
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
        prompt: 'Use NAVTools reference upload',
        endpointPreset: 'navtools',
        aspectRatio: '1:1',
        referenceImages: [
          'https://cdn.example/navtools-reference.png',
          'https://cdn.example/navtools-reference-2.png',
        ],
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/navtools-result.png');
    const [, uploadInit] = (global.fetch as jest.Mock).mock.calls[1];
    const uploadBody = JSON.parse(uploadInit.body);
    expect(uploadBody).toMatchObject({
      clientContext: {
        projectId: '41413d8c-dab1-4a1b-b426-61d2a559aae8',
        tool: 'PINHOLE',
      },
      imageBytes: Buffer.from('navtools-reference').toString('base64'),
    });
    expect(uploadBody).not.toHaveProperty('image');
    expect(uploadBody).not.toHaveProperty('name');

    const [, secondUploadInit] = (global.fetch as jest.Mock).mock.calls[3];
    const secondUploadBody = JSON.parse(secondUploadInit.body);
    expect(secondUploadBody.imageBytes).toBe(Buffer.from('navtools-reference-2').toString('base64'));
    expect(secondUploadBody).not.toHaveProperty('image');
    expect(secondUploadBody).not.toHaveProperty('name');

    const [generateUrl, generateInit] = (global.fetch as jest.Mock).mock.calls[4];
    expect(generateUrl).toBe('https://aisandbox-pa.googleapis.com/v1:runImageFx');
    const generateBody = JSON.parse(generateInit.body);
    expect(generateBody.imageInputs).toEqual([
      { mediaId: 'navtools-uploaded-media-1', id: 'navtools-uploaded-media-1' },
      { mediaId: 'navtools-uploaded-media-2', id: 'navtools-uploaded-media-2' },
    ]);
  });

  it('submits NAVTools general video requests and polls by generation id', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'generation-1',
            status: 'RUNNING',
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        media: [
          {
            name: 'generation-1',
            status: 'COMPLETED',
            video: {
              videoUrl: 'https://cdn.example/video.mp4',
            },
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
        model: 'veo-3.1-fast',
        aspectRatio: '16:9',
        durationSeconds: 8,
        quality: '720p',
        seed: 456,
      },
      metadata: {},
    });

    expect(result.mediaUrl).toBe('https://cdn.example/video.mp4');
    const [submitUrl, submitInit] = (global.fetch as jest.Mock).mock.calls[0];
    expect(submitUrl).toBe('https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideo');
    expect(JSON.parse(submitInit.body)).toMatchObject({
      requests: [
        {
          prompt: 'A cinematic camera move',
          imageInputs: [],
          aspectRatio: '16:9',
          durationSeconds: 8,
          quality: '720p',
          model: 'veo-3.1-fast',
          seed: 456,
          recaptchaToken: 'captcha-token',
        },
      ],
    });
    const [, pollInit] = (global.fetch as jest.Mock).mock.calls[1];
    expect(JSON.parse(pollInit.body)).toEqual({ generationIds: ['generation-1'] });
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
