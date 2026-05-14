export type GenerationOperationCode =
  | 'IMAGE_TEXT_TO_IMAGE'
  | 'VIDEO_TEXT_TO_VIDEO'
  | 'VIDEO_IMAGE_TO_VIDEO'
  | 'VIDEO_REFERENCE_TO_VIDEO';

export type GenerationJobStatusCode =
  | 'QUEUED'
  | 'RUNNING'
  | 'RETRYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface GenerationJobRetryState {
  attemptCount: number;
  exhausted?: boolean;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  maxAttempts?: number;
  nextRunAt?: string | null;
  resourceWait?: boolean;
  retryable?: boolean;
}

export interface GenerationJob {
  code: string;
  ownerUserId: string;
  operationCode: GenerationOperationCode;
  statusCode: GenerationJobStatusCode;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  metadata: Record<string, unknown>;
  retry: GenerationJobRetryState;
  idempotencyKey: string | null;
  providerOperationName: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  nextRunAt: string | null;
  lockedBy: string | null;
  lockedUntil: string | null;
  createdAt: string;
  modifiedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface CreateGenerationJobInput {
  ownerUserId: string;
  operationCode: GenerationOperationCode;
  input: Record<string, unknown>;
  idempotencyKey?: string | null;
  metadata?: Record<string, unknown>;
}

export interface TransitionGenerationJobInput {
  nextStatusCode: GenerationJobStatusCode;
  output?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  retry?: GenerationJobRetryState;
  providerOperationName?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  nextRunAt?: string | null;
  modifiedBy?: string | null;
}

export interface GenerationJobRepository {
  create(input: CreateGenerationJobInput): Promise<GenerationJob>;
  findByCode(jobCode: string): Promise<GenerationJob | null>;
  countClaimable(now: Date): Promise<number>;
  countClaimableByOwner(now: Date): Promise<Array<{ ownerUserId: string; count: number }>>;
  claimNext(workerCode: string, now: Date, leaseSeconds?: number): Promise<GenerationJob | null>;
  claimNextForOwner(
    ownerUserId: string,
    workerCode: string,
    now: Date,
    leaseSeconds?: number,
  ): Promise<GenerationJob | null>;
  transition(jobCode: string, input: TransitionGenerationJobInput): Promise<GenerationJob>;
}
