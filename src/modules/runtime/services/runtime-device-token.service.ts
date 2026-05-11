import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

export interface RuntimeDeviceTokenPayload {
  ownerUserId: string;
  browserId?: string | null;
  deviceName?: string | null;
  issuedAt: string;
}

@Injectable()
export class RuntimeDeviceTokenService {
  constructor(private readonly configService: ConfigService) {}

  sign(payload: Omit<RuntimeDeviceTokenPayload, 'issuedAt'>): string {
    const fullPayload: RuntimeDeviceTokenPayload = {
      ...payload,
      issuedAt: new Date().toISOString(),
    };
    const encodedPayload = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
    return `${encodedPayload}.${this.signature(encodedPayload)}`;
  }

  verify(token: string): RuntimeDeviceTokenPayload {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) {
      throw new UnauthorizedException('INVALID_RUNTIME_DEVICE_TOKEN');
    }

    const expected = this.signature(encodedPayload);
    if (!this.safeEquals(signature, expected)) {
      throw new UnauthorizedException('INVALID_RUNTIME_DEVICE_TOKEN');
    }

    let payload: RuntimeDeviceTokenPayload;
    try {
      payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as RuntimeDeviceTokenPayload;
    } catch {
      throw new UnauthorizedException('INVALID_RUNTIME_DEVICE_TOKEN');
    }
    if (!payload.ownerUserId?.trim()) {
      throw new UnauthorizedException('INVALID_RUNTIME_DEVICE_TOKEN');
    }

    return payload;
  }

  private signature(encodedPayload: string): string {
    return createHmac('sha256', this.secret()).update(encodedPayload).digest('base64url');
  }

  private secret(): string {
    return this.configService.get<string>('LANGFLOW_VEO_DEVICE_TOKEN_SECRET')?.trim()
      || this.configService.get<string>('LANGFLOW_VEO_API_KEY')?.trim()
      || 'local-langflow-veo-device-secret';
  }

  private safeEquals(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    if (leftBuffer.length !== rightBuffer.length) {
      return false;
    }

    return timingSafeEqual(leftBuffer, rightBuffer);
  }
}
