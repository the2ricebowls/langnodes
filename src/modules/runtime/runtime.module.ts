import { Module } from '@nestjs/common';
import { LangflowApiKeyGuard } from '../../common/guards/langflow-api-key.guard';
import { RuntimePairingController } from './controllers/runtime-pairing.controller';
import { RuntimeClientGateway } from './gateways/runtime-client.gateway';
import { RuntimeClientRegistryService } from './services/runtime-client-registry.service';
import { RuntimeDeviceTokenService } from './services/runtime-device-token.service';
import { RuntimeMaterialService } from './services/runtime-material.service';
import { RuntimePairingService } from './services/runtime-pairing.service';

@Module({
  controllers: [RuntimePairingController],
  providers: [
    LangflowApiKeyGuard,
    RuntimeClientGateway,
    RuntimeClientRegistryService,
    RuntimeDeviceTokenService,
    RuntimeMaterialService,
    RuntimePairingService,
  ],
  exports: [RuntimeClientRegistryService, RuntimeMaterialService],
})
export class RuntimeModule {}
