// dto/revocation-review.dto.ts
import { IsString, IsIn, IsOptional, MaxLength } from 'class-validator';

export class RevocationReviewDto {
  @IsString()
  @IsIn(['APPROVE', 'REJECT'])
  action: 'APPROVE' | 'REJECT';

  @IsString()
  @MaxLength(1000)
  @IsOptional()
  rejection_reason?: string;
}
