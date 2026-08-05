import {
  IsString,
  IsOptional,
  IsBoolean,
} from 'class-validator';

export class UpdateEmployeeStatusDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
