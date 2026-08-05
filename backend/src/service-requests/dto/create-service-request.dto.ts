import {
  IsString,
  IsUUID,
  IsOptional,
  IsObject,
  MaxLength,
} from 'class-validator';

export class CreateServiceRequestDto {
  @IsUUID()
  service_type_id: string;

  @IsUUID()
  @IsOptional()
  document_template_id?: string;

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  purpose?: string;

  @IsObject()
  @IsOptional()
  user_provided_data?: Record<string, any>;
}
