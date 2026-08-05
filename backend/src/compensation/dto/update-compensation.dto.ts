import {
  IsString,
  IsOptional,
  IsDateString,
  IsNumber,
  IsPositive,
  IsBoolean,
} from 'class-validator';

export class UpdateCompensationDto {
  @IsOptional()
  @IsNumber()
  @IsPositive()
  basic_salary?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;

  @IsOptional()
  @IsString()
  change_reason?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
