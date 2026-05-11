import { GenerationJob, GenerationJobRepository } from '../interfaces/generation-job.interface';

const TERMINAL_STATUSES = new Set(['COMPLETED', 'FAILED', 'CANCELLED']);

export class JobWaiterService {
  private readonly listeners = new Map<string, Set<() => void>>();

  constructor(private readonly repository: GenerationJobRepository) {}

  async waitForTerminal(jobCode: string, timeoutMs: number): Promise<GenerationJob> {
    const current = await this.repository.findByCode(jobCode);
    if (!current) {
      throw new Error(`Generation job not found: ${jobCode}`);
    }
    if (TERMINAL_STATUSES.has(current.statusCode)) {
      return current;
    }

    return new Promise((resolve, reject) => {
      const onChange = async () => {
        const job = await this.repository.findByCode(jobCode);
        if (job && TERMINAL_STATUSES.has(job.statusCode)) {
          cleanup();
          resolve(job);
        }
      };
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('JOB_WAIT_TIMEOUT'));
      }, timeoutMs);
      const cleanup = () => {
        clearTimeout(timeout);
        this.listeners.get(jobCode)?.delete(onChange);
      };

      const listeners = this.listeners.get(jobCode) ?? new Set<() => void>();
      listeners.add(onChange);
      this.listeners.set(jobCode, listeners);
    });
  }

  notify(jobCode: string): void {
    for (const listener of this.listeners.get(jobCode) ?? []) {
      listener();
    }
  }
}
