import {
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsArray,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateDocumentTemplateDto {
  @IsUUID()
  service_type_id: string;

  @IsString()
  @MaxLength(200)
  template_name: string;

  @IsString()
  @MaxLength(100)
  template_code: string;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true; // default
  })
  is_default?: boolean = true;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return true; // default
  })
  is_active?: boolean = true;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return false; // default
  })
  requires_user_input?: boolean = false;

  @IsArray()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return [];
      }
    }
    return value || [];
  })
  user_input_fields?: any[] = [];
}
