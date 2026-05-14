import { Logger } from '@nestjs/common';
import { InMemoryGenerationJobRepository } from '../repositories/in-memory-generation-job.repository';
import { GenerationRetryPolicyService } from './generation-retry-policy.service';
import { GenerationWorkerService } from './generation-worker.service';

describe('GenerationWorkerService', () => {
  it('completes a queued video job and stores provider output', async () => {
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn().mockResolvedValue({
        mediaUrl: 'https://example.com/video.mp4',
        providerRequestId: 'operations/123',
        raw: { ok: true },
      }),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService());

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: { prompt: 'A clean product shot' },
      idempotencyKey: null,
    });

    const result = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));

    expect(result.claimed).toBe(true);
    expect(result.job?.code).toBe(job.code);
    expect(result.job?.statusCode).toBe('COMPLETED');
    expect(result.job?.output.mediaUrl).toBe('https://example.com/video.mp4');
    expect(provider.generate).toHaveBeenCalledWith(expect.objectContaining({
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      ownerUserId: 'user-1',
    }));
  });

  it('schedules retry for captcha/runtime temporary failures', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn().mockRejectedValue({
        errorCode: 'FLOW_VEO_CAPTCHA_REJECTED',
        message: 'captcha rejected',
      }),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService({
      baseDelayMs: 30_000,
      maxAttempts: 3,
    }));

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: { prompt: 'A clean product shot' },
      idempotencyKey: null,
    });

    const result = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));

    expect(result.claimed).toBe(true);
    expect(result.job?.code).toBe(job.code);
    expect(result.job?.statusCode).toBe('RETRYING');
    expect(result.job?.retry.attemptCount).toBe(1);
    expect(result.job?.nextRunAt).toBe('2026-05-09T00:00:30.000Z');
    expect(result.job?.lastErrorCode).toBe('FLOW_VEO_CAPTCHA_REJECTED');
    errorSpy.mockRestore();
  });

  it('keeps jobs waiting for user runtime capacity without exhausting retry attempts', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn().mockRejectedValue({
        errorCode: 'RUNTIME_CAPACITY_UNAVAILABLE',
        message: 'No fresh user-owned Flow runtime capacity is available.',
      }),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService({
      baseDelayMs: 30_000,
      maxAttempts: 1,
      resourceWaitDelayMs: 5_000,
    }));

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: { prompt: 'A clean product shot' },
      idempotencyKey: null,
    });

    const first = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));
    const second = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:05.000Z'));

    expect(first.job?.code).toBe(job.code);
    expect(first.job?.statusCode).toBe('RETRYING');
    expect(first.job?.retry.attemptCount).toBe(0);
    expect(first.job?.retry.retryable).toBe(true);
    expect(first.job?.retry.resourceWait).toBe(true);
    expect(first.job?.nextRunAt).toBe('2026-05-09T00:00:05.000Z');
    expect(second.job?.statusCode).toBe('RETRYING');
    expect(second.job?.retry.attemptCount).toBe(0);
    expect(second.job?.retry.exhausted).toBe(false);
    errorSpy.mockRestore();
  });

  it('treats PUBLIC_ERROR_UNUSUAL_ACTIVITY messages as resource-wait rate limits', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn().mockRejectedValue('reCAPTCHA evaluation failed (PUBLIC_ERROR_UNUSUAL_ACTIVITY)'),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService({
      resourceWaitDelayMs: 5_000,
    }));

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      input: { prompt: 'A clean product shot' },
      idempotencyKey: null,
    });

    const result = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));

    expect(result.job?.code).toBe(job.code);
    expect(result.job?.statusCode).toBe('RETRYING');
    expect(result.job?.lastErrorCode).toBe('RATE_LIMITED');
    expect(result.job?.retry.attemptCount).toBe(0);
    expect(result.job?.retry.resourceWait).toBe(true);
    expect(result.job?.nextRunAt).toBe('2026-05-09T00:00:05.000Z');
    errorSpy.mockRestore();
  });

  it('clears visible error fields when a retried job later completes', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn()
        .mockRejectedValueOnce({
          errorCode: 'RUNTIME_CAPACITY_UNAVAILABLE',
          message: 'No fresh user-owned Flow runtime capacity is available.',
        })
        .mockResolvedValueOnce({
          mediaUrl: 'https://example.com/image.png',
          providerRequestId: 'image-1',
          providerMediaId: 'image-1',
          runtime: {
            runtimeSourceKey: 'runtime-1',
            browserId: 'browser-1',
            runtimePrincipalEmail: 'user@example.com',
          },
          raw: { ok: true },
        }),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService({
      resourceWaitDelayMs: 5_000,
    }));

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: { prompt: 'A clean product shot' },
      idempotencyKey: null,
    });

    const first = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));
    const second = await worker.runOnce('worker-1', new Date('2026-05-09T00:00:05.000Z'));

    expect(first.job?.code).toBe(job.code);
    expect(first.job?.statusCode).toBe('RETRYING');
    expect(first.job?.lastErrorCode).toBe('RUNTIME_CAPACITY_UNAVAILABLE');
    expect(second.job?.statusCode).toBe('COMPLETED');
    expect(second.job?.lastErrorCode).toBeNull();
    expect(second.job?.lastErrorMessage).toBeNull();
    expect(second.job?.nextRunAt).toBeNull();
    expect(second.job?.output.providerMediaId).toBe('image-1');
    expect(second.job?.output.runtime).toEqual({
      runtimeSourceKey: 'runtime-1',
      browserId: 'browser-1',
      runtimePrincipalEmail: 'user@example.com',
    });
    errorSpy.mockRestore();
  });

  it('logs full job failure context with sensitive material redacted', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository = new InMemoryGenerationJobRepository();
    const provider = {
      generate: jest.fn().mockRejectedValue({
        errorCode: 'TOKEN_ACQUISITION_FAILED',
        message: 'Captcha token was not returned',
        accessToken: 'access-token',
        cookie: 'SID=sid',
      }),
    };
    const worker = new GenerationWorkerService(repository, provider, new GenerationRetryPolicyService());

    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: {
        prompt: 'A clean product shot',
        captchaToken: 'captcha-token',
      },
      idempotencyKey: null,
    });

    await worker.runOnce('worker-1', new Date('2026-05-09T00:00:00.000Z'));

    const logged = errorSpy.mock.calls.map((call) => call.join('\n')).join('\n');
    expect(logged).toContain('Generation job failed');
    expect(logged).toContain(job.code);
    expect(logged).toContain('TOKEN_ACQUISITION_FAILED');
    expect(logged).not.toContain('captcha-token');
    expect(logged).not.toContain('access-token');
    expect(logged).not.toContain('SID=sid');
    expect(logged).toContain('[REDACTED]');
    errorSpy.mockRestore();
  });
});
