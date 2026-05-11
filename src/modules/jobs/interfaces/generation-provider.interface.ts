import { GenerationOperationCode } from './generation-job.interface';

export interface GenerationProviderRequest {
  jobCode: string;
  ownerUserId: string;
  operationCode: GenerationOperationCode;
  input: Record<string, unknown>;
  metadata: Record<string, unknown>;
  providerOperationName?: string | null;
}

export interface GenerationProviderResult {
  mediaUrl: string | null;
  providerRequestId: string | null;
  providerOperationName?: string | null;
  providerMediaId?: string | null;
  runtime?: {
    runtimeSourceKey: string;
    browserId: string;
    runtimePrincipalEmail: string | null;
  } | null;
  raw: unknown;
}

export interface GenerationProvider {
  generate(request: GenerationProviderRequest): Promise<GenerationProviderResult>;
}
