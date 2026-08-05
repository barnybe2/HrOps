import {
  IsString,
  IsOptional,
  IsUUID,
  IsDateString,
  IsNumber,
  IsPositive,
} from 'class-validator';

export class CreateCompensationDto {
  @IsUUID()
  employee_id: string;

  @IsNumber()
  @IsPositive()
  basic_salary: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;

  @IsOptional()
  @IsString()
  change_reason?: string;
}
