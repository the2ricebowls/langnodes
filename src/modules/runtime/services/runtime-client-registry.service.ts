import {
  RuntimeClientRecord,
  RuntimeClientSelector,
  RuntimeClientSnapshotInput,
} from '../interfaces/runtime-client.interface';

const DEFAULT_FRESH_WINDOW_MS = 60_000;
const MAX_RUNTIME_CONCURRENT_JOBS = 4;

export interface RuntimeCapacitySummaryInput {
  defaultMaxConcurrentJobs?: number;
  ownerUserId?: string | null;
  runtimeScopeMode?: 'owner' | 'shared';
  now?: Date;
}

export interface RuntimeCapacitySummary {
  ownerUserId: string | null;
  runtimeScopeMode: 'owner' | 'shared';
  freshRuntimeCount: number;
  totalCapacity: number;
  inFlightCount: number;
  availableCapacity: number;
  runtimes: Array<{
    runtimeSourceKey: string;
    ownerUserId: string;
    browserId: string;
    loggedInEmail: string | null;
    userPaygateTier: string | null;
    lastSeenAt: string;
    cooldownUntil: string | null;
    cooldownReason: string | null;
    inFlightCount: number;
    maxConcurrentJobs: number;
    availableCapacity: number;
  }>;
}

export interface RuntimeDiagnostics {
  ownerUserId: string | null;
  runtimeScopeMode: 'owner' | 'shared';
  totalRuntimeCount: number;
  freshRuntimeCount: number;
  usableRuntimeCount: number;
  runtimes: Array<{
    runtimeSourceKey: string;
    ownerUserId: string;
    browserId: string;
    loggedInEmail: string | null;
    userPaygateTier: string | null;
    pageUrl: string | null;
    lastSeenAt: string;
    ageMs: number;
    isFresh: boolean;
    isUsable: boolean;
    hasAccessToken: boolean;
    hasAuthorizationHeader: boolean;
    hasCookie: boolean;
    headerKeys: string[];
    cooldownUntil: string | null;
    cooldownReason: string | null;
    inFlightCount: number;
    maxConcurrentJobs: number;
    availableCapacity: number;
  }>;
}

export class RuntimeClientRegistryService {
  private readonly clients = new Map<string, RuntimeClientRecord>();
  private readonly listeners = new Set<() => void>();

  constructor(private readonly freshWindowMs = DEFAULT_FRESH_WINDOW_MS) {}

  upsertSnapshot(input: RuntimeClientSnapshotInput): RuntimeClientRecord {
    const existing = this.clients.get(input.runtimeSourceKey);
    const record: RuntimeClientRecord = {
      socket: input.socket,
      socketId: input.socketId,
      ownerUserId: input.ownerUserId,
      browserId: input.browserId,
      runtimeSourceKey: input.runtimeSourceKey,
      lastSeenAt: input.lastSeenAt ?? new Date().toISOString(),
      snapshot: input.snapshot,
      inFlightCount: existing?.inFlightCount ?? 0,
      cooldownUntil: existing?.cooldownUntil ?? null,
      cooldownReason: existing?.cooldownReason ?? null,
      lastSelectedAt: existing?.lastSelectedAt ?? null,
    };
    this.clients.set(record.runtimeSourceKey, record);
    this.notifyListeners();
    return record;
  }

  removeBySocketId(socketId: string): void {
    for (const [runtimeSourceKey, client] of this.clients.entries()) {
      if (client.socketId === socketId) {
        this.clients.delete(runtimeSourceKey);
      }
    }
  }

  selectFreshClient(selector: RuntimeClientSelector): RuntimeClientRecord | null {
    const now = selector.now ?? new Date();
    const requestedEmail = selector.runtimePrincipalValue?.trim().toLowerCase();
    const runtimeScopeMode = selector.runtimeScopeMode ?? 'owner';
    const candidates = [...this.clients.values()]
      .filter((client) => runtimeScopeMode === 'shared' || client.ownerUserId === selector.ownerUserId)
      .filter((client) => this.hasUsableSnapshot(client))
      .filter((client) => now.getTime() - Date.parse(client.lastSeenAt) <= this.freshWindowMs)
      .filter((client) => !client.cooldownUntil || Date.parse(client.cooldownUntil) <= now.getTime())
      .filter((client) => client.inFlightCount < this.maxConcurrentJobs(client, selector.defaultMaxConcurrentJobs))
      .filter((client) => !requestedEmail || client.snapshot.loggedInEmail?.toLowerCase() === requestedEmail)
      .sort((left, right) => {
        if (left.inFlightCount !== right.inFlightCount) {
          return left.inFlightCount - right.inFlightCount;
        }

        return Date.parse(left.lastSelectedAt ?? '1970-01-01T00:00:00.000Z')
          - Date.parse(right.lastSelectedAt ?? '1970-01-01T00:00:00.000Z');
      });

    const selected = candidates[0] ?? null;
    if (selected) {
      selected.lastSelectedAt = now.toISOString();
    }
    return selected ? { ...selected, snapshot: { ...selected.snapshot } } : null;
  }

  markInFlight(runtimeSourceKey: string, inFlightCount: number): void {
    const client = this.clients.get(runtimeSourceKey);
    if (client) {
      client.inFlightCount = Math.max(0, inFlightCount);
    }
  }

  incrementInFlight(runtimeSourceKey: string): void {
    const client = this.clients.get(runtimeSourceKey);
    if (client) {
      client.inFlightCount += 1;
    }
  }

  decrementInFlight(runtimeSourceKey: string): void {
    const client = this.clients.get(runtimeSourceKey);
    if (client) {
      client.inFlightCount = Math.max(0, client.inFlightCount - 1);
    }
  }

  cooldownRuntime(runtimeSourceKey: string, until: Date, reason: string): void {
    const client = this.clients.get(runtimeSourceKey);
    if (client) {
      client.cooldownUntil = until.toISOString();
      client.cooldownReason = reason;
    }
  }

  countFreshClients(ownerUserId: string, now = new Date()): number {
    return [...this.clients.values()]
      .filter((client) => client.ownerUserId === ownerUserId)
      .filter((client) => this.hasUsableSnapshot(client))
      .filter((client) => now.getTime() - Date.parse(client.lastSeenAt) <= this.freshWindowMs).length;
  }

  summarizeCapacity(input: RuntimeCapacitySummaryInput = {}): RuntimeCapacitySummary {
    const now = input.now ?? new Date();
    const runtimeScopeMode = input.runtimeScopeMode ?? 'owner';
    const freshClients = [...this.clients.values()]
      .filter((client) => runtimeScopeMode === 'shared' || !input.ownerUserId || client.ownerUserId === input.ownerUserId)
      .filter((client) => this.hasUsableSnapshot(client))
      .filter((client) => now.getTime() - Date.parse(client.lastSeenAt) <= this.freshWindowMs);

    const runtimes = freshClients.map((client) => {
      const maxConcurrentJobs = this.maxConcurrentJobs(client, input.defaultMaxConcurrentJobs);
      const availableCapacity = Math.max(0, maxConcurrentJobs - client.inFlightCount);
      return {
        runtimeSourceKey: client.runtimeSourceKey,
        ownerUserId: client.ownerUserId,
        browserId: client.browserId,
        loggedInEmail: client.snapshot.loggedInEmail ?? null,
        userPaygateTier: client.snapshot.userPaygateTier ?? null,
        lastSeenAt: client.lastSeenAt,
        cooldownUntil: client.cooldownUntil,
        cooldownReason: client.cooldownReason,
        inFlightCount: client.inFlightCount,
        maxConcurrentJobs,
        availableCapacity,
      };
    });

    return {
      ownerUserId: input.ownerUserId ?? null,
      runtimeScopeMode,
      freshRuntimeCount: runtimes.length,
      totalCapacity: runtimes.reduce((sum, runtime) => sum + runtime.maxConcurrentJobs, 0),
      inFlightCount: runtimes.reduce((sum, runtime) => sum + runtime.inFlightCount, 0),
      availableCapacity: runtimes.reduce((sum, runtime) => sum + runtime.availableCapacity, 0),
      runtimes,
    };
  }

  diagnoseRuntimes(input: RuntimeCapacitySummaryInput = {}): RuntimeDiagnostics {
    const now = input.now ?? new Date();
    const runtimeScopeMode = input.runtimeScopeMode ?? 'owner';
    const clients = [...this.clients.values()]
      .filter((client) => runtimeScopeMode === 'shared' || !input.ownerUserId || client.ownerUserId === input.ownerUserId);

    const runtimes = clients.map((client) => {
      const maxConcurrentJobs = this.maxConcurrentJobs(client, input.defaultMaxConcurrentJobs);
      const ageMs = Math.max(0, now.getTime() - Date.parse(client.lastSeenAt));
      const isFresh = ageMs <= this.freshWindowMs;
      const hasAccessToken = Boolean(client.snapshot.accessToken?.trim());
      const hasAuthorizationHeader = Boolean(client.snapshot.headers?.authorization?.trim());
      const hasCookie = Boolean(client.snapshot.cookieValue?.trim());
      const availableCapacity = Math.max(0, maxConcurrentJobs - client.inFlightCount);
      return {
        runtimeSourceKey: client.runtimeSourceKey,
        ownerUserId: client.ownerUserId,
        browserId: client.browserId,
        loggedInEmail: client.snapshot.loggedInEmail ?? null,
        userPaygateTier: client.snapshot.userPaygateTier ?? null,
        pageUrl: client.snapshot.pageUrl ?? null,
        lastSeenAt: client.lastSeenAt,
        ageMs,
        isFresh,
        isUsable: isFresh && hasAccessToken && hasCookie,
        hasAccessToken,
        hasAuthorizationHeader,
        hasCookie,
        headerKeys: Object.keys(client.snapshot.headers ?? {}).sort(),
        cooldownUntil: client.cooldownUntil,
        cooldownReason: client.cooldownReason,
        inFlightCount: client.inFlightCount,
        maxConcurrentJobs,
        availableCapacity,
      };
    });

    return {
      ownerUserId: input.ownerUserId ?? null,
      runtimeScopeMode,
      totalRuntimeCount: runtimes.length,
      freshRuntimeCount: runtimes.filter((runtime) => runtime.isFresh).length,
      usableRuntimeCount: runtimes.filter((runtime) => runtime.isUsable).length,
      runtimes,
    };
  }

  onRuntimeAvailable(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private hasUsableSnapshot(client: RuntimeClientRecord): boolean {
    return Boolean(client.snapshot.cookieValue?.trim() && client.snapshot.accessToken?.trim());
  }

  private maxConcurrentJobs(client: RuntimeClientRecord, fallback = 1): number {
    const configured = client.snapshot.maxConcurrentJobs;
    const requested = Number.isInteger(configured) && configured && configured > 0 ? configured : fallback;
    return Math.min(requested, MAX_RUNTIME_CONCURRENT_JOBS);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
