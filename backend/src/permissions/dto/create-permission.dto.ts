import { IsString, IsOptional } from 'class-validator';

export class CreatePermissionDto {
  @IsString()
  name!: string;

  @IsString()
  code!: string;

  @IsString()
  module_name!: string;

  @IsOptional()
  description?: string;
}
