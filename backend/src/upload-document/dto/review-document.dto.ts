import { IsString, IsOptional, IsIn, MaxLength } from 'class-validator';

export class ReviewDocumentDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED', 'PENDING'])
  status: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;
}
