import { RuntimeClientRegistryService } from './runtime-client-registry.service';
import { RuntimeMaterialService } from './runtime-material.service';

describe('RuntimeMaterialService capacity leases', () => {
  const configService = {
    get: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    configService.get.mockReturnValue(undefined);
  });

  it('holds runtime capacity until the provider releases the material', async () => {
    const registry = new RuntimeClientRegistryService();
    const service = new RuntimeMaterialService(registry, configService as never);
    const socket = {
      emit: jest.fn((_event, _payload, ack) => ack({ captchaToken: 'captcha-token' })),
    };

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: new Date().toISOString(),
      socket,
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
        maxConcurrentJobs: 1,
      },
    });

    const material = await service.getRuntimeMaterial({
      accountCode: 'VIDEO_TEXT_TO_VIDEO',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      needsCaptcha: true,
      timeoutMs: 1000,
    });

    expect(registry.selectFreshClient({
      ownerUserId: 'user-1',
      now: new Date('2026-05-09T00:00:00.000Z'),
    })).toBeNull();

    service.releaseRuntimeMaterial(material);

    expect(registry.selectFreshClient({
      ownerUserId: 'user-1',
      now: new Date('2026-05-09T00:00:00.000Z'),
    })?.runtimeSourceKey).toBe('browser-a:1');
  });

  it('returns the runtime account paygate tier and defaults to tier two', async () => {
    const registry = new RuntimeClientRegistryService();
    const service = new RuntimeMaterialService(registry, configService as never);

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: new Date().toISOString(),
      socket: { emit: jest.fn() },
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
        userPaygateTier: 'PAYGATE_TIER_ONE',
      },
    });
    registry.upsertSnapshot({
      socketId: 'socket-b',
      ownerUserId: 'user-1',
      browserId: 'browser-b',
      runtimeSourceKey: 'browser-b:1',
      lastSeenAt: new Date().toISOString(),
      socket: { emit: jest.fn() },
      snapshot: {
        accessToken: 'token-b',
        cookieValue: 'SID=b',
        headers: {},
        loggedInEmail: 'b@example.com',
      },
    });

    await expect(service.getRuntimeMaterial({
      accountCode: 'VIDEO_TEXT_TO_VIDEO',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      runtimePrincipalValue: 'a@example.com',
      needsCaptcha: false,
    })).resolves.toMatchObject({
      runtimeSourceKey: 'browser-a:1',
      userPaygateTier: 'PAYGATE_TIER_ONE',
    });
    await expect(service.getRuntimeMaterial({
      accountCode: 'VIDEO_TEXT_TO_VIDEO',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      runtimePrincipalValue: 'b@example.com',
      needsCaptcha: false,
    })).resolves.toMatchObject({
      runtimeSourceKey: 'browser-b:1',
      userPaygateTier: 'PAYGATE_TIER_TWO',
    });
  });

  it('defaults each runtime account to four concurrent jobs', async () => {
    const registry = new RuntimeClientRegistryService();
    const service = new RuntimeMaterialService(registry, configService as never);

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: new Date().toISOString(),
      socket: { emit: jest.fn() },
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
      },
    });

    for (let index = 0; index < 4; index += 1) {
      await expect(service.getRuntimeMaterial({
        accountCode: 'VIDEO_TEXT_TO_VIDEO',
        ownerUserId: 'user-1',
        operationCode: 'VIDEO_TEXT_TO_VIDEO',
        needsCaptcha: false,
      })).resolves.toMatchObject({
        runtimeSourceKey: 'browser-a:1',
      });
    }

    await expect(service.getRuntimeMaterial({
      accountCode: 'VIDEO_TEXT_TO_VIDEO',
      ownerUserId: 'user-1',
      operationCode: 'VIDEO_TEXT_TO_VIDEO',
      needsCaptcha: false,
    })).rejects.toMatchObject({
      errorCode: 'RUNTIME_CAPACITY_UNAVAILABLE',
    });
  });
});
