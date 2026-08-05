import { IsString, IsOptional } from 'class-validator';

export class CloneProgramDto {
  @IsString()
  new_code: string;

  @IsString()
  new_name: string;

  @IsOptional()
  @IsString()
  description?: string;
}