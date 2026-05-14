export interface RuntimeSocket {
  emit(event: string, payload?: unknown, ack?: (response: unknown) => void): void;
}

export interface RuntimeSnapshot {
  accessToken: string;
  cookieValue: string;
  headers: Record<string, string>;
  loggedInEmail?: string | null;
  maxConcurrentJobs?: number | null;
  pageUrl?: string | null;
  userAgent?: string | null;
  userPaygateTier?: string | null;
}

export interface RuntimeClientRecord {
  socket: RuntimeSocket;
  socketId: string;
  ownerUserId: string;
  browserId: string;
  runtimeSourceKey: string;
  lastSeenAt: string;
  snapshot: RuntimeSnapshot;
  inFlightCount: number;
  cooldownUntil: string | null;
  cooldownReason: string | null;
  lastSelectedAt: string | null;
}

export interface RuntimeClientSnapshotInput {
  socket: RuntimeSocket;
  socketId: string;
  ownerUserId: string;
  browserId: string;
  runtimeSourceKey: string;
  lastSeenAt?: string;
  snapshot: RuntimeSnapshot;
}

export interface RuntimeClientSelector {
  ownerUserId: string;
  defaultMaxConcurrentJobs?: number;
  runtimePrincipalValue?: string | null;
  runtimeScopeMode?: 'owner' | 'shared';
  now?: Date;
}
