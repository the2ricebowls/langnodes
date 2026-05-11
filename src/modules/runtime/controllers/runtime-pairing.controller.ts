import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { LangflowApiKeyGuard } from '../../../common/guards/langflow-api-key.guard';
import { CreatePairingCodeDto } from '../dto/create-pairing-code.dto';
import { ExchangePairingCodeDto } from '../dto/exchange-pairing-code.dto';
import { RuntimeClientRegistryService } from '../services/runtime-client-registry.service';
import { RuntimePairingService } from '../services/runtime-pairing.service';

@Controller('v1/runtime')
export class RuntimePairingController {
  constructor(
    private readonly runtimePairingService: RuntimePairingService,
    private readonly runtimeClientRegistryService: RuntimeClientRegistryService,
  ) {}

  @Get('capacity')
  @UseGuards(LangflowApiKeyGuard)
  getCapacity(
    @Query('ownerUserId') ownerUserId?: string,
    @Query('runtimeScopeMode') runtimeScopeMode?: string,
  ) {
    return this.runtimeClientRegistryService.summarizeCapacity({
      ownerUserId: ownerUserId?.trim() || null,
      runtimeScopeMode: runtimeScopeMode?.trim().toLowerCase() === 'shared' ? 'shared' : 'owner',
    });
  }

  @Get('diagnostics')
  @UseGuards(LangflowApiKeyGuard)
  getDiagnostics(
    @Query('ownerUserId') ownerUserId?: string,
    @Query('runtimeScopeMode') runtimeScopeMode?: string,
  ) {
    return this.runtimeClientRegistryService.diagnoseRuntimes({
      ownerUserId: ownerUserId?.trim() || null,
      runtimeScopeMode: runtimeScopeMode?.trim().toLowerCase() === 'shared' ? 'shared' : 'owner',
    });
  }

  @Post('pairing-codes')
  @UseGuards(LangflowApiKeyGuard)
  createPairingCode(@Body() dto: CreatePairingCodeDto) {
    return this.runtimePairingService.create({
      ownerUserId: dto.ownerUserId,
      deviceName: dto.deviceName,
      expiresAt: dto.expiresAt,
    });
  }

  @Post('pairing-codes/exchange')
  exchangePairingCode(@Body() dto: ExchangePairingCodeDto) {
    return this.runtimePairingService.exchange(dto);
  }
}
