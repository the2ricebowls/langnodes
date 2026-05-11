import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RuntimeModule } from '../runtime/runtime.module';
import { LangflowApiKeyGuard } from '../../common/guards/langflow-api-key.guard';
import { GENERATION_JOB_REPOSITORY, GENERATION_PROVIDER } from './jobs.tokens';
import { GenerationsController } from './controllers/generations.controller';
import { InMemoryGenerationJobRepository } from './repositories/in-memory-generation-job.repository';
import { PostgresGenerationJobRepository } from './repositories/postgres-generation-job.repository';
import { GoogleFlowProviderService } from './providers/google-flow-provider.service';
import { GenerationJobsService } from './services/generation-jobs.service';
import { GenerationQueueService } from './services/generation-queue.service';
import { GenerationRetryPolicyService } from './services/generation-retry-policy.service';
import { GenerationWorkerService } from './services/generation-worker.service';
import { JobWaiterService } from './services/job-waiter.service';

@Module({
  imports: [RuntimeModule],
  controllers: [GenerationsController],
  providers: [
    LangflowApiKeyGuard,
    GenerationJobsService,
    GenerationQueueService,
    GoogleFlowProviderService,
    {
      provide: GENERATION_PROVIDER,
      useExisting: GoogleFlowProviderService,
    },
    {
      provide: GENERATION_JOB_REPOSITORY,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('LANGFLOW_VEO_DATABASE_URL')?.trim();
        if (databaseUrl) {
          return new PostgresGenerationJobRepository(databaseUrl);
        }

        return new InMemoryGenerationJobRepository();
      },
    },
    {
      provide: GenerationRetryPolicyService,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => new GenerationRetryPolicyService({
        baseDelayMs: positiveInteger(configService.get<string>('LANGFLOW_VEO_RETRY_BASE_DELAY_MS'), 30_000),
        maxAttempts: positiveInteger(configService.get<string>('LANGFLOW_VEO_MAX_RETRY_ATTEMPTS'), 3),
        maxDelayMs: positiveInteger(configService.get<string>('LANGFLOW_VEO_RETRY_MAX_DELAY_MS'), 300_000),
        resourceWaitDelayMs: positiveInteger(configService.get<string>('LANGFLOW_VEO_RESOURCE_WAIT_DELAY_MS'), 10_000),
      }),
    },
    {
      provide: GenerationWorkerService,
      inject: [GENERATION_JOB_REPOSITORY, GENERATION_PROVIDER, GenerationRetryPolicyService],
      useFactory: (
        repository: InMemoryGenerationJobRepository | PostgresGenerationJobRepository,
        provider: GoogleFlowProviderService,
        retryPolicy: GenerationRetryPolicyService,
      ) => new GenerationWorkerService(repository, provider, retryPolicy),
    },
    {
      provide: JobWaiterService,
      inject: [GENERATION_JOB_REPOSITORY],
      useFactory: (repository: InMemoryGenerationJobRepository | PostgresGenerationJobRepository) => (
        new JobWaiterService(repository)
      ),
    },
  ],
})
export class JobsModule {}

function positiveInteger(rawValue: string | undefined, fallback: number): number {
  const value = Number(rawValue);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}
