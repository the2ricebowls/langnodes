import { GenerationQueueService } from './generation-queue.service';

describe('GenerationQueueService', () => {
  it('dispatches only up to the requested owner runtime capacity without a server-side cap', async () => {
    const workerService = {
      countClaimableByOwner: jest.fn().mockResolvedValue([
        { ownerUserId: 'user-1', count: 100 },
      ]),
      runOnceForOwner: jest.fn(() => Promise.resolve({ claimed: false, job: null })),
    };
    const service = new GenerationQueueService(
      {
        get: jest.fn(() => undefined),
      } as never,
      workerService as never,
      { notify: jest.fn() } as never,
      {
        onRuntimeAvailable: jest.fn(),
        summarizeCapacity: jest.fn().mockReturnValue({ availableCapacity: 80 }),
      } as never,
    );

    service.kick();
    await flushImmediate();
    await flushImmediate();

    expect(workerService.countClaimableByOwner).toHaveBeenCalledTimes(1);
    expect(workerService.runOnceForOwner).toHaveBeenCalledTimes(80);
    expect(workerService.runOnceForOwner).toHaveBeenCalledWith('user-1', expect.any(String));
  });

  it('does not let one full user block another user with free runtime slots', async () => {
    const resolvers: Array<() => void> = [];
    const workerService = {
      countClaimableByOwner: jest.fn().mockResolvedValue([
        { ownerUserId: 'full-user', count: 100 },
        { ownerUserId: 'ready-user', count: 50 },
      ]),
      runOnceForOwner: jest.fn(() => new Promise((resolve) => {
        resolvers.push(() => resolve({ claimed: false, job: null }));
      })),
    };
    const runtimeClientRegistryService = {
      onRuntimeAvailable: jest.fn(),
      summarizeCapacity: jest.fn(({ ownerUserId }: { ownerUserId: string }) => ({
        availableCapacity: ownerUserId === 'ready-user' ? 20 : 0,
      })),
    };
    const service = new GenerationQueueService(
      { get: jest.fn(() => undefined) } as never,
      workerService as never,
      { notify: jest.fn() } as never,
      runtimeClientRegistryService as never,
    );

    service.kick();
    await flushImmediate();
    await flushImmediate();

    expect(workerService.runOnceForOwner).toHaveBeenCalledTimes(20);
    expect(workerService.runOnceForOwner).toHaveBeenCalledWith('ready-user', expect.any(String));
    expect(workerService.runOnceForOwner).not.toHaveBeenCalledWith('full-user', expect.any(String));

    resolvers.forEach((resolve) => resolve());
  });
});

function flushImmediate(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}
