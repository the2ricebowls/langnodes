import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RuntimeClientRegistryService } from '../../runtime/services/runtime-client-registry.service';
import { GenerationWorkerService } from './generation-worker.service';
import { JobWaiterService } from './job-waiter.service';

@Injectable()
export class GenerationQueueService implements OnModuleInit, OnModuleDestroy {
  private timer: ReturnType<typeof setInterval> | null = null;
  private activeWorkers = 0;
  private drainScheduled = false;
  private unsubscribeRuntimeAvailable: (() => void) | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly workerService: GenerationWorkerService,
    private readonly jobWaiterService: JobWaiterService,
    private readonly runtimeClientRegistryService: RuntimeClientRegistryService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get<string>('LANGFLOW_VEO_WORKER_ENABLED')?.toLowerCase() === 'false') {
      return;
    }

    this.timer = setInterval(() => this.kick(), this.intervalMs());
    this.unsubscribeRuntimeAvailable = this.runtimeClientRegistryService.onRuntimeAvailable(() => this.kick());
    this.kick();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.unsubscribeRuntimeAvailable?.();
    this.unsubscribeRuntimeAvailable = null;
  }

  kick(): void {
    this.scheduleDrain();
  }

  private scheduleDrain(): void {
    if (this.drainScheduled) {
      return;
    }

    this.drainScheduled = true;
    setImmediate(() => void this.drain());
  }

  private async drain(): Promise<void> {
    this.drainScheduled = false;
    if (this.runtimeScopeMode() === 'shared') {
      await this.drainSharedRuntimePool();
      return;
    }

    const claimableByOwner = await this.workerService.countClaimableByOwner();
    for (const ownerQueue of claimableByOwner) {
      const availableCapacity = this.runtimeClientRegistryService.summarizeCapacity({
        ownerUserId: ownerQueue.ownerUserId,
        runtimeScopeMode: 'owner',
      }).availableCapacity;
      const slotCount = Math.min(ownerQueue.count, availableCapacity);
      for (let index = 0; index < slotCount; index += 1) {
        this.startWorkerSlot(ownerQueue.ownerUserId);
      }
    }
  }

  private async drainSharedRuntimePool(): Promise<void> {
    const claimableCount = await this.workerService.countClaimable();
    const availableCapacity = this.runtimeClientRegistryService.summarizeCapacity({
      runtimeScopeMode: 'shared',
    }).availableCapacity;
    const slotCount = Math.min(claimableCount, availableCapacity);
    for (let index = 0; index < slotCount; index += 1) {
      this.startWorkerSlot();
    }
  }

  private startWorkerSlot(ownerUserId?: string): void {
    this.activeWorkers += 1;
    void this.runWorkerSlot(ownerUserId).finally(() => {
      this.activeWorkers = Math.max(0, this.activeWorkers - 1);
    });
  }

  private async runWorkerSlot(ownerUserId?: string): Promise<void> {
    while (true) {
      const result = ownerUserId
        ? await this.workerService.runOnceForOwner(ownerUserId, this.workerCode())
        : await this.workerService.runOnce(this.workerCode());
      if (!result.claimed || !result.job) {
        return;
      }

      this.jobWaiterService.notify(result.job.code);
    }
  }

  private intervalMs(): number {
    const configured = Number(this.configService.get<string>('LANGFLOW_VEO_WORKER_INTERVAL_MS'));
    return Number.isInteger(configured) && configured >= 1000 ? configured : 5000;
  }

  private workerCode(): string {
    return this.configService.get<string>('LANGFLOW_VEO_WORKER_CODE')?.trim() || 'LANGFLOW_VEO_WORKER';
  }

  private runtimeScopeMode(): 'owner' | 'shared' {
    return this.configService.get<string>('LANGFLOW_VEO_RUNTIME_SCOPE_MODE')?.trim().toLowerCase() === 'shared'
      ? 'shared'
      : 'owner';
  }
}
