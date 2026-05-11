import { IsISO8601, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreatePairingCodeDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  ownerUserId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceName?: string;

  @IsOptional()
  @IsISO8601()
  expiresAt?: string;
}
