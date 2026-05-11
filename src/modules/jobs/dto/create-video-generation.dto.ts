import { IsBoolean, IsInt, IsObject, IsOptional, IsPositive, IsString, Matches, MaxLength } from 'class-validator';

export class CreateVideoGenerationDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  ownerUserId!: string;

  @IsString()
  @Matches(/\S/)
  prompt!: string;

  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/|data:image\/)/i, { message: 'imageUrl must be an HTTP(S) URL or image data URL' })
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  aspectRatio?: string;

  @IsOptional()
  @IsInt()
  seed?: number;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  runtimePrincipalEmail?: string;

  @IsOptional()
  @IsBoolean()
  wait?: boolean;

  @IsOptional()
  @IsInt()
  @IsPositive()
  timeoutMs?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  idempotencyKey?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
