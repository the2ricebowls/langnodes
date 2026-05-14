import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RuntimeClientRecord } from '../interfaces/runtime-client.interface';
import { RuntimeMaterial } from '../interfaces/runtime-material.interface';
import { RuntimeClientRegistryService } from './runtime-client-registry.service';

const DEFAULT_PAYGATE_TIER = 'PAYGATE_TIER_TWO';

@Injectable()
export class RuntimeMaterialService {
  constructor(
    private readonly registry: RuntimeClientRegistryService,
    private readonly configService: ConfigService,
  ) {}

  async getRuntimeMaterial(input: {
    accountCode: string;
    ownerUserId: string;
    operationCode: string;
    needsCaptcha: boolean;
    runtimePrincipalValue?: string | null;
    timeoutMs?: number;
  }): Promise<RuntimeMaterial> {
    const client = this.registry.selectFreshClient({
      defaultMaxConcurrentJobs: this.defaultRuntimeCapacity(),
      ownerUserId: input.ownerUserId,
      runtimePrincipalValue: input.runtimePrincipalValue,
      runtimeScopeMode: this.runtimeScopeMode(),
    });

    if (!client) {
      throw {
        errorCode: 'RUNTIME_CAPACITY_UNAVAILABLE',
        message: 'No fresh user-owned Flow runtime capacity is available.',
      };
    }

    this.registry.incrementInFlight(client.runtimeSourceKey);
    try {
      const captchaToken = input.needsCaptcha
        ? await this.requestCaptchaToken(client, {
          accountCode: input.accountCode,
          operationCode: input.operationCode,
          timeoutMs: input.timeoutMs ?? 30_000,
        })
        : null;

      return {
        accountCode: input.accountCode,
        accessToken: client.snapshot.accessToken,
        browserId: client.browserId,
        captchaToken,
        cookieValue: client.snapshot.cookieValue,
        headers: client.snapshot.headers,
        requestedEmail: input.runtimePrincipalValue ?? null,
        resolvedEmail: client.snapshot.loggedInEmail ?? null,
        runtimeSourceKey: client.runtimeSourceKey,
        userAgent: client.snapshot.userAgent ?? null,
        userPaygateTier: this.normalizePaygateTier(client.snapshot.userPaygateTier),
      };
    } catch (error) {
      this.registry.decrementInFlight(client.runtimeSourceKey);
      this.registry.cooldownRuntime(
        client.runtimeSourceKey,
        new Date(Date.now() + 30_000),
        error instanceof Error ? error.message : 'runtime material failed',
      );
      throw error;
    }
  }

  releaseRuntimeMaterial(material: RuntimeMaterial): void {
    this.registry.decrementInFlight(material.runtimeSourceKey);
  }

  invalidate(input: {
    runtimeSourceKey?: string | null;
    browserId?: string | null;
    reason?: string | null;
    cooldownMs?: number;
  }): { invalidated: boolean } {
    if (input.runtimeSourceKey) {
      this.registry.cooldownRuntime(
        input.runtimeSourceKey,
        new Date(Date.now() + (input.cooldownMs ?? 60_000)),
        input.reason ?? 'runtime material invalidated',
      );
      return { invalidated: true };
    }

    return { invalidated: false };
  }

  private requestCaptchaToken(
    client: RuntimeClientRecord,
    input: { accountCode: string; operationCode: string; timeoutMs: number },
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject({ errorCode: 'TOKEN_ACQUISITION_FAILED', message: 'Captcha token request timed out' });
      }, input.timeoutMs);

      client.socket.emit('server:request-captcha', {
        accountCode: input.accountCode,
        operationCode: input.operationCode,
        runtimeSourceKey: client.runtimeSourceKey,
      }, (response: unknown) => {
        clearTimeout(timeout);
        if (response && typeof response === 'object' && 'captchaToken' in response) {
          const token = (response as { captchaToken?: unknown }).captchaToken;
          if (typeof token === 'string' && token.trim()) {
            resolve(token);
            return;
          }
        }

        reject({ errorCode: 'TOKEN_ACQUISITION_FAILED', message: 'Captcha token was not returned' });
      });
    });
  }

  private defaultRuntimeCapacity(): number {
    const value = Number(this.configService.get<string>('LANGFLOW_VEO_DEFAULT_RUNTIME_CAPACITY'));
    return Number.isInteger(value) && value > 0 ? value : 4;
  }

  private runtimeScopeMode(): 'owner' | 'shared' {
    return this.configService.get<string>('LANGFLOW_VEO_RUNTIME_SCOPE_MODE')?.trim().toLowerCase() === 'shared'
      ? 'shared'
      : 'owner';
  }

  private normalizePaygateTier(rawValue?: string | null): string {
    const normalized = rawValue?.trim().toUpperCase().replace(/[\s-]+/g, '_');
    if (!normalized) {
      return DEFAULT_PAYGATE_TIER;
    }

    return normalized.startsWith('PAYGATE_TIER_') ? normalized : `PAYGATE_${normalized}`;
  }
}
