import { OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import {
  CreateGenerationJobInput,
  GenerationJob,
  GenerationJobRepository,
  TransitionGenerationJobInput,
} from '../interfaces/generation-job.interface';

interface GenerationJobRow {
  code: string;
  owner_user_id: string;
  operation_code: string;
  status_code: string;
  input_json: Record<string, unknown>;
  output_json: Record<string, unknown>;
  metadata_json: Record<string, unknown>;
  retry_json: Record<string, unknown>;
  idempotency_key: string | null;
  provider_operation_name: string | null;
  last_error_code: string | null;
  last_error_message: string | null;
  next_run_at: string | null;
  locked_by: string | null;
  locked_until: string | null;
  created_at: string;
  modified_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export class PostgresGenerationJobRepository implements GenerationJobRepository, OnModuleDestroy {
  private readonly pool: Pool;

  constructor(databaseUrl: string) {
    this.pool = new Pool({ connectionString: databaseUrl });
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async create(input: CreateGenerationJobInput): Promise<GenerationJob> {
    const result = await this.pool.query<GenerationJobRow>(
      `
        insert into langflow_veo.generation_job (
          owner_user_id,
          operation_code,
          input_json,
          metadata_json,
          idempotency_key
        )
        values ($1, $2, $3, $4, $5)
        on conflict (owner_user_id, idempotency_key)
          where idempotency_key is not null
        do update set modified_at = timezone('utc', now())
        returning *
      `,
      [
        input.ownerUserId,
        input.operationCode,
        input.input,
        input.metadata ?? {},
        input.idempotencyKey ?? null,
      ],
    );

    return this.mapRow(this.requireRow(result.rows, 'Generation job was not created'));
  }

  async findByCode(jobCode: string): Promise<GenerationJob | null> {
    const result = await this.pool.query<GenerationJobRow>(
      `select * from langflow_veo.generation_job where code = upper($1) limit 1`,
      [jobCode],
    );

    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async countClaimable(now: Date): Promise<number> {
    const result = await this.pool.query<{ count: string }>(
      `
        select count(*)::text as count
        from langflow_veo.generation_job
        where status_code in ('QUEUED', 'RETRYING')
          and (next_run_at is null or next_run_at <= $1)
          and (locked_until is null or locked_until <= $1)
      `,
      [now.toISOString()],
    );

    return Number(result.rows[0]?.count ?? 0);
  }

  async countClaimableByOwner(now: Date): Promise<Array<{ ownerUserId: string; count: number }>> {
    const result = await this.pool.query<{ owner_user_id: string; count: string }>(
      `
        select owner_user_id, count(*)::text as count
        from langflow_veo.generation_job
        where status_code in ('QUEUED', 'RETRYING')
          and (next_run_at is null or next_run_at <= $1)
          and (locked_until is null or locked_until <= $1)
        group by owner_user_id
      `,
      [now.toISOString()],
    );

    return result.rows.map((row) => ({
      ownerUserId: row.owner_user_id,
      count: Number(row.count),
    }));
  }

  async claimNext(workerCode: string, now: Date, leaseSeconds = 300): Promise<GenerationJob | null> {
    const result = await this.pool.query<GenerationJobRow>(
      `
        with candidate as (
          select code
          from langflow_veo.generation_job
          where status_code in ('QUEUED', 'RETRYING')
            and (next_run_at is null or next_run_at <= $2)
            and (locked_until is null or locked_until <= $2)
          order by created_at asc
          limit 1
          for update skip locked
        )
        update langflow_veo.generation_job job
        set status_code = 'RUNNING',
            locked_by = upper($1),
            locked_until = $2::timestamptz + make_interval(secs => $3),
            started_at = coalesce(job.started_at, $2),
            modified_at = $2
        from candidate
        where job.code = candidate.code
        returning job.*
      `,
      [workerCode, now.toISOString(), leaseSeconds],
    );

    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async claimNextForOwner(
    ownerUserId: string,
    workerCode: string,
    now: Date,
    leaseSeconds = 300,
  ): Promise<GenerationJob | null> {
    const result = await this.pool.query<GenerationJobRow>(
      `
        with candidate as (
          select code
          from langflow_veo.generation_job
          where owner_user_id = $4
            and status_code in ('QUEUED', 'RETRYING')
            and (next_run_at is null or next_run_at <= $2)
            and (locked_until is null or locked_until <= $2)
          order by created_at asc
          limit 1
          for update skip locked
        )
        update langflow_veo.generation_job job
        set status_code = 'RUNNING',
            locked_by = upper($1),
            locked_until = $2::timestamptz + make_interval(secs => $3),
            started_at = coalesce(job.started_at, $2),
            modified_at = $2
        from candidate
        where job.code = candidate.code
        returning job.*
      `,
      [workerCode, now.toISOString(), leaseSeconds, ownerUserId],
    );

    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async transition(jobCode: string, input: TransitionGenerationJobInput): Promise<GenerationJob> {
    const result = await this.pool.query<GenerationJobRow>(
      `
        update langflow_veo.generation_job
        set status_code = $2,
            output_json = coalesce($3::jsonb, output_json),
            metadata_json = coalesce(metadata_json || $4::jsonb, metadata_json),
            retry_json = coalesce($5::jsonb, retry_json),
            provider_operation_name = coalesce($6, provider_operation_name),
            last_error_code = case
              when $2 = 'COMPLETED' then null
              when $10 then $7
              else last_error_code
            end,
            last_error_message = case
              when $2 = 'COMPLETED' then null
              when $11 then $8
              else last_error_message
            end,
            next_run_at = $9::timestamptz,
            locked_by = case when $2 in ('QUEUED', 'RETRYING', 'COMPLETED', 'FAILED', 'CANCELLED') then null else locked_by end,
            locked_until = case when $2 in ('QUEUED', 'RETRYING', 'COMPLETED', 'FAILED', 'CANCELLED') then null else locked_until end,
            completed_at = case when $2 = 'COMPLETED' then timezone('utc', now()) else completed_at end,
            modified_at = timezone('utc', now())
        where code = upper($1)
        returning *
      `,
      [
        jobCode,
        input.nextStatusCode,
        input.output ? JSON.stringify(input.output) : null,
        JSON.stringify(input.metadata ?? {}),
        input.retry ? JSON.stringify(input.retry) : null,
        input.providerOperationName ?? null,
        input.errorCode ?? null,
        input.errorMessage ?? null,
        input.nextRunAt ?? null,
        Object.prototype.hasOwnProperty.call(input, 'errorCode'),
        Object.prototype.hasOwnProperty.call(input, 'errorMessage'),
      ],
    );

    return this.mapRow(this.requireRow(result.rows, 'Generation job was not transitioned'));
  }

  private requireRow(rows: GenerationJobRow[], message: string): GenerationJobRow {
    const row = rows[0];
    if (!row) {
      throw new Error(message);
    }

    return row;
  }

  private mapRow(row: GenerationJobRow): GenerationJob {
    return {
      code: row.code,
      ownerUserId: row.owner_user_id,
      operationCode: row.operation_code as GenerationJob['operationCode'],
      statusCode: row.status_code as GenerationJob['statusCode'],
      input: row.input_json ?? {},
      output: row.output_json ?? {},
      metadata: row.metadata_json ?? {},
      retry: {
        attemptCount: typeof row.retry_json?.attemptCount === 'number' ? row.retry_json.attemptCount : 0,
        ...row.retry_json,
      },
      idempotencyKey: row.idempotency_key,
      providerOperationName: row.provider_operation_name,
      lastErrorCode: row.last_error_code,
      lastErrorMessage: row.last_error_message,
      nextRunAt: row.next_run_at,
      lockedBy: row.locked_by,
      lockedUntil: row.locked_until,
      createdAt: row.created_at,
      modifiedAt: row.modified_at,
      startedAt: row.started_at,
      completedAt: row.completed_at,
    };
  }
}
