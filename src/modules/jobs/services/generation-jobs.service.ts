import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateVeo3NodeGenerationDto } from '../dto/create-veo3-node-generation.dto';
import { GENERATION_JOB_REPOSITORY } from '../jobs.tokens';
import { CreateImageGenerationDto } from '../dto/create-image-generation.dto';
import { CreateVideoGenerationDto } from '../dto/create-video-generation.dto';
import { GenerationJobRepository } from '../interfaces/generation-job.interface';
import { GenerationQueueService } from './generation-queue.service';
import { JobWaiterService } from './job-waiter.service';

const DEFAULT_WAIT_TIMEOUT_MS = 15 * 60_000;

@Injectable()
export class GenerationJobsService {
  constructor(
    @Inject(GENERATION_JOB_REPOSITORY)
    private readonly repository: GenerationJobRepository,
    private readonly generationQueueService: GenerationQueueService,
    private readonly jobWaiterService: JobWaiterService,
  ) {}

  async createImage(dto: CreateImageGenerationDto) {
    const job = await this.repository.create({
      ownerUserId: dto.ownerUserId,
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: dto.prompt,
        aspectRatio: dto.aspectRatio ?? '16:9',
        seed: dto.seed ?? null,
        runtimePrincipalEmail: dto.runtimePrincipalEmail ?? null,
      },
      idempotencyKey: dto.idempotencyKey ?? null,
      metadata: dto.metadata ?? {},
    });

    return this.kickAndMaybeWait(job.code, dto.wait, dto.timeoutMs);
  }

  async createVideo(dto: CreateVideoGenerationDto) {
    const job = await this.repository.create({
      ownerUserId: dto.ownerUserId,
      operationCode: dto.imageUrl ? 'VIDEO_IMAGE_TO_VIDEO' : 'VIDEO_TEXT_TO_VIDEO',
      input: {
        prompt: dto.prompt,
        imageUrl: dto.imageUrl ?? null,
        aspectRatio: dto.aspectRatio ?? '16:9',
        seed: dto.seed ?? null,
        runtimePrincipalEmail: dto.runtimePrincipalEmail ?? null,
      },
      idempotencyKey: dto.idempotencyKey ?? null,
      metadata: dto.metadata ?? {},
    });

    return this.kickAndMaybeWait(job.code, dto.wait, dto.timeoutMs);
  }

  async createVeo3Node(dto: CreateVeo3NodeGenerationDto) {
    const mode = dto.mode.toLowerCase();
    const referenceImages = dto.referenceImages ?? [];
    const commonInput = {
      prompt: dto.prompt,
      mode,
      model: dto.model ?? null,
      modelTier: dto.modelTier ? this.normalizeOption(dto.modelTier) : null,
      imageModel: dto.imageModel ?? null,
      aspectRatio: dto.aspectRatio ?? '16:9',
      durationSeconds: dto.durationSeconds ?? null,
      quality: dto.quality ?? null,
      seed: dto.seed ?? null,
      referenceImages,
      runtimePrincipalEmail: dto.runtimePrincipalEmail ?? null,
      parameters: dto.parameters ?? {},
    };

    if (mode === 'image') {
      const imageMode = this.normalizeOption(dto.imageMode ?? 'text-to-image');
      if (imageMode !== 'text-to-image' && imageMode !== 'reference-to-image') {
        throw new BadRequestException('UNSUPPORTED_IMAGE_MODE');
      }

      const job = await this.repository.create({
        ownerUserId: dto.ownerUserId,
        operationCode: 'IMAGE_TEXT_TO_IMAGE',
        input: {
          ...commonInput,
          imageMode,
        },
        idempotencyKey: dto.idempotencyKey ?? null,
        metadata: dto.metadata ?? {},
      });

      return this.kickAndMaybeWait(job.code, dto.wait, dto.timeoutMs);
    }

    if (mode === 'video') {
      const requestedVideoMode = this.normalizeVideoMode(
        dto.videoMode ?? (dto.imageUrl || referenceImages.length > 0 ? 'image-to-video' : 'text-to-video'),
      );
      if (
        requestedVideoMode !== 'text-to-video' &&
        requestedVideoMode !== 'image-to-video' &&
        requestedVideoMode !== 'reference-to-video'
      ) {
        throw new BadRequestException('UNSUPPORTED_VIDEO_MODE');
      }

      const imageUrl = dto.imageUrl ?? referenceImages[0] ?? null;
      const endImageUrl = referenceImages.length > 1 ? referenceImages[1] : null;
      if (requestedVideoMode === 'image-to-video' && !imageUrl) {
        throw new BadRequestException('IMAGE_TO_VIDEO_REQUIRES_REFERENCE_IMAGE');
      }
      if (requestedVideoMode === 'reference-to-video') {
        if (referenceImages.length === 0) {
          throw new BadRequestException('REFERENCE_TO_VIDEO_REQUIRES_REFERENCE_IMAGE');
        }
        if (referenceImages.length > 3) {
          throw new BadRequestException('REFERENCE_TO_VIDEO_MAX_THREE_IMAGES');
        }
      }

      const job = await this.repository.create({
        ownerUserId: dto.ownerUserId,
        operationCode: this.videoOperationCode(requestedVideoMode),
        input: {
          ...commonInput,
          videoMode: requestedVideoMode,
          ...(requestedVideoMode === 'image-to-video' ? {
            imageUrl,
            ...(endImageUrl ? { endImageUrl } : {}),
          } : {}),
        },
        idempotencyKey: dto.idempotencyKey ?? null,
        metadata: dto.metadata ?? {},
      });

      return this.kickAndMaybeWait(job.code, dto.wait, dto.timeoutMs);
    }

    throw new BadRequestException('UNSUPPORTED_VEO3_MODE');
  }

  async getJob(jobCode: string) {
    const job = await this.repository.findByCode(jobCode.toUpperCase());
    if (!job) {
      throw new NotFoundException('GENERATION_JOB_NOT_FOUND');
    }

    return job;
  }

  async waitForJob(jobCode: string, timeoutMs?: number) {
    this.generationQueueService.kick();
    try {
      return await this.jobWaiterService.waitForTerminal(jobCode.toUpperCase(), timeoutMs ?? DEFAULT_WAIT_TIMEOUT_MS);
    } catch (error) {
      if (error instanceof Error && error.message === 'JOB_WAIT_TIMEOUT') {
        return {
          ...(await this.getJob(jobCode)),
          waitTimedOut: true,
        };
      }

      throw error;
    }
  }

  private async kickAndMaybeWait(jobCode: string, wait = true, timeoutMs?: number) {
    this.generationQueueService.kick();
    if (wait === false) {
      return this.getJob(jobCode);
    }

    return this.waitForJob(jobCode, timeoutMs);
  }

  private normalizeOption(value: string): string {
    return value.toLowerCase().replace(/_/g, '-');
  }

  private normalizeVideoMode(value: string): string {
    const normalized = this.normalizeOption(value);
    return normalized === 'components-to-video' ? 'reference-to-video' : normalized;
  }

  private videoOperationCode(videoMode: string) {
    if (videoMode === 'image-to-video') {
      return 'VIDEO_IMAGE_TO_VIDEO' as const;
    }
    if (videoMode === 'reference-to-video') {
      return 'VIDEO_REFERENCE_TO_VIDEO' as const;
    }
    return 'VIDEO_TEXT_TO_VIDEO' as const;
  }
}
