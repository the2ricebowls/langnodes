import { Logger } from '@nestjs/common';
import { GenerationJob, GenerationJobRepository } from '../interfaces/generation-job.interface';
import { GenerationProvider } from '../interfaces/generation-provider.interface';
import { GenerationRetryPolicyService } from './generation-retry-policy.service';

export class GenerationWorkerService {
  private readonly logger = new Logger(GenerationWorkerService.name);

  constructor(
    private readonly repository: GenerationJobRepository,
    private readonly provider: GenerationProvider,
    private readonly retryPolicy: GenerationRetryPolicyService,
  ) {}

  countClaimable(now = new Date()): Promise<number> {
    return this.repository.countClaimable(now);
  }

  countClaimableByOwner(now = new Date()): Promise<Array<{ ownerUserId: string; count: number }>> {
    return this.repository.countClaimableByOwner(now);
  }

  async runOnce(workerCode: string, now = new Date()): Promise<{ claimed: boolean; job: GenerationJob | null }> {
    const job = await this.repository.claimNext(workerCode, now);
    if (!job) {
      return { claimed: false, job: null };
    }

    return this.runClaimedJob(job, workerCode, now);
  }

  async runOnceForOwner(
    ownerUserId: string,
    workerCode: string,
    now = new Date(),
  ): Promise<{ claimed: boolean; job: GenerationJob | null }> {
    const job = await this.repository.claimNextForOwner(ownerUserId, workerCode, now);
    if (!job) {
      return { claimed: false, job: null };
    }

    return this.runClaimedJob(job, workerCode, now);
  }

  private async runClaimedJob(
    job: GenerationJob,
    workerCode: string,
    now: Date,
  ): Promise<{ claimed: boolean; job: GenerationJob | null }> {
    try {
      const result = await this.provider.generate({
        jobCode: job.code,
        ownerUserId: job.ownerUserId,
        operationCode: job.operationCode,
        input: job.input,
        metadata: job.metadata,
        providerOperationName: job.providerOperationName,
      });

      const completed = await this.repository.transition(job.code, {
        nextStatusCode: 'COMPLETED',
        output: {
          mediaUrl: result.mediaUrl,
          providerRequestId: result.providerRequestId,
          providerMediaId: result.providerMediaId ?? null,
          runtime: result.runtime ?? null,
          raw: result.raw,
        },
        providerOperationName: result.providerOperationName ?? result.providerRequestId,
        nextRunAt: null,
        modifiedBy: workerCode,
      });

      return { claimed: true, job: completed };
    } catch (error) {
      const decision = this.retryPolicy.classify(job, error, now);
      this.logJobFailure(job, workerCode, error, decision);
      const transitioned = await this.repository.transition(job.code, {
        nextStatusCode: decision.nextStatusCode,
        errorCode: decision.errorCode,
        errorMessage: decision.errorMessage,
        nextRunAt: decision.nextRunAt,
        retry: decision.retry,
        modifiedBy: workerCode,
      });

      return { claimed: true, job: transitioned };
    }
  }

  private logJobFailure(
    job: GenerationJob,
    workerCode: string,
    error: unknown,
    decision: ReturnType<GenerationRetryPolicyService['classify']>,
  ): void {
    this.logger.error('Generation job failed', JSON.stringify(this.redactSecrets({
      workerCode,
      job: {
        code: job.code,
        ownerUserId: job.ownerUserId,
        operationCode: job.operationCode,
        statusCode: job.statusCode,
        input: job.input,
        metadata: job.metadata,
        retry: job.retry,
        providerOperationName: job.providerOperationName,
      },
      error: this.serializeError(error),
      decision,
    }), null, 2));
  }

  private serializeError(error: unknown): unknown {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return error;
  }

  private redactSecrets(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redactSecrets(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    const output: Record<string, unknown> = {};
    for (const [key, nestedValue] of Object.entries(value)) {
      output[key] = this.isSensitiveKey(key) ? '[REDACTED]' : this.redactSecrets(nestedValue);
    }
    return output;
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase().replace(/[_-]/g, '');
    return [
      'authorization',
      'cookie',
      'accesstoken',
      'captchatoken',
      'recaptchatoken',
      'devicetoken',
      'token',
    ].includes(normalized);
  }
}
