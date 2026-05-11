import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class WaitForJobDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  timeoutMs?: number;
}
