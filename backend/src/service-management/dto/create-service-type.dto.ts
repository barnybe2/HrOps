import {
  IsString,
  IsBoolean,
  IsOptional,
  IsInt,
  Min,
  MaxLength,
} from 'class-validator';

export class CreateServiceTypeDto {
  @IsString()
  @MaxLength(150)
  name: string;

  @IsString()
  @MaxLength(100)
  code: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsBoolean()
  @IsOptional()
  requires_approval?: boolean = true;

  @IsBoolean()
  @IsOptional()
  auto_generate?: boolean = false;

  @IsBoolean()
  @IsOptional()
  requires_hr_function_head_approval?: boolean = false;

  @IsBoolean()
  @IsOptional()
  allow_multiple_active_requests?: boolean = true;

  @IsBoolean()
  @IsOptional()
  requires_previous_revocation?: boolean = false;

  @IsInt()
  @Min(1)
  @IsOptional()
  validity_period_days?: number;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean = true;
}
