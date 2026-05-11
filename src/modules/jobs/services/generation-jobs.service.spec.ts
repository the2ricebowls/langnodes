import { InMemoryGenerationJobRepository } from '../repositories/in-memory-generation-job.repository';
import { GenerationJobsService } from './generation-jobs.service';

describe('GenerationJobsService Veo 3 node contract', () => {
  it('maps image mode into a text-to-image job with node options preserved', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    const job = await service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'image',
      prompt: 'Create a product image',
      imageMode: 'text-to-image',
      model: 'veo-image-fast',
      aspectRatio: '9:16',
      seed: 123,
      referenceImages: ['https://example.com/ref.png'],
      parameters: { guidance: 7 },
      wait: false,
    });

    expect(job.operationCode).toBe('IMAGE_TEXT_TO_IMAGE');
    expect(job.input).toMatchObject({
      prompt: 'Create a product image',
      mode: 'image',
      imageMode: 'text-to-image',
      model: 'veo-image-fast',
      aspectRatio: '9:16',
      seed: 123,
      referenceImages: ['https://example.com/ref.png'],
      parameters: { guidance: 7 },
    });
  });

  it('maps video image-to-video mode into a video job using the first reference image', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    const job = await service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'video',
      prompt: 'Animate this frame',
      videoMode: 'image-to-video',
      model: 'veo_3_1_i2v_s_fast_ultra_relaxed',
      aspectRatio: '16:9',
      referenceImages: ['data:image/png;base64,AA=='],
      wait: false,
    });

    expect(job.operationCode).toBe('VIDEO_IMAGE_TO_VIDEO');
    expect(job.input).toMatchObject({
      prompt: 'Animate this frame',
      imageUrl: 'data:image/png;base64,AA==',
      mode: 'video',
      videoMode: 'image-to-video',
      model: 'veo_3_1_i2v_s_fast_ultra_relaxed',
      referenceImages: ['data:image/png;base64,AA=='],
    });
  });

  it('preserves Langflow node provider knobs for Flow payload selection', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    const job = await service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'video',
      prompt: 'A wide establishing shot',
      videoMode: 'text-to-video',
      endpointPreset: 'navtools',
      modelTier: 'fast-lower-priority',
      durationSeconds: 8,
      quality: '720p',
      wait: false,
    });

    expect(job.operationCode).toBe('VIDEO_TEXT_TO_VIDEO');
    expect(job.input).toMatchObject({
      endpointPreset: 'navtools',
      modelTier: 'fast-lower-priority',
      durationSeconds: 8,
      quality: '720p',
    });
  });
});
