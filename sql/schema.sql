create schema if not exists langflow_veo;

create sequence if not exists langflow_veo.generation_job_code_seq;

create table if not exists langflow_veo.generation_job (
  code text primary key default ('LFVJOB' || nextval('langflow_veo.generation_job_code_seq')),
  owner_user_id text not null,
  operation_code text not null,
  status_code text not null default 'QUEUED',
  input_json jsonb not null default '{}'::jsonb,
  output_json jsonb not null default '{}'::jsonb,
  metadata_json jsonb not null default '{}'::jsonb,
  retry_json jsonb not null default '{"attemptCount": 0}'::jsonb,
  idempotency_key text null,
  provider_operation_name text null,
  last_error_code text null,
  last_error_message text null,
  next_run_at timestamptz null,
  locked_by text null,
  locked_until timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  modified_at timestamptz not null default timezone('utc', now()),
  started_at timestamptz null,
  completed_at timestamptz null,
  constraint generation_job_input_object_chk check (jsonb_typeof(input_json) = 'object'),
  constraint generation_job_output_object_chk check (jsonb_typeof(output_json) = 'object'),
  constraint generation_job_metadata_object_chk check (jsonb_typeof(metadata_json) = 'object'),
  constraint generation_job_retry_object_chk check (jsonb_typeof(retry_json) = 'object')
);

create unique index if not exists generation_job_owner_idempotency_idx
  on langflow_veo.generation_job (owner_user_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists generation_job_claim_idx
  on langflow_veo.generation_job (status_code, next_run_at, locked_until, created_at);

create index if not exists generation_job_owner_status_idx
  on langflow_veo.generation_job (owner_user_id, status_code, created_at desc);
