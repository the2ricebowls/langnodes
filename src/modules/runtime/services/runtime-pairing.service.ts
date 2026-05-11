import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { ExchangePairingCodeDto } from '../dto/exchange-pairing-code.dto';
import { RuntimeDeviceTokenService } from './runtime-device-token.service';

interface PendingPairing {
  code: string;
  ownerUserId: string;
  deviceName: string | null;
  expiresAt: string;
}

const DEFAULT_PAIRING_TTL_MS = 10 * 60_000;

@Injectable()
export class RuntimePairingService {
  private readonly pendingByCode = new Map<string, PendingPairing>();

  constructor(private readonly runtimeDeviceTokenService: RuntimeDeviceTokenService) {}

  create(input: { ownerUserId: string; deviceName?: string | null; expiresAt?: string | null }) {
    const code = randomBytes(18).toString('base64url');
    const expiresAt = input.expiresAt ?? new Date(Date.now() + DEFAULT_PAIRING_TTL_MS).toISOString();
    const pairing: PendingPairing = {
      code,
      ownerUserId: input.ownerUserId,
      deviceName: input.deviceName ?? null,
      expiresAt,
    };
    this.pendingByCode.set(code, pairing);

    return {
      code,
      ownerUserId: pairing.ownerUserId,
      deviceName: pairing.deviceName,
      expiresAt,
    };
  }

  exchange(dto: ExchangePairingCodeDto) {
    const pairing = this.pendingByCode.get(dto.pairingCode);
    if (!pairing || Date.parse(pairing.expiresAt) <= Date.now()) {
      throw new NotFoundException('PAIRING_CODE_NOT_FOUND_OR_EXPIRED');
    }
    this.pendingByCode.delete(dto.pairingCode);

    return {
      deviceToken: this.runtimeDeviceTokenService.sign({
        ownerUserId: pairing.ownerUserId,
        browserId: dto.browserId ?? null,
        deviceName: pairing.deviceName,
      }),
      device: {
        ownerUserId: pairing.ownerUserId,
        browserId: dto.browserId ?? null,
        deviceName: pairing.deviceName,
        extensionVersion: dto.extensionVersion ?? null,
      },
    };
  }
}
