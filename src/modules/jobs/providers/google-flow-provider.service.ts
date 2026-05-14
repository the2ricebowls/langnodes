import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RuntimeMaterial } from '../../runtime/interfaces/runtime-material.interface';
import { RuntimeMaterialService } from '../../runtime/services/runtime-material.service';
import {
  GenerationProvider,
  GenerationProviderRequest,
  GenerationProviderResult,
} from '../interfaces/generation-provider.interface';

type VideoAspectRatio = 'VIDEO_ASPECT_RATIO_LANDSCAPE' | 'VIDEO_ASPECT_RATIO_PORTRAIT';
type ImageAspectRatio = 'IMAGE_ASPECT_RATIO_LANDSCAPE' | 'IMAGE_ASPECT_RATIO_PORTRAIT';
type PollKind = 'operations' | 'generationIds';
type VideoOperation = 'TEXT_TO_VIDEO' | 'IMAGE_TO_VIDEO' | 'REFERENCE_TO_VIDEO';
type VideoTier = 'quality' | 'fast' | 'lite' | 'fast-lower-priority' | 'lite-lower-priority';

interface PendingOperation {
  operationName: string;
  sceneId: string;
  status: string;
  pollKind: PollKind;
}

interface UploadedImage {
  mediaId: string;
  media: Record<string, unknown> | null;
  cropCoordinates?: CropCoordinates | null;
  directMediaId?: boolean;
  source?: ReferenceImageInput;
}

interface CropCoordinates {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

interface ReferenceImageInput {
  url: string | null;
  mediaId: string | null;
  cropCoordinates: CropCoordinates | null;
  runtimeSourceKey: string | null;
  runtimePrincipalEmail: string | null;
  browserId: string | null;
}

const API_BASE_DEFAULT = 'https://aisandbox-pa.googleapis.com/v1';
const IMAGE_PROJECT_ID_DEFAULT = '41413d8c-dab1-4a1b-b426-61d2a559aae8';
const TEXT_TO_VIDEO_PROJECT_ID_DEFAULT = '08bb0516-6a9b-439d-a4d9-0a3111adcc77';
const LANDSCAPE_PROJECT_ID_DEFAULT = 'be0dde8f-c8f2-4677-90ab-f07a18cdad49';
const LANDSCAPE_SCENE_ID_DEFAULT = '52866b5a-d0d9-4542-a796-0551fa1afcec';
const PORTRAIT_PROJECT_ID_DEFAULT = '78fd0147-8f8c-4fb3-a507-d087a41316f4';
const PORTRAIT_SCENE_ID_DEFAULT = '8c870a5b-da23-46e3-af80-04c99d756993';
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const X_CLIENT_DATA_DEFAULT = 'CIa2yQEIprbJAQipncoBCLb9ygEIlqHLAQiFoM0BCNmqzwEY/qXPARikqM8BGMOrzwE=';
const X_BROWSER_VALIDATION_DEFAULT = 'AKIAtsVHZoiKbPixy+qSK1BgKWo=';
const DEFAULT_PAYGATE_TIER = 'PAYGATE_TIER_TWO';
const IMAGE_MODEL_DEFAULT = 'GEM_PIX_2';
const IMAGE_MODEL_CONFIG: Record<string, { envKey: string; fallback: string }> = {
  'Nano Banana Pro': {
    envKey: 'LANGFLOW_VEO_IMAGE_MODEL_NANO_BANANA_PRO',
    fallback: 'GEM_PIX_2',
  },
  'Nano Banana 2': {
    envKey: 'LANGFLOW_VEO_IMAGE_MODEL_NANO_BANANA_2',
    fallback: 'NARWHAL',
  },
  'Imagen 3.5': {
    envKey: 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_3_5',
    fallback: 'IMAGEN_3_5',
  },
  'Imagen 4': {
    envKey: 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_4',
    fallback: 'R2I',
  },
  'Imagen 4 Ultra': {
    envKey: 'LANGFLOW_VEO_IMAGE_MODEL_IMAGEN_4_ULTRA',
    fallback: 'IMAGEN_4_ULTRA',
  },
};
const VIDEO_TIER_ENV_SUFFIX: Record<VideoTier, string> = {
  quality: 'QUALITY',
  fast: 'FAST',
  lite: 'LITE',
  'fast-lower-priority': 'FAST_LOW_PRIORITY',
  'lite-lower-priority': 'LITE_LOW_PRIORITY',
};

@Injectable()
export class GoogleFlowProviderService implements GenerationProvider {
  private readonly logger = new Logger(GoogleFlowProviderService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly runtimeMaterialService: RuntimeMaterialService,
  ) {}

  async generate(request: GenerationProviderRequest): Promise<GenerationProviderResult> {
    switch (request.operationCode) {
      case 'IMAGE_TEXT_TO_IMAGE':
        return this.generateImage(request);
      case 'VIDEO_IMAGE_TO_VIDEO':
        return this.generateImageToVideo(request);
      case 'VIDEO_REFERENCE_TO_VIDEO':
        return this.generateReferenceToVideo(request);
      case 'VIDEO_TEXT_TO_VIDEO':
        return this.generateTextToVideo(request);
      default:
        throw { errorCode: 'INVALID_INPUT', message: `Unsupported operation: ${request.operationCode}` };
    }
  }

  private async generateImage(request: GenerationProviderRequest): Promise<GenerationProviderResult> {
    const material = await this.runtimeMaterial(request, true);
    try {
      const imageInputs = await this.resolveReferenceImages(this.referenceImages(request), material);
      const parameters = this.record(request.input.parameters) ?? {};

      const aspectRatio = this.resolveImageAspectRatio(request.input.aspectRatio);
      const clientContext = {
        sessionId: `;${Date.now()}`,
        projectId: this.imageProjectId(),
        tool: 'PINHOLE',
        recaptchaContext: {
          token: material.captchaToken,
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      };
      const submitImageGeneration = (resolvedImageInputs: UploadedImage[]) =>
        this.withRuntimeInvalidation(material, () => this.postJson<Record<string, unknown>>(
          `${this.apiBase()}/projects/${this.imageProjectId()}/flowMedia:batchGenerateImages`,
          {
            clientContext,
            mediaGenerationContext: {
              batchId: request.jobCode,
            },
            useNewMedia: true,
            requests: [
              {
                clientContext,
                imageModelName: this.resolveImageModel(request),
                imageAspectRatio: aspectRatio,
                imageInputs: resolvedImageInputs.map((image) => ({
                  imageInputType: 'IMAGE_INPUT_TYPE_REFERENCE',
                  name: image.mediaId,
                })),
                seed: this.resolveSeed(request.input.seed),
                structuredPrompt: {
                  parts: [{ text: this.requiredString(request.input.prompt, 'prompt') }],
                },
                ...this.publicParameters(parameters),
              },
            ],
          },
          this.runtimeHeaders(material),
        ));

      let response: Record<string, unknown>;
      try {
        response = await submitImageGeneration(imageInputs);
      } catch (error) {
        const fallbackImageInputs = await this.fallbackUploadedReferenceImages(
          error,
          imageInputs,
          material,
        );
        if (!fallbackImageInputs) {
          throw error;
        }

        response = await submitImageGeneration(fallbackImageInputs);
      }

      const mediaUrl = this.extractImageUrl(response);
      if (!mediaUrl) {
        throw { errorCode: 'PROVIDER_FATAL_ERROR', message: 'Google Flow image generation returned no image URL' };
      }

      return {
        mediaUrl,
        providerRequestId: this.extractOperationName(response),
        providerOperationName: this.extractOperationName(response),
        providerMediaId: this.extractImageMediaId(response),
        runtime: this.runtimeDescriptor(material),
        raw: response,
      };
    } finally {
      this.runtimeMaterialService.releaseRuntimeMaterial(material);
    }
  }

  private async generateTextToVideo(request: GenerationProviderRequest): Promise<GenerationProviderResult> {
    const material = await this.runtimeMaterial(request, true);
    try {
      const config = this.videoConfig(request, 'TEXT_TO_VIDEO');
      const parameters = this.record(request.input.parameters) ?? {};
      const response = await this.withRuntimeInvalidation(material, () => this.postJson<Record<string, unknown>>(
        `${this.apiBase()}/video:batchAsyncGenerateVideoText`,
        {
          mediaGenerationContext: {
            batchId: request.jobCode,
            audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
          },
          clientContext: {
            sessionId: `;${Date.now()}`,
            projectId: config.projectId,
            tool: 'PINHOLE',
            userPaygateTier: this.paygateTier(material),
            recaptchaContext: {
              token: material.captchaToken,
              applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
            },
          },
          requests: [
            {
              aspectRatio: config.aspectRatio,
              metadata: {},
              seed: config.seed,
              textInput: {
                structuredPrompt: {
                  parts: [{ text: this.requiredString(request.input.prompt, 'prompt') }],
                },
              },
              videoModelKey: config.model,
              ...this.publicParameters(parameters),
            },
          ],
          useV2ModelConfig: true,
        },
        this.runtimeHeaders(material),
      ));

      return await this.monitorVideo(response, config.sceneId, material);
    } finally {
      this.runtimeMaterialService.releaseRuntimeMaterial(material);
    }
  }

  private async generateImageToVideo(request: GenerationProviderRequest): Promise<GenerationProviderResult> {
    const material = await this.runtimeMaterial(request, true);
    try {
      const endImageInput = this.imageToVideoEndImageInput(request);
      const config = this.videoConfig(request, 'IMAGE_TO_VIDEO', Boolean(endImageInput));
      const resolvedStartImage = await this.resolveSingleImageReference(
        request.input.imageUrl,
        material,
        'imageUrl',
      );
      const resolvedEndImage = endImageInput
        ? await this.resolveSingleImageReference(endImageInput, material, 'endImageUrl')
        : null;
      const endpoint = resolvedEndImage
        ? this.configValue('LANGFLOW_VEO_I2V_START_END_ENDPOINT', 'video:batchAsyncGenerateVideoStartAndEndImage')
        : this.configValue('LANGFLOW_VEO_I2V_ENDPOINT', 'video:batchAsyncGenerateVideoStartImage');
      const parameters = this.record(request.input.parameters) ?? {};

      const submitImageVideo = (start: UploadedImage, end: UploadedImage | null) => this.withRuntimeInvalidation(
        material,
        () => this.postJson<Record<string, unknown>>(
          `${this.apiBase()}/${endpoint}`,
          {
            mediaGenerationContext: {
              batchId: request.jobCode,
              audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
            },
            clientContext: {
              projectId: this.imageToVideoProjectId(),
              tool: 'PINHOLE',
              userPaygateTier: this.paygateTier(material),
              sessionId: `;${Date.now()}`,
              recaptchaContext: {
                token: material.captchaToken,
                applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
              },
            },
            requests: [
              {
                aspectRatio: config.aspectRatio,
                metadata: {},
                seed: config.seed,
                startImage: this.startImagePayload(start),
                ...(end ? { endImage: this.startImagePayload(end) } : {}),
                textInput: {
                  structuredPrompt: {
                    parts: [{ text: this.requiredString(request.input.prompt, 'prompt') }],
                  },
                },
                videoModelKey: config.model,
                ...this.publicParameters(parameters),
              },
            ],
            useV2ModelConfig: true,
          },
          this.runtimeHeaders(material),
        ),
      );

      let response: Record<string, unknown>;
      try {
        response = await submitImageVideo(resolvedStartImage, resolvedEndImage);
      } catch (error) {
        const fallbackImages = await this.fallbackUploadedReferenceImages(
          error,
          [resolvedStartImage, ...(resolvedEndImage ? [resolvedEndImage] : [])],
          material,
        );
        if (!fallbackImages) {
          throw error;
        }

        response = await submitImageVideo(fallbackImages[0], fallbackImages[1] ?? null);
      }

      return await this.monitorVideo(response, config.sceneId, material);
    } finally {
      this.runtimeMaterialService.releaseRuntimeMaterial(material);
    }
  }

  private async generateReferenceToVideo(request: GenerationProviderRequest): Promise<GenerationProviderResult> {
    const material = await this.runtimeMaterial(request, true);
    try {
      const config = this.videoConfig(request, 'REFERENCE_TO_VIDEO');
      const referenceImages = await this.resolveReferenceImages(this.referenceImages(request), material);
      if (referenceImages.length === 0) {
        throw { errorCode: 'INVALID_INPUT', message: 'referenceImages is required' };
      }
      if (referenceImages.length > 3) {
        throw { errorCode: 'INVALID_INPUT', message: 'referenceImages supports at most 3 assets' };
      }

      const endpoint = this.configValue('LANGFLOW_VEO_R2V_ENDPOINT', 'video:batchAsyncGenerateVideoReferenceImages');
      const parameters = this.record(request.input.parameters) ?? {};

      const submitReferenceVideo = (resolvedReferenceImages: UploadedImage[]) =>
        this.withRuntimeInvalidation(material, () => this.postJson<Record<string, unknown>>(
          `${this.apiBase()}/${endpoint}`,
          {
            mediaGenerationContext: {
              batchId: request.jobCode,
              audioFailurePreference: 'BLOCK_SILENCED_VIDEOS',
            },
            clientContext: {
              projectId: this.imageToVideoProjectId(),
              tool: 'PINHOLE',
              userPaygateTier: this.paygateTier(material),
              sessionId: `;${Date.now()}`,
              recaptchaContext: {
                token: material.captchaToken,
                applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
              },
            },
            requests: [
              {
                aspectRatio: config.aspectRatio,
                metadata: {},
                seed: config.seed,
                referenceImages: resolvedReferenceImages.map((image) => ({
                  mediaId: image.mediaId,
                  imageUsageType: 'IMAGE_USAGE_TYPE_ASSET',
                })),
                textInput: {
                  structuredPrompt: {
                    parts: [{ text: this.requiredString(request.input.prompt, 'prompt') }],
                  },
                },
                videoModelKey: config.model,
                ...this.publicParameters(parameters),
              },
            ],
            useV2ModelConfig: true,
          },
          this.runtimeHeaders(material),
        ));

      let response: Record<string, unknown>;
      try {
        response = await submitReferenceVideo(referenceImages);
      } catch (error) {
        const fallbackImages = await this.fallbackUploadedReferenceImages(error, referenceImages, material);
        if (!fallbackImages) {
          throw error;
        }
        response = await submitReferenceVideo(fallbackImages);
      }

      return await this.monitorVideo(response, config.sceneId, material);
    } finally {
      this.runtimeMaterialService.releaseRuntimeMaterial(material);
    }
  }

  private async uploadImage(
    imageUrl: string,
    material: RuntimeMaterial,
  ): Promise<UploadedImage> {
    const base64Data = await this.readImageBase64(imageUrl);
    const response = await this.withRuntimeInvalidation(material, () => (
      this.postJson<Record<string, unknown>>(
        `${this.apiBase()}/flow/uploadImage`,
        {
          clientContext: {
            projectId: this.imageProjectId(),
            sessionId: `;${Date.now()}`,
            tool: 'PINHOLE',
          },
          imageBytes: base64Data,
        },
        this.runtimeHeaders(material),
      )
    ));

    const mediaId = this.findMediaId(response);
    if (!mediaId) {
      throw { errorCode: 'PROVIDER_FATAL_ERROR', message: 'Google Flow uploadImage returned no mediaId' };
    }

    return {
      mediaId,
      media: this.record(response.media),
    };
  }

  private async resolveReferenceImages(
    referenceImages: ReferenceImageInput[],
    material: RuntimeMaterial,
  ): Promise<UploadedImage[]> {
    const uploaded: UploadedImage[] = [];
    for (const referenceImage of referenceImages) {
      if (referenceImage.mediaId) {
        uploaded.push({
          mediaId: referenceImage.mediaId,
          media: null,
          cropCoordinates: referenceImage.cropCoordinates,
          directMediaId: true,
          source: referenceImage,
        });
        continue;
      }

      if (!referenceImage.url) {
        throw {
          errorCode: 'INVALID_INPUT',
          message: 'Reference image requires mediaId/providerMediaId or mediaUrl/url.',
        };
      }

      uploaded.push({
        ...(await this.uploadImage(referenceImage.url, material)),
        cropCoordinates: referenceImage.cropCoordinates,
        directMediaId: false,
        source: referenceImage,
      });
    }

    return uploaded;
  }

  private async fallbackUploadedReferenceImages(
    error: unknown,
    imageInputs: UploadedImage[],
    material: RuntimeMaterial,
  ): Promise<UploadedImage[] | null> {
    if (!this.isReferenceMediaFailure(error)) {
      return null;
    }

    let usedFallback = false;
    const fallbackInputs: UploadedImage[] = [];
    for (const imageInput of imageInputs) {
      const fallbackUrl = imageInput.directMediaId ? imageInput.source?.url : null;
      if (!fallbackUrl) {
        fallbackInputs.push(imageInput);
        continue;
      }

      fallbackInputs.push({
        ...(await this.uploadImage(fallbackUrl, material)),
        cropCoordinates: imageInput.cropCoordinates ?? imageInput.source?.cropCoordinates ?? null,
        directMediaId: false,
        source: imageInput.source,
      });
      usedFallback = true;
    }

    return usedFallback ? fallbackInputs : null;
  }

  private async resolveSingleImageReference(
    value: unknown,
    material: RuntimeMaterial,
    fieldName: string,
  ): Promise<UploadedImage> {
    const referenceImage = this.normalizeReferenceImage(value);
    if (!referenceImage) {
      throw { errorCode: 'INVALID_INPUT', message: `${fieldName} is required` };
    }

    return (await this.resolveReferenceImages([referenceImage], material))[0];
  }

  private isReferenceMediaFailure(error: unknown): boolean {
    const record = this.record(error);
    const errorCode = this.string(record?.errorCode);
    const message = this.string(record?.message)?.toLowerCase() ?? '';
    if (errorCode !== 'PROVIDER_FATAL_ERROR') {
      return false;
    }

    return (
      message.includes('image_input') ||
      message.includes('image input') ||
      message.includes('image_inputs') ||
      message.includes('input image') ||
      message.includes('media not found') ||
      message.includes('requested entity was not found') ||
      message.includes('media id') ||
      message.includes('invalid argument') ||
      message.includes('cannot find field') ||
      message.includes('unknown name')
    );
  }

  private referenceMatchesRuntime(referenceImage: ReferenceImageInput, material: RuntimeMaterial): boolean {
    if (referenceImage.runtimeSourceKey && referenceImage.runtimeSourceKey === material.runtimeSourceKey) {
      return true;
    }

    if (referenceImage.browserId && referenceImage.browserId === material.browserId) {
      return true;
    }

    const referenceEmail = referenceImage.runtimePrincipalEmail?.trim().toLowerCase();
    const materialEmail = material.resolvedEmail?.trim().toLowerCase();
    return Boolean(referenceEmail && materialEmail && referenceEmail === materialEmail);
  }

  private startImagePayload(image: UploadedImage): Record<string, unknown> {
    return {
      mediaId: image.mediaId,
      ...(image.cropCoordinates ? { cropCoordinates: image.cropCoordinates } : {}),
    };
  }

  private async monitorVideo(
    initialResponse: Record<string, unknown>,
    fallbackSceneId: string,
    material: RuntimeMaterial,
  ): Promise<GenerationProviderResult> {
    const pending = this.extractPendingOperation(initialResponse, fallbackSceneId);
    if (!pending) {
      throw { errorCode: 'PROVIDER_FATAL_ERROR', message: 'Google Flow returned no pending video operation' };
    }

    const startedAt = Date.now();
    let current = pending;
    let intervalMs = this.positiveInteger('LANGFLOW_VEO_POLL_INTERVAL_MS', 10_000);
    while (Date.now() - startedAt <= this.positiveInteger('LANGFLOW_VEO_MAX_POLL_MS', 600_000)) {
      const response = await this.withRuntimeInvalidation(material, () => this.postJson<Record<string, unknown>>(
        `${this.apiBase()}/video:batchCheckAsyncVideoGenerationStatus`,
        this.statusPayload(current),
        this.runtimeHeaders(material, current.pollKind === 'generationIds'),
      ));

      const videoUrl = this.extractVideoUrl(response);
      const status = this.extractOperationStatus(response) ?? current.status;
      if (this.isSuccessStatus(status) && videoUrl) {
        return {
          mediaUrl: videoUrl,
          providerRequestId: current.operationName,
          providerOperationName: current.operationName,
          providerMediaId: this.extractGenerationId(response),
          runtime: this.runtimeDescriptor(material),
          raw: response,
        };
      }
      if (this.isFailureStatus(status)) {
        throw { errorCode: 'PROVIDER_TEMPORARY_ERROR', message: this.extractProviderMessage(response) };
      }

      current = {
        ...current,
        status,
      };
      await this.sleep(intervalMs);
      intervalMs = Math.min(intervalMs + 5000, 60_000);
    }

    throw { errorCode: 'PROVIDER_TEMPORARY_ERROR', message: 'Timed out waiting for Google Flow video operation' };
  }

  private statusPayload(current: PendingOperation): Record<string, unknown> {
    if (current.pollKind === 'generationIds') {
      return {
        generationIds: [current.operationName],
      };
    }

    return {
      operations: [
        {
          operation: { name: current.operationName },
          sceneId: current.sceneId,
          status: current.status,
        },
      ],
    };
  }

  private runtimeMaterial(request: GenerationProviderRequest, needsCaptcha: boolean): Promise<RuntimeMaterial> {
    return this.runtimeMaterialService.getRuntimeMaterial({
      accountCode: request.operationCode,
      ownerUserId: request.ownerUserId,
      operationCode: request.operationCode,
      runtimePrincipalValue: this.optionalString(request.input.runtimePrincipalEmail),
      needsCaptcha,
      timeoutMs: this.positiveInteger('LANGFLOW_VEO_CAPTCHA_TIMEOUT_MS', 30_000),
    });
  }

  private runtimeDescriptor(material: RuntimeMaterial) {
    return {
      runtimeSourceKey: material.runtimeSourceKey,
      browserId: material.browserId,
      runtimePrincipalEmail: material.resolvedEmail,
    };
  }

  private paygateTier(material: RuntimeMaterial): string {
    const normalized = material.userPaygateTier?.trim().toUpperCase().replace(/[\s-]+/g, '_');
    if (!normalized) {
      return DEFAULT_PAYGATE_TIER;
    }

    return normalized.startsWith('PAYGATE_TIER_') ? normalized : `PAYGATE_${normalized}`;
  }

  private async withRuntimeInvalidation<T>(material: RuntimeMaterial, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      const errorCode = this.errorCode(error);
      if (errorCode === 'FLOW_VEO_CAPTCHA_REJECTED') {
        this.runtimeMaterialService.invalidate({
          runtimeSourceKey: material.runtimeSourceKey,
          browserId: material.browserId,
          reason: 'provider rejected captcha/runtime material',
        });
      }
      if (errorCode === 'RATE_LIMITED') {
        this.runtimeMaterialService.invalidate({
          runtimeSourceKey: material.runtimeSourceKey,
          browserId: material.browserId,
          reason: 'provider rate limited this Flow runtime',
          cooldownMs: this.positiveInteger('LANGFLOW_VEO_RATE_LIMIT_COOLDOWN_MS', 300_000),
        });
      }

      throw error;
    }
  }

  private async postJson<T>(url: string, body: Record<string, unknown>, headers: Headers): Promise<T> {
    const abortController = new AbortController();
    const timeout = setTimeout(() => abortController.abort(), this.positiveInteger('LANGFLOW_VEO_GOOGLE_TIMEOUT_MS', 60_000));
    let response: Response;
    let responseText = '';

    try {
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: abortController.signal,
      });
      responseText = await response.text();
    } catch (error) {
      this.logGoogleError('Google Flow request failed before response', {
        url,
        request: {
          headers: this.headersToRecord(headers),
          body,
        },
        error: this.serializeError(error),
      });
      throw {
        errorCode: 'PROVIDER_TEMPORARY_ERROR',
        message: error instanceof Error ? error.message : 'Google Flow request failed',
      };
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      this.logGoogleError('Google Flow HTTP error', {
        url,
        status: response.status,
        statusText: response.statusText,
        request: {
          headers: this.headersToRecord(headers),
          body,
        },
        response: {
          headers: this.headersToRecord(response.headers),
          body: responseText,
        },
      });
      throw this.mapGoogleError(response.status, responseText);
    }

    try {
      return JSON.parse(responseText || '{}') as T;
    } catch (error) {
      this.logGoogleError('Google Flow response JSON parse error', {
        url,
        request: {
          headers: this.headersToRecord(headers),
          body,
        },
        response: {
          status: response.status,
          statusText: response.statusText,
          headers: this.headersToRecord(response.headers),
          body: responseText,
        },
        error: this.serializeError(error),
      });
      throw { errorCode: 'PROVIDER_FATAL_ERROR', message: 'Google Flow response is not JSON' };
    }
  }

  private logGoogleError(message: string, context: Record<string, unknown>): void {
    this.logger.error(message, JSON.stringify(this.redactSecrets(context), null, 2));
  }

  private headersToRecord(headers: Headers): Record<string, string> {
    const output: Record<string, string> = {};
    headers.forEach((value, key) => {
      output[key] = value;
    });
    return output;
  }

  private serializeError(error: unknown): unknown {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return error;
  }

  private redactSecrets(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redactSecrets(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    const output: Record<string, unknown> = {};
    for (const [key, nestedValue] of Object.entries(value)) {
      output[key] = this.isSensitiveKey(key) ? '[REDACTED]' : this.redactSecrets(nestedValue);
    }
    return output;
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase().replace(/[_-]/g, '');
    return [
      'authorization',
      'cookie',
      'accesstoken',
      'captchatoken',
      'recaptchatoken',
      'devicetoken',
      'token',
    ].includes(normalized);
  }

  private runtimeHeaders(material: RuntimeMaterial, includeCookie = true): Headers {
    const headers = new Headers({
      accept: '*/*',
      'accept-language': 'en-US,en;q=0.9,vi;q=0.8',
      authorization: `Bearer ${material.accessToken}`,
      'content-type': 'text/plain;charset=UTF-8',
      origin: 'https://labs.google',
      referer: 'https://labs.google/',
      'user-agent': material.userAgent ?? DEFAULT_USER_AGENT,
      'x-browser-validation': X_BROWSER_VALIDATION_DEFAULT,
      'x-client-data': X_CLIENT_DATA_DEFAULT,
      'x-goog-api-format-version': '2',
      'x-goog-request-params': 'alt=json',
    });

    for (const [key, value] of Object.entries(material.headers ?? {})) {
      if (typeof value === 'string' && value.trim()) {
        headers.set(key, value.trim());
      }
    }
    if (includeCookie) {
      headers.set('cookie', material.cookieValue);
    }

    return headers;
  }

  private mapGoogleError(status: number, responseText: string) {
    const message = this.extractResponseMessage(responseText);
    const normalized = message.toLowerCase();
    const reasons = this.extractResponseReasons(responseText);
    const normalizedReasons = reasons.map((reason) => reason.toLowerCase());
    if (
      status === 403 &&
      (normalizedReasons.includes('public_error_unusual_activity') ||
        normalized.includes('public_error_unusual_activity') ||
        normalized.includes('unusual activity'))
    ) {
      return {
        errorCode: 'RATE_LIMITED',
        message: this.messageWithReasons(message, reasons),
      };
    }
    if (status === 403 && (normalized.includes('captcha') || normalized.includes('recaptcha'))) {
      return { errorCode: 'FLOW_VEO_CAPTCHA_REJECTED', message };
    }
    if (status === 401 || normalized.includes('cookie')) {
      return { errorCode: 'COOKIE_INVALID', message };
    }
    if (status === 429 || normalized.includes('quota') || normalized.includes('rate') || normalized.includes('high_traffic')) {
      return { errorCode: 'RATE_LIMITED', message };
    }
    if (status >= 500 || status === 504) {
      return { errorCode: 'PROVIDER_TEMPORARY_ERROR', message };
    }

    return { errorCode: 'PROVIDER_FATAL_ERROR', message };
  }

  private extractResponseReasons(responseText: string): string[] {
    try {
      const payload = JSON.parse(responseText) as Record<string, unknown>;
      const error = this.record(payload.error);
      const details = Array.isArray(error?.details) ? error.details : [];
      return details
        .map((detail) => this.string(this.record(detail)?.reason))
        .filter((reason): reason is string => Boolean(reason));
    } catch {
      return [];
    }
  }

  private messageWithReasons(message: string, reasons: string[]): string {
    return reasons.length > 0 ? `${message} (${reasons.join(', ')})` : message;
  }

  private async readImageBase64(imageUrl: string): Promise<string> {
    if (imageUrl.startsWith('data:')) {
      const [, data] = imageUrl.split(',', 2);
      if (data) {
        return data;
      }
    }

    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new BadGatewayException({ errorCode: 'PROVIDER_FATAL_ERROR', message: 'Image URL could not be downloaded' });
    }

    return Buffer.from(await response.arrayBuffer()).toString('base64');
  }

  private resolveImageModel(request: GenerationProviderRequest): string {
    const parameters = this.record(request.input.parameters);
    const raw = this.optionalString(request.input.imageModel)
      ?? this.optionalString(request.input.model)
      ?? this.optionalString(parameters?.imageModel)
      ?? this.optionalString(parameters?.model);
    if (!raw) {
      return this.configValue('LANGFLOW_VEO_IMAGE_MODEL_DEFAULT', IMAGE_MODEL_DEFAULT);
    }

    const configured = IMAGE_MODEL_CONFIG[raw.trim()];
    return configured ? this.configValue(configured.envKey, configured.fallback) : raw;
  }


  private publicParameters(parameters: Record<string, unknown>): Record<string, unknown> {
    const reserved = new Set([
      'duration',
      'durationSeconds',
      'endpointPreset',
      'endImage',
      'endImageUrl',
      'imageModel',
      'model',
      'modelTier',
      'projectId',
      'providerPreset',
      'quality',
      'sessionId',
      'startImage',
      'startImageUrl',
    ]);
    return Object.fromEntries(Object.entries(parameters).filter(([key]) => !reserved.has(key)));
  }

  private videoConfig(
    request: GenerationProviderRequest,
    operationCode: VideoOperation,
    hasEndImage = false,
  ) {
    const aspectRatio = this.resolveVideoAspectRatio(request.input.aspectRatio);
    const isPortrait = aspectRatio === 'VIDEO_ASPECT_RATIO_PORTRAIT';
    return {
      aspectRatio,
      model: this.resolveVideoModelForRequest(request, operationCode, isPortrait, hasEndImage),
      projectId: this.configValue(
        this.videoProjectIdEnvKey(operationCode, isPortrait),
        this.videoProjectIdFallback(operationCode, isPortrait),
      ),
      sceneId: this.configValue(
        isPortrait ? 'LANGFLOW_VEO_PORTRAIT_SCENE_ID' : 'LANGFLOW_VEO_LANDSCAPE_SCENE_ID',
        isPortrait ? PORTRAIT_SCENE_ID_DEFAULT : LANDSCAPE_SCENE_ID_DEFAULT,
      ),
      seed: this.resolveSeed(request.input.seed),
    };
  }

  private resolveVideoModel(operationCode: VideoOperation, isPortrait: boolean): string {
    if (operationCode === 'TEXT_TO_VIDEO') {
      return this.configValue(
        isPortrait ? 'LANGFLOW_VEO_MODEL_T2V_PORTRAIT' : 'LANGFLOW_VEO_MODEL_T2V_LANDSCAPE',
        isPortrait ? 'veo_3_1_t2v_fast_portrait_ultra' : 'veo_3_1_t2v_fast_ultra',
      );
    }
    if (operationCode === 'REFERENCE_TO_VIDEO') {
      return this.configValue(
        isPortrait ? 'LANGFLOW_VEO_MODEL_R2V_PORTRAIT' : 'LANGFLOW_VEO_MODEL_R2V_LANDSCAPE',
        isPortrait ? 'veo_3_1_r2v_fast_portrait' : 'veo_3_1_r2v_fast_landscape',
      );
    }

    return this.configValue(
      isPortrait ? 'LANGFLOW_VEO_MODEL_I2V_PORTRAIT' : 'LANGFLOW_VEO_MODEL_I2V_LANDSCAPE',
      isPortrait ? 'veo_3_1_i2v_s_fast_portrait' : 'veo_3_1_i2v_s_fast_ultra_relaxed',
    );
  }

  private videoProjectIdEnvKey(operationCode: VideoOperation, isPortrait: boolean): string {
    if (operationCode === 'TEXT_TO_VIDEO') {
      return isPortrait ? 'LANGFLOW_VEO_T2V_PORTRAIT_PROJECT_ID' : 'LANGFLOW_VEO_T2V_LANDSCAPE_PROJECT_ID';
    }

    return isPortrait ? 'LANGFLOW_VEO_PORTRAIT_PROJECT_ID' : 'LANGFLOW_VEO_LANDSCAPE_PROJECT_ID';
  }

  private videoProjectIdFallback(operationCode: VideoOperation, isPortrait: boolean): string {
    if (operationCode === 'TEXT_TO_VIDEO') {
      return TEXT_TO_VIDEO_PROJECT_ID_DEFAULT;
    }

    return isPortrait ? PORTRAIT_PROJECT_ID_DEFAULT : LANDSCAPE_PROJECT_ID_DEFAULT;
  }

  private resolveVideoModelForRequest(
    request: GenerationProviderRequest,
    operationCode: VideoOperation,
    isPortrait: boolean,
    hasEndImage = false,
  ): string {
    const explicit = this.optionalString(request.input.model);
    if (explicit) {
      return this.resolveVideoDisplayModel(explicit, operationCode, isPortrait, hasEndImage) ?? explicit;
    }

    const tier = this.modelTier(request);
    if (!tier) {
      return this.resolveVideoModel(operationCode, isPortrait);
    }

    return this.resolveVideoTierModel(tier, operationCode, isPortrait, hasEndImage);
  }

  private resolveVideoTierModel(
    tier: VideoTier,
    operationCode: VideoOperation,
    isPortrait: boolean,
    hasEndImage = false,
  ): string {
    if (operationCode === 'IMAGE_TO_VIDEO' && hasEndImage && tier === 'lite') {
      return this.configValue('LANGFLOW_VEO_MODEL_I2V_INTERPOLATION_LITE', 'veo_3_1_interpolation_lite');
    }

    return this.configValue(
      this.videoTierModelEnvKey(tier, operationCode, isPortrait),
      this.videoTierModelFallback(tier, operationCode, isPortrait),
    );
  }

  private resolveVideoDisplayModel(
    raw: string,
    operationCode: VideoOperation,
    isPortrait: boolean,
    hasEndImage = false,
  ): string | null {
    const normalized = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (normalized === 'veo 3.1 - fast' || normalized === 'veo 3.1 fast') {
      return this.resolveVideoTierModel('fast', operationCode, isPortrait, hasEndImage);
    }
    if (normalized === 'veo 3.1 - quality' || normalized === 'veo 3.1 quality') {
      return this.resolveVideoTierModel('quality', operationCode, isPortrait, hasEndImage);
    }
    if (normalized === 'veo 3.1 - lite' || normalized === 'veo 3.1 lite') {
      return this.resolveVideoTierModel('lite', operationCode, isPortrait, hasEndImage);
    }
    return null;
  }

  private videoOperationPrefix(operationCode: VideoOperation): string {
    if (operationCode === 'TEXT_TO_VIDEO') {
      return 't2v';
    }
    return operationCode === 'REFERENCE_TO_VIDEO' ? 'r2v' : 'i2v_s';
  }

  private videoOperationEnvPrefix(operationCode: VideoOperation): string {
    if (operationCode === 'TEXT_TO_VIDEO') {
      return 'T2V';
    }
    return operationCode === 'REFERENCE_TO_VIDEO' ? 'R2V' : 'I2V';
  }

  private videoTierModelEnvKey(tier: VideoTier, operationCode: VideoOperation, isPortrait: boolean): string {
    const operation = this.videoOperationEnvPrefix(operationCode);
    const tierSuffix = VIDEO_TIER_ENV_SUFFIX[tier];
    const orientation = isPortrait ? 'PORTRAIT' : 'LANDSCAPE';
    return `LANGFLOW_VEO_MODEL_${operation}_${tierSuffix}_${orientation}`;
  }

  private videoTierModelFallback(tier: VideoTier, operationCode: VideoOperation, isPortrait: boolean): string {
    const orientation = isPortrait ? 'portrait' : 'landscape';
    const operationPrefix = this.videoOperationPrefix(operationCode);
    if (tier === 'quality') {
      return `veo_3_1_${operationPrefix}_${orientation}`;
    }
    if (tier === 'lite') {
      return `veo_3_1_${operationPrefix}_lite_${orientation}`;
    }
    if (tier === 'lite-lower-priority') {
      return `veo_3_1_${operationPrefix}_lite_${orientation}_low_priority`;
    }
    if (tier === 'fast-lower-priority') {
      return operationCode === 'TEXT_TO_VIDEO'
        ? (isPortrait ? 'veo_3_1_t2v_fast_portrait_ultra_relaxed' : 'veo_3_1_t2v_fast_ultra_relaxed')
        : this.videoFastModelFallback(operationCode, isPortrait);
    }

    return operationCode === 'TEXT_TO_VIDEO'
      ? (isPortrait ? 'veo_3_1_t2v_fast_portrait_ultra' : 'veo_3_1_t2v_fast_ultra')
      : this.videoFastModelFallback(operationCode, isPortrait);
  }

  private resolveVideoFastModel(operationCode: VideoOperation, isPortrait: boolean): string {
    return this.configValue(
      this.videoTierModelEnvKey('fast', operationCode, isPortrait),
      this.videoFastModelFallback(operationCode, isPortrait),
    );
  }

  private videoFastModelFallback(operationCode: VideoOperation, isPortrait: boolean): string {
    if (operationCode === 'REFERENCE_TO_VIDEO') {
      return isPortrait ? 'veo_3_1_r2v_fast_portrait' : 'veo_3_1_r2v_fast_landscape';
    }

    return isPortrait ? 'veo_3_1_i2v_s_fast_portrait' : 'veo_3_1_i2v_s_fast_ultra_relaxed';
  }

  private modelTier(request: GenerationProviderRequest): VideoTier | null {
    const parameters = this.record(request.input.parameters);
    const raw = this.optionalString(request.input.modelTier) ?? this.optionalString(parameters?.modelTier);
    if (!raw) {
      return null;
    }

    const normalized = raw.toLowerCase().replace(/_/g, '-');
    return this.isVideoTier(normalized)
      ? normalized
      : null;
  }

  private isVideoTier(value: string): value is VideoTier {
    return ['quality', 'fast', 'lite', 'fast-lower-priority', 'lite-lower-priority'].includes(value);
  }

  private resolveVideoAspectRatio(raw: unknown): VideoAspectRatio {
    return raw === '9:16' || raw === 'PORTRAIT' || raw === 'VIDEO_ASPECT_RATIO_PORTRAIT'
      ? 'VIDEO_ASPECT_RATIO_PORTRAIT'
      : 'VIDEO_ASPECT_RATIO_LANDSCAPE';
  }

  private resolveImageAspectRatio(raw: unknown): ImageAspectRatio {
    return raw === '9:16' || raw === 'PORTRAIT' || raw === 'IMAGE_ASPECT_RATIO_PORTRAIT'
      ? 'IMAGE_ASPECT_RATIO_PORTRAIT'
      : 'IMAGE_ASPECT_RATIO_LANDSCAPE';
  }

  private resolveSeed(raw: unknown): number {
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : Math.floor(Math.random() * 100_000);
  }

  private extractPendingOperation(payload: Record<string, unknown>, fallbackSceneId: string): PendingOperation | null {
    const operation = this.firstOperation(payload);
    const operationRecord = this.record(operation?.operation);
    const operationName = this.string(operationRecord?.name);
    const status = this.string(operation?.status) ?? this.string(operationRecord?.status);
    if (operationName && status) {
      return {
        operationName,
        sceneId: this.string(operation?.sceneId) ?? fallbackSceneId,
        status,
        pollKind: 'operations',
      };
    }

    const generation = this.firstMedia(payload);
    const generationName = this.string(generation?.name)
      ?? this.string(generation?.mediaId)
      ?? this.string(generation?.generationId)
      ?? this.string(payload.generationId)
      ?? this.string(payload.name)
      ?? this.string(payload.operationName);
    if (!generationName) {
      return null;
    }

    return {
      operationName: generationName,
      sceneId: this.string(generation?.sceneId) ?? '',
      status: this.string(generation?.status)
        ?? this.string(this.record(this.record(generation?.mediaMetadata)?.mediaStatus)?.mediaGenerationStatus)
        ?? this.string(generation?.state)
        ?? 'RUNNING',
      pollKind: 'operations',
    };
  }

  private extractOperationName(payload: Record<string, unknown>): string | null {
    const operation = this.firstOperation(payload);
    return this.string(this.record(operation?.operation)?.name) ?? this.extractGenerationId(payload);
  }

  private extractOperationStatus(payload: Record<string, unknown>): string | null {
    const operation = this.firstOperation(payload);
    const media = this.firstMedia(payload);
    return this.string(operation?.status)
      ?? this.string(this.record(operation?.operation)?.status)
      ?? this.string(media?.status)
      ?? this.string(media?.state)
      ?? null;
  }

  private extractVideoUrl(payload: Record<string, unknown>): string | null {
    const operation = this.firstOperation(payload);
    const operationRecord = this.record(operation?.operation);
    const response = this.record(operationRecord?.response);
    const responseVideo = this.record(response?.video);
    const metadata = this.record(operationRecord?.metadata);
    const metadataVideo = this.record(metadata?.video);
    const media = this.firstMedia(payload);
    const mediaVideo = this.record(media?.video);
    return this.string(responseVideo?.videoUrl)
      ?? this.string(responseVideo?.fifeUrl)
      ?? this.string(metadataVideo?.videoUrl)
      ?? this.string(metadataVideo?.fifeUrl)
      ?? this.string(mediaVideo?.videoUrl)
      ?? this.string(mediaVideo?.fifeUrl)
      ?? this.string(mediaVideo?.url)
      ?? this.string(media?.videoUrl)
      ?? this.string(media?.fifeUrl)
      ?? this.string(media?.url)
      ?? this.string(media?.downloadUrl)
      ?? null;
  }

  private extractImageUrl(payload: Record<string, unknown>): string | null {
    const operation = this.firstOperation(payload);
    const operationRecord = this.record(operation?.operation);
    const response = this.record(operationRecord?.response);
    const images = Array.isArray(response?.images) ? response.images : [];
    const firstImage = this.record(images[0]);
    const media = this.firstMedia(payload);
    const mediaImage = this.record(media?.image);
    const generatedImage = this.record(mediaImage?.generatedImage);
    const generatedImages = Array.isArray(payload.generatedImages) ? payload.generatedImages : [];
    const firstGeneratedImage = this.record(generatedImages[0]);
    return this.string(firstImage?.imageUrl)
      ?? this.string(firstImage?.fifeUrl)
      ?? this.string(firstImage?.url)
      ?? this.string(generatedImage?.imageUrl)
      ?? this.string(generatedImage?.fifeUrl)
      ?? this.string(generatedImage?.url)
      ?? this.imageDataUrl(this.string(generatedImage?.encodedImage))
      ?? this.string(firstGeneratedImage?.imageUrl)
      ?? this.string(firstGeneratedImage?.fifeUrl)
      ?? this.string(firstGeneratedImage?.url)
      ?? this.imageDataUrl(this.string(firstGeneratedImage?.encodedImage))
      ?? this.string(media?.imageUrl)
      ?? this.string(media?.fifeUrl)
      ?? this.string(media?.url)
      ?? null;
  }

  private imageDataUrl(encodedImage: string | null): string | null {
    return encodedImage ? `data:image/png;base64,${encodedImage}` : null;
  }

  private extractImageMediaId(payload: Record<string, unknown>): string | null {
    const media = this.firstMedia(payload);
    const mediaImage = this.record(media?.image);
    const generatedImage = this.record(mediaImage?.generatedImage);
    return this.string(generatedImage?.mediaId)
      ?? this.string(media?.mediaId)
      ?? this.string(media?.name)
      ?? this.extractGenerationId(payload);
  }

  private findMediaId(payload: Record<string, unknown>): string | null {
    const media = this.record(payload.media) ?? this.firstMedia(payload);
    return this.string(media?.mediaId) ?? this.string(media?.id) ?? this.findUuid(payload);
  }

  private findUuid(value: unknown): string | null {
    if (!value || typeof value !== 'object') {
      return null;
    }
    for (const nested of Object.values(value as Record<string, unknown>)) {
      if (typeof nested === 'string' && /^[0-9a-f-]{36}$/i.test(nested)) {
        return nested;
      }
      const found = this.findUuid(nested);
      if (found) {
        return found;
      }
    }
    return null;
  }

  private firstOperation(payload: Record<string, unknown>): Record<string, unknown> | null {
    const operations = Array.isArray(payload.operations) ? payload.operations : [];
    return this.record(operations[0]);
  }

  private firstMedia(payload: Record<string, unknown>): Record<string, unknown> | null {
    const media = Array.isArray(payload.media) ? payload.media : [];
    return this.record(media[0]);
  }

  private extractGenerationId(payload: Record<string, unknown>): string | null {
    const media = this.firstMedia(payload);
    return this.string(media?.name)
      ?? this.string(media?.mediaId)
      ?? this.string(media?.generationId)
      ?? this.string(payload.generationId)
      ?? this.string(payload.name)
      ?? this.string(payload.operationName)
      ?? null;
  }

  private extractProviderMessage(payload: Record<string, unknown>): string {
    const operation = this.firstOperation(payload);
    const operationRecord = this.record(operation?.operation);
    const error = this.record(operationRecord?.error) ?? this.record(operation?.error);
    return this.string(error?.message) ?? 'Google Flow generation failed';
  }

  private extractResponseMessage(responseText: string): string {
    try {
      const payload = JSON.parse(responseText) as Record<string, unknown>;
      const error = this.record(payload.error);
      return this.string(error?.message) ?? this.string(payload.message) ?? responseText;
    } catch {
      return responseText || 'Google Flow request failed';
    }
  }

  private isSuccessStatus(status: string): boolean {
    return [
      'COMPLETED',
      'DONE',
      'MEDIA_GENERATION_STATUS_COMPLETED',
      'MEDIA_GENERATION_STATUS_SUCCESSFUL',
      'SUCCESS',
      'SUCCEEDED',
    ].includes(status.toUpperCase());
  }

  private isFailureStatus(status: string): boolean {
    return [
      'CANCELLED',
      'ERROR',
      'FAILED',
      'FATAL',
      'MEDIA_GENERATION_STATUS_FAILED',
    ].includes(status.toUpperCase());
  }

  private requiredString(value: unknown, field: string): string {
    if (typeof value === 'string' && value.trim()) {
      return value;
    }

    throw { errorCode: 'INVALID_INPUT', message: `${field} is required` };
  }

  private optionalString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value : null;
  }

  private referenceImages(request: GenerationProviderRequest): ReferenceImageInput[] {
    if (!Array.isArray(request.input.referenceImages)) {
      return [];
    }

    return request.input.referenceImages
      .map((value) => this.normalizeReferenceImage(value))
      .filter((value): value is ReferenceImageInput => Boolean(value));
  }

  private imageToVideoEndImageInput(request: GenerationProviderRequest): unknown {
    const direct = request.input.endImageUrl ?? request.input.endImage;
    if (direct) {
      return direct;
    }

    return this.referenceImages(request)[1] ?? null;
  }

  private normalizeReferenceImage(value: unknown): ReferenceImageInput | null {
    if (typeof value === 'string') {
      const url = value.trim();
      return url ? {
        url,
        mediaId: null,
        cropCoordinates: null,
        runtimeSourceKey: null,
        runtimePrincipalEmail: null,
        browserId: null,
      } : null;
    }

    const record = this.record(value);
    if (!record) {
      return null;
    }

    const output = this.record(record.output);
    const runtime = this.record(record.runtime) ?? this.record(output?.runtime);
    const url = this.optionalString(record.url)
      ?? this.optionalString(record.mediaUrl)
      ?? this.optionalString(record.imageUrl)
      ?? this.optionalString(record.fifeUrl)
      ?? this.optionalString(output?.mediaUrl);
    const mediaId = this.optionalString(record.mediaId)
      ?? this.optionalString(record.providerMediaId)
      ?? this.optionalString(record.providerRequestId)
      ?? this.optionalString(output?.providerMediaId)
      ?? this.optionalString(output?.providerRequestId);
    const cropCoordinates = this.cropCoordinates(record.cropCoordinates)
      ?? this.cropCoordinates(output?.cropCoordinates);
    const runtimeSourceKey = this.optionalString(record.runtimeSourceKey)
      ?? this.optionalString(runtime?.runtimeSourceKey)
      ?? this.optionalString(output?.runtimeSourceKey);
    const runtimePrincipalEmail = this.optionalString(record.runtimePrincipalEmail)
      ?? this.optionalString(record.principalEmail)
      ?? this.optionalString(record.resolvedEmail)
      ?? this.optionalString(record.loggedInEmail)
      ?? this.optionalString(runtime?.principalEmail)
      ?? this.optionalString(runtime?.runtimePrincipalEmail)
      ?? this.optionalString(runtime?.resolvedEmail)
      ?? this.optionalString(output?.runtimePrincipalEmail);
    const browserId = this.optionalString(record.browserId)
      ?? this.optionalString(runtime?.browserId)
      ?? this.optionalString(output?.browserId);

    if (!url && !mediaId) {
      return null;
    }

    return {
      url,
      mediaId,
      cropCoordinates,
      runtimeSourceKey,
      runtimePrincipalEmail,
      browserId,
    };
  }

  private cropCoordinates(value: unknown): CropCoordinates | null {
    const record = this.record(value);
    const top = this.finiteNumber(record?.top);
    const left = this.finiteNumber(record?.left);
    const bottom = this.finiteNumber(record?.bottom);
    const right = this.finiteNumber(record?.right);
    return top === null || left === null || bottom === null || right === null
      ? null
      : { top, left, bottom, right };
  }

  private finiteNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private string(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value : null;
  }

  private record(value: unknown): Record<string, unknown> | null {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  }

  private errorCode(error: unknown): string | null {
    return this.record(error)?.errorCode as string ?? null;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private apiBase(): string {
    return this.configValue('LANGFLOW_VEO_GOOGLE_API_BASE', API_BASE_DEFAULT).replace(/\/+$/, '');
  }

  private imageProjectId(): string {
    return this.configValue('LANGFLOW_VEO_IMAGE_PROJECT_ID', IMAGE_PROJECT_ID_DEFAULT);
  }

  private imageToVideoProjectId(): string {
    return this.configValue('LANGFLOW_VEO_I2V_PROJECT_ID', this.imageProjectId());
  }

  private positiveInteger(key: string, fallback: number): number {
    const value = Number(this.configService.get<string>(key));
    return Number.isInteger(value) && value > 0 ? value : fallback;
  }

  private configValue(key: string, fallback: string): string {
    return this.configService.get<string>(key)?.trim() || fallback;
  }
}
