import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { LangflowVeoServerModule } from './langflow-veo-server.module';

async function bootstrap() {
  const app = await NestFactory.create(LangflowVeoServerModule);
  app.useGlobalPipes(new ValidationPipe({
    forbidNonWhitelisted: true,
    transform: true,
    whitelist: true,
  }));
  app.enableCors();
  app.enableShutdownHooks();

  const configService = app.get(ConfigService);
  const configuredPort = Number(configService.get<string>('LANGFLOW_VEO_PORT'));
  const port = Number.isFinite(configuredPort) && configuredPort > 0 ? configuredPort : 4010;
  await app.listen(port);
}

void bootstrap();
