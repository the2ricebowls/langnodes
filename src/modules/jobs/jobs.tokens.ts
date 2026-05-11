import { GenerationJobRepository } from './interfaces/generation-job.interface';
import { GenerationProvider } from './interfaces/generation-provider.interface';

export const GENERATION_JOB_REPOSITORY = Symbol('GENERATION_JOB_REPOSITORY');
export const GENERATION_PROVIDER = Symbol('GENERATION_PROVIDER');

export type GenerationJobRepositoryToken = GenerationJobRepository;
export type GenerationProviderToken = GenerationProvider;
