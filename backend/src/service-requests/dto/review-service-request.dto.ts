// dto/review-service-request.dto.ts
import {
  IsString,
  IsIn,
  IsOptional,
  MaxLength,
  IsDateString,
} from 'class-validator';

export class ReviewServiceRequestDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED', 'PENDING_HR_HEAD'])
  status: 'APPROVED' | 'REJECTED' | 'PENDING_HR_HEAD';

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  rejection_reason?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  document_number?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  request_reference?: string;

  @IsDateString()
  @IsOptional()
  valid_from?: string;

  @IsDateString()
  @IsOptional()
  valid_to?: string;
}
