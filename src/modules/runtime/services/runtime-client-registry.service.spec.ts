import { RuntimeClientRegistryService } from './runtime-client-registry.service';

describe('RuntimeClientRegistryService', () => {
  it('selects the least loaded fresh runtime for the requested user', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
      },
    });
    registry.upsertSnapshot({
      socketId: 'socket-b',
      ownerUserId: 'user-1',
      browserId: 'browser-b',
      runtimeSourceKey: 'browser-b:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-b',
        cookieValue: 'SID=b',
        headers: {},
        loggedInEmail: 'b@example.com',
      },
    });

    registry.markInFlight('browser-a:1', 2);

    const selected = registry.selectFreshClient({
      ownerUserId: 'user-1',
      now,
    });

    expect(selected?.runtimeSourceKey).toBe('browser-b:1');
  });

  it('does not select a runtime that is cooling down after a provider rejection', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
      },
    });
    registry.upsertSnapshot({
      socketId: 'socket-b',
      ownerUserId: 'user-1',
      browserId: 'browser-b',
      runtimeSourceKey: 'browser-b:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-b',
        cookieValue: 'SID=b',
        headers: {},
        loggedInEmail: 'b@example.com',
      },
    });
    registry.cooldownRuntime('browser-b:1', new Date(now.getTime() + 60_000), 'captcha rejected');

    const selected = registry.selectFreshClient({
      ownerUserId: 'user-1',
      now,
    });

    expect(selected?.runtimeSourceKey).toBe('browser-a:1');
  });

  it('returns null when the requested runtime email does not match a fresh client', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
      },
    });

    const selected = registry.selectFreshClient({
      ownerUserId: 'user-1',
      runtimePrincipalValue: 'other@example.com',
      now,
    });

    expect(selected).toBeNull();
  });

  it('does not select a runtime that has reached its configured capacity', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
        maxConcurrentJobs: 1,
      },
    });
    registry.upsertSnapshot({
      socketId: 'socket-b',
      ownerUserId: 'user-1',
      browserId: 'browser-b',
      runtimeSourceKey: 'browser-b:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-b',
        cookieValue: 'SID=b',
        headers: {},
        loggedInEmail: 'b@example.com',
        maxConcurrentJobs: 1,
      },
    });

    registry.incrementInFlight('browser-a:1');

    const selected = registry.selectFreshClient({
      ownerUserId: 'user-1',
      now,
    });

    expect(selected?.runtimeSourceKey).toBe('browser-b:1');

    registry.incrementInFlight('browser-b:1');
    expect(registry.selectFreshClient({ ownerUserId: 'user-1', now })).toBeNull();
  });

  it('can explicitly select from a shared runtime pool when owner scoping is disabled', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'runtime-owner',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
      },
    });

    expect(registry.selectFreshClient({
      ownerUserId: 'job-owner',
      now,
    })).toBeNull();

    expect(registry.selectFreshClient({
      ownerUserId: 'job-owner',
      runtimeScopeMode: 'shared',
      now,
    })?.runtimeSourceKey).toBe('browser-a:1');
  });

  it('summarizes runtime capacity for backend user mapping', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
        maxConcurrentJobs: 2,
      },
    });
    registry.incrementInFlight('browser-a:1');

    expect(registry.summarizeCapacity({
      ownerUserId: 'user-1',
      now,
    })).toMatchObject({
      ownerUserId: 'user-1',
      freshRuntimeCount: 1,
      totalCapacity: 2,
      inFlightCount: 1,
      availableCapacity: 1,
    });
  });

  it('fairly spreads selections across accounts before filling each account up to four jobs', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');
    const selectedKeys: string[] = [];

    for (let index = 0; index < 20; index += 1) {
      registry.upsertSnapshot({
        socketId: `socket-${index}`,
        ownerUserId: 'user-1',
        browserId: `browser-${index}`,
        runtimeSourceKey: `browser-${index}:1`,
        lastSeenAt: now.toISOString(),
        socket: fakeSocket(),
        snapshot: {
          accessToken: `token-${index}`,
          cookieValue: `SID=${index}`,
          headers: {},
          loggedInEmail: `account-${index}@example.com`,
        },
      });
    }

    for (let index = 0; index < 80; index += 1) {
      const selected = registry.selectFreshClient({
        ownerUserId: 'user-1',
        defaultMaxConcurrentJobs: 4,
        now,
      });
      expect(selected).not.toBeNull();
      selectedKeys.push(selected!.runtimeSourceKey);
      registry.incrementInFlight(selected!.runtimeSourceKey);
    }

    expect(new Set(selectedKeys.slice(0, 4)).size).toBe(4);
    expect(new Set(selectedKeys.slice(0, 20)).size).toBe(20);
    for (let index = 0; index < 20; index += 1) {
      expect(selectedKeys.filter((key) => key === `browser-${index}:1`)).toHaveLength(4);
    }
    expect(registry.selectFreshClient({
      ownerUserId: 'user-1',
      defaultMaxConcurrentJobs: 4,
      now,
    })).toBeNull();
  });

  it('caps a single account runtime at four concurrent jobs even if the extension reports more', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a:1',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: 'token-a',
        cookieValue: 'SID=a',
        headers: {},
        loggedInEmail: 'a@example.com',
        maxConcurrentJobs: 10,
      },
    });

    for (let index = 0; index < 4; index += 1) {
      const selected = registry.selectFreshClient({
        ownerUserId: 'user-1',
        defaultMaxConcurrentJobs: 4,
        now,
      });
      expect(selected?.runtimeSourceKey).toBe('browser-a:1');
      registry.incrementInFlight('browser-a:1');
    }

    expect(registry.selectFreshClient({
      ownerUserId: 'user-1',
      defaultMaxConcurrentJobs: 4,
      now,
    })).toBeNull();
  });

  it('returns redacted diagnostics for unusable runtime snapshots', () => {
    const registry = new RuntimeClientRegistryService();
    const now = new Date('2026-05-09T00:00:00.000Z');

    registry.upsertSnapshot({
      socketId: 'socket-a',
      ownerUserId: 'user-1',
      browserId: 'browser-a',
      runtimeSourceKey: 'browser-a',
      lastSeenAt: now.toISOString(),
      socket: fakeSocket(),
      snapshot: {
        accessToken: '',
        cookieValue: '',
        headers: {
          authorization: '',
          'x-client-data': 'client-data',
        },
        loggedInEmail: 'a@example.com',
        pageUrl: 'https://labs.google/fx/tools/flow',
      },
    });

    expect(registry.diagnoseRuntimes({
      ownerUserId: 'user-1',
      now,
    })).toMatchObject({
      ownerUserId: 'user-1',
      runtimeScopeMode: 'owner',
      totalRuntimeCount: 1,
      freshRuntimeCount: 1,
      usableRuntimeCount: 0,
      runtimes: [
        {
          runtimeSourceKey: 'browser-a',
          ownerUserId: 'user-1',
          hasAccessToken: false,
          hasCookie: false,
          hasAuthorizationHeader: false,
          isFresh: true,
          isUsable: false,
          pageUrl: 'https://labs.google/fx/tools/flow',
        },
      ],
    });
  });
});

function fakeSocket() {
  return {
    emit: jest.fn(),
  };
}
