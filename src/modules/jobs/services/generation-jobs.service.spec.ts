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

  it('maps the second image-to-video reference image into the end image slot', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    const startImage = {
      providerMediaId: 'start-media-1',
      cropCoordinates: {
        top: 0,
        left: 0.3465909090909091,
        bottom: 1,
        right: 0.6534090909090909,
      },
    };
    const endImage = {
      providerMediaId: 'end-media-1',
      cropCoordinates: {
        top: 0.01515151515151526,
        left: 0,
        bottom: 0.9848484848484848,
        right: 1,
      },
    };

    const job = await service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'video',
      prompt: 'Animate from start frame to end frame',
      videoMode: 'image-to-video',
      model: 'Veo 3.1 - Lite',
      aspectRatio: '9:16',
      referenceImages: [startImage, endImage],
      wait: false,
    });

    expect(job.operationCode).toBe('VIDEO_IMAGE_TO_VIDEO');
    expect(job.input).toMatchObject({
      prompt: 'Animate from start frame to end frame',
      imageUrl: startImage,
      endImageUrl: endImage,
      mode: 'video',
      videoMode: 'image-to-video',
      model: 'Veo 3.1 - Lite',
      referenceImages: [startImage, endImage],
    });
  });

  it('maps video reference-to-video mode into a component video job with up to three assets', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    const referenceImages = [
      { providerMediaId: 'asset-media-1' },
      { providerMediaId: 'asset-media-2' },
      { providerMediaId: 'asset-media-3' },
    ];

    const job = await service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'video',
      prompt: 'Move the component subjects',
      videoMode: 'components-to-video',
      model: 'Veo 3.1 - Fast',
      aspectRatio: '9:16',
      referenceImages,
      wait: false,
    });

    expect(job.operationCode).toBe('VIDEO_REFERENCE_TO_VIDEO');
    expect(job.input).toMatchObject({
      prompt: 'Move the component subjects',
      mode: 'video',
      videoMode: 'reference-to-video',
      model: 'Veo 3.1 - Fast',
      aspectRatio: '9:16',
      referenceImages,
    });
    expect(job.input).not.toHaveProperty('imageUrl');
    expect(job.input).not.toHaveProperty('endImageUrl');
  });

  it('rejects component video jobs with more than three reference images', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const service = new GenerationJobsService(
      repository,
      { kick: jest.fn() } as never,
      {} as never,
    );

    await expect(service.createVeo3Node({
      ownerUserId: 'user-1',
      mode: 'video',
      prompt: 'Move the component subjects',
      videoMode: 'reference-to-video',
      referenceImages: [
        { providerMediaId: 'asset-media-1' },
        { providerMediaId: 'asset-media-2' },
        { providerMediaId: 'asset-media-3' },
        { providerMediaId: 'asset-media-4' },
      ],
      wait: false,
    })).rejects.toThrow('REFERENCE_TO_VIDEO_MAX_THREE_IMAGES');
  });

  it('does not persist legacy endpoint preset fields into Flow job input', async () => {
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
    } as Parameters<GenerationJobsService['createVeo3Node']>[0] & { endpointPreset: string });

    expect(job.operationCode).toBe('VIDEO_TEXT_TO_VIDEO');
    expect(job.input).toMatchObject({
      modelTier: 'fast-lower-priority',
      durationSeconds: 8,
      quality: '720p',
    });
    expect(job.input).not.toHaveProperty('endpointPreset');
  });
});
