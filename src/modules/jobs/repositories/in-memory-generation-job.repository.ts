import {
  CreateGenerationJobInput,
  GenerationJob,
  GenerationJobRepository,
  GenerationJobStatusCode,
  TransitionGenerationJobInput,
} from '../interfaces/generation-job.interface';

const TERMINAL_OR_RELEASING_STATUSES = new Set<GenerationJobStatusCode>([
  'QUEUED',
  'RETRYING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);

export class InMemoryGenerationJobRepository implements GenerationJobRepository {
  private readonly jobs = new Map<string, GenerationJob>();
  private nextCode = 1;

  async create(input: CreateGenerationJobInput): Promise<GenerationJob> {
    if (input.idempotencyKey) {
      const existing = [...this.jobs.values()].find(
        (job) => job.ownerUserId === input.ownerUserId && job.idempotencyKey === input.idempotencyKey,
      );
      if (existing) {
        return this.clone(existing);
      }
    }

    const now = new Date().toISOString();
    const job: GenerationJob = {
      code: `LFVJOB${this.nextCode++}`,
      ownerUserId: input.ownerUserId,
      operationCode: input.operationCode,
      statusCode: 'QUEUED',
      input: { ...input.input },
      output: {},
      metadata: { ...(input.metadata ?? {}) },
      retry: { attemptCount: 0 },
      idempotencyKey: input.idempotencyKey ?? null,
      providerOperationName: null,
      lastErrorCode: null,
      lastErrorMessage: null,
      nextRunAt: null,
      lockedBy: null,
      lockedUntil: null,
      createdAt: now,
      modifiedAt: now,
      startedAt: null,
      completedAt: null,
    };
    this.jobs.set(job.code, job);
    return this.clone(job);
  }

  async findByCode(jobCode: string): Promise<GenerationJob | null> {
    const job = this.jobs.get(jobCode);
    return job ? this.clone(job) : null;
  }

  async countClaimable(now: Date): Promise<number> {
    return this.claimableJobs(now).length;
  }

  async countClaimableByOwner(now: Date): Promise<Array<{ ownerUserId: string; count: number }>> {
    const counts = new Map<string, number>();
    for (const job of this.claimableJobs(now)) {
      counts.set(job.ownerUserId, (counts.get(job.ownerUserId) ?? 0) + 1);
    }

    return [...counts.entries()].map(([ownerUserId, count]) => ({ ownerUserId, count }));
  }

  async claimNext(workerCode: string, now: Date, leaseSeconds = 300): Promise<GenerationJob | null> {
    const candidate = this.claimableJobs(now)
      .sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt))[0];

    if (!candidate) {
      return null;
    }

    return this.claim(candidate, workerCode, now, leaseSeconds);
  }

  async claimNextForOwner(
    ownerUserId: string,
    workerCode: string,
    now: Date,
    leaseSeconds = 300,
  ): Promise<GenerationJob | null> {
    const candidate = this.claimableJobs(now)
      .filter((job) => job.ownerUserId === ownerUserId)
      .sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt))[0];

    if (!candidate) {
      return null;
    }

    return this.claim(candidate, workerCode, now, leaseSeconds);
  }

  async transition(jobCode: string, input: TransitionGenerationJobInput): Promise<GenerationJob> {
    const job = this.jobs.get(jobCode);
    if (!job) {
      throw new Error(`Generation job not found: ${jobCode}`);
    }

    const now = new Date().toISOString();
    job.statusCode = input.nextStatusCode;
    job.output = input.output ?? job.output;
    job.metadata = input.metadata ? { ...job.metadata, ...input.metadata } : job.metadata;
    job.retry = input.retry ?? job.retry;
    job.providerOperationName = input.providerOperationName ?? job.providerOperationName;
    job.lastErrorCode = input.nextStatusCode === 'COMPLETED'
      ? null
      : input.errorCode === undefined ? job.lastErrorCode : input.errorCode;
    job.lastErrorMessage = input.nextStatusCode === 'COMPLETED'
      ? null
      : input.errorMessage === undefined ? job.lastErrorMessage : input.errorMessage;
    job.nextRunAt = input.nextRunAt === undefined ? job.nextRunAt : input.nextRunAt;
    job.completedAt = input.nextStatusCode === 'COMPLETED' ? now : job.completedAt;
    job.modifiedAt = now;

    if (TERMINAL_OR_RELEASING_STATUSES.has(input.nextStatusCode)) {
      job.lockedBy = null;
      job.lockedUntil = null;
    }

    return this.clone(job);
  }

  private clone(job: GenerationJob): GenerationJob {
    return {
      ...job,
      input: { ...job.input },
      output: { ...job.output },
      metadata: { ...job.metadata },
      retry: { ...job.retry },
    };
  }

  private claimableJobs(now: Date): GenerationJob[] {
    return [...this.jobs.values()]
      .filter((job) => job.statusCode === 'QUEUED' || job.statusCode === 'RETRYING')
      .filter((job) => !job.nextRunAt || Date.parse(job.nextRunAt) <= now.getTime())
      .filter((job) => !job.lockedUntil || Date.parse(job.lockedUntil) <= now.getTime());
  }

  private claim(job: GenerationJob, workerCode: string, now: Date, leaseSeconds: number): GenerationJob {
    job.statusCode = 'RUNNING';
    job.lockedBy = workerCode.toUpperCase();
    job.lockedUntil = new Date(now.getTime() + leaseSeconds * 1000).toISOString();
    job.startedAt = job.startedAt ?? now.toISOString();
    job.modifiedAt = now.toISOString();
    return this.clone(job);
  }
}
