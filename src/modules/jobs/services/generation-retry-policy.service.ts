import { GenerationJob, GenerationJobStatusCode } from '../interfaces/generation-job.interface';

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BASE_DELAY_MS = 30_000;
const DEFAULT_MAX_DELAY_MS = 300_000;
const DEFAULT_RESOURCE_WAIT_DELAY_MS = 10_000;

const RETRYABLE_CODES = new Set([
  'FLOW_VEO_CAPTCHA_REJECTED',
  'FLOW_VEO_RUNTIME_UNAVAILABLE',
  'PROVIDER_TEMPORARY_ERROR',
  'TOKEN_ACQUISITION_FAILED',
]);

const RESOURCE_WAIT_CODES = new Set([
  'RATE_LIMITED',
  'RUNTIME_CAPACITY_UNAVAILABLE',
  'RUNTIME_DEVICE_REQUIRED',
]);

const USER_ACTION_CODES = new Set([
  'COOKIE_INVALID',
  'COOKIE_MISSING',
  'PROVIDER_FATAL_ERROR',
  'INVALID_INPUT',
]);

export interface RetryPolicyOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  resourceWaitDelayMs?: number;
}

export interface RetryDecision {
  nextStatusCode: Extract<GenerationJobStatusCode, 'RETRYING' | 'FAILED'>;
  errorCode: string;
  errorMessage: string;
  nextRunAt: string | null;
  retry: {
    attemptCount: number;
    exhausted: boolean;
    lastErrorCode: string;
    lastErrorMessage: string;
    maxAttempts: number;
    nextRunAt: string | null;
    resourceWait: boolean;
    retryable: boolean;
  };
}

export class GenerationRetryPolicyService {
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly resourceWaitDelayMs: number;

  constructor(options: RetryPolicyOptions = {}) {
    this.maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
    this.maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
    this.resourceWaitDelayMs = options.resourceWaitDelayMs ?? DEFAULT_RESOURCE_WAIT_DELAY_MS;
  }

  classify(job: GenerationJob, error: unknown, now: Date): RetryDecision {
    const failure = this.normalizeFailure(error);
    if (this.isResourceWait(failure.errorCode)) {
      const nextRunAt = new Date(now.getTime() + this.resourceWaitDelayMs).toISOString();
      return {
        ...failure,
        nextStatusCode: 'RETRYING',
        nextRunAt,
        retry: {
          attemptCount: job.retry.attemptCount ?? 0,
          exhausted: false,
          lastErrorCode: failure.errorCode,
          lastErrorMessage: failure.errorMessage,
          maxAttempts: this.maxAttempts,
          nextRunAt,
          resourceWait: true,
          retryable: true,
        },
      };
    }

    const retryable = this.isRetryable(failure.errorCode, failure.errorMessage);
    const attemptCount = retryable ? (job.retry.attemptCount ?? 0) + 1 : (job.retry.attemptCount ?? 0);
    const exhausted = retryable && attemptCount > this.maxAttempts;

    if (!retryable || exhausted) {
      return {
        ...failure,
        nextStatusCode: 'FAILED',
        nextRunAt: null,
        retry: {
          attemptCount,
          exhausted,
          lastErrorCode: failure.errorCode,
          lastErrorMessage: failure.errorMessage,
          maxAttempts: this.maxAttempts,
          nextRunAt: null,
          resourceWait: false,
          retryable,
        },
      };
    }

    const nextRunAt = new Date(now.getTime() + this.delayMs(attemptCount)).toISOString();
    return {
      ...failure,
      nextStatusCode: 'RETRYING',
      nextRunAt,
      retry: {
        attemptCount,
        exhausted: false,
        lastErrorCode: failure.errorCode,
        lastErrorMessage: failure.errorMessage,
        maxAttempts: this.maxAttempts,
        nextRunAt,
        resourceWait: false,
        retryable: true,
      },
    };
  }

  private normalizeFailure(error: unknown): { errorCode: string; errorMessage: string } {
    if (this.isRecord(error)) {
      const errorCode = typeof error.errorCode === 'string' ? error.errorCode : null;
      const message = typeof error.message === 'string' ? error.message : null;
      if (errorCode) {
        return {
          errorCode,
          errorMessage: message ?? errorCode,
        };
      }
    }

    if (error instanceof Error) {
      return {
        errorCode: this.inferCode(error.message),
        errorMessage: error.message,
      };
    }

    if (typeof error === 'string') {
      return {
        errorCode: this.inferCode(error),
        errorMessage: error,
      };
    }

    return {
      errorCode: 'PROVIDER_FATAL_ERROR',
      errorMessage: 'Generation failed',
    };
  }

  private inferCode(message: string): string {
    const normalized = message.toLowerCase();
    if (normalized.includes('public_error_unusual_activity') || normalized.includes('unusual activity')) {
      return 'RATE_LIMITED';
    }
    if (normalized.includes('captcha')) {
      return 'FLOW_VEO_CAPTCHA_REJECTED';
    }
    if (normalized.includes('timeout') || normalized.includes('temporar') || normalized.includes('unavailable')) {
      return 'PROVIDER_TEMPORARY_ERROR';
    }
    if (normalized.includes('rate') || normalized.includes('quota')) {
      return 'RATE_LIMITED';
    }
    return 'PROVIDER_FATAL_ERROR';
  }

  private isRetryable(errorCode: string, errorMessage: string): boolean {
    if (this.isResourceWait(errorCode)) {
      return true;
    }
    if (RETRYABLE_CODES.has(errorCode)) {
      return true;
    }
    if (USER_ACTION_CODES.has(errorCode)) {
      return false;
    }

    const normalized = errorMessage.toLowerCase();
    return normalized.includes('timeout') || normalized.includes('temporar') || normalized.includes('unavailable');
  }

  private isResourceWait(errorCode: string): boolean {
    return RESOURCE_WAIT_CODES.has(errorCode);
  }

  private delayMs(attemptCount: number): number {
    return Math.min(this.baseDelayMs * 2 ** Math.max(attemptCount - 1, 0), this.maxDelayMs);
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }
}
