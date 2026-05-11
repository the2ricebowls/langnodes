import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ExchangePairingCodeDto {
  @IsString()
  @Matches(/\S/)
  @MinLength(4)
  @MaxLength(120)
  pairingCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  browserId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  extensionVersion?: string;
}
