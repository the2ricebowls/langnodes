import { InMemoryGenerationJobRepository } from '../repositories/in-memory-generation-job.repository';
import { JobWaiterService } from './job-waiter.service';

describe('JobWaiterService', () => {
  it('resolves when a job reaches a terminal status', async () => {
    jest.useFakeTimers();
    const repository = new InMemoryGenerationJobRepository();
    const waiter = new JobWaiterService(repository);
    const job = await repository.create({
      ownerUserId: 'user-1',
      operationCode: 'IMAGE_TEXT_TO_IMAGE',
      input: { prompt: 'A product image' },
      idempotencyKey: null,
    });

    const waiting = waiter.waitForTerminal(job.code, 10_000);
    await repository.transition(job.code, {
      nextStatusCode: 'COMPLETED',
      output: { mediaUrl: 'https://example.com/image.png' },
    });
    waiter.notify(job.code);

    await expect(waiting).resolves.toMatchObject({
      code: job.code,
      statusCode: 'COMPLETED',
      output: { mediaUrl: 'https://example.com/image.png' },
    });
    jest.useRealTimers();
  });
});
