import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateEmployeeStatusDto {
  @IsString()
  name: string;

  @IsString()
  code: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
