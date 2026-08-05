import { IsString, IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class UsernamePatternDto {
  @IsString()
  code: string;

  @IsString()
  label: string;

  @IsString()
  pattern: string; // e.g., "{firstName}.{lastName}", "{firstName}", "{f}.{lastName}"

  @IsBoolean()
  @IsOptional()
  is_default?: boolean;
}

export class UsernameConfigDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UsernamePatternDto)
  patterns: UsernamePatternDto[];

  @IsString()
  @IsOptional()
  default_pattern_code?: string;
}