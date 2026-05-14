import { IsISO8601, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class RuntimeSnapshotDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  runtimeSourceKey!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  browserId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tabId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  loggedInEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  pageUrl?: string;

  @IsString()
  @Matches(/\S/)
  cookieValue!: string;

  @IsString()
  @Matches(/\S/)
  accessToken!: string;

  @IsOptional()
  @IsObject()
  headers?: Record<string, string>;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  userAgent?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  userPaygateTier?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  maxConcurrentJobs?: number;

  @IsOptional()
  @IsISO8601()
  snapshotAt?: string;
}
