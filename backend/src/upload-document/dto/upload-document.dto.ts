import { IsString, IsOptional, IsUUID, IsDateString, MaxLength } from 'class-validator';

export class UploadDocumentDto {
  @IsUUID()
  employee_id: string;

  @IsUUID()
  document_type_id: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  document_number?: string;

  @IsDateString()
  @IsOptional()
  issue_date?: string;

  @IsDateString()
  @IsOptional()
  expiry_date?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;
}
