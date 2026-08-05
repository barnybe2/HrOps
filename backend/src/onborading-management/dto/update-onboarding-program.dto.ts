import {
  IsString,
  IsOptional,
  IsUUID,
  IsInt,
  IsArray,
  ValidateNested,
  IsBoolean,
  IsIn,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ProgramTaskDto,
  ProgramDocumentRequirementDto,
  ProgramReviewLinkDto,
} from './create-onboarding-program.dto';

export class UpdateOnboardingProgramDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  duration_days?: number;

  @IsOptional()
  @IsUUID()
  onboarding_coordinator_node_id?: string;

  @IsOptional()
  @IsUUID()
  onboarding_coordinator_employee_id?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramTaskDto)
  tasks?: ProgramTaskDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramDocumentRequirementDto)
  document_requirements?: ProgramDocumentRequirementDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramReviewLinkDto)
  review_links?: ProgramReviewLinkDto[];
}
