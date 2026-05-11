import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LangflowApiKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.configService.get<string>('LANGFLOW_VEO_API_KEY')?.trim();
    if (!expected) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | string[] | undefined> }>();
    const rawHeader = request.headers['x-langflow-veo-key'];
    const actual = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    if (actual === expected) {
      return true;
    }

    throw new UnauthorizedException('LANGFLOW_VEO_API_KEY_REQUIRED');
  }
}
