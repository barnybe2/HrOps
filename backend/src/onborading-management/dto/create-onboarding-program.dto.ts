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

export class ProgramTaskDependencyDto {
  @IsUUID()
  task_type_id: string;

  @IsString()
  @IsIn(['FS', 'SS', 'FF', 'SF'])
  dependency_type: string;
}

export class ProgramTaskDto {
  @IsUUID()
  task_type_id: string;

  @IsInt()
  @Min(1)
  sequence_no: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  due_after_days?: number;

  @IsOptional()
  @IsUUID()
  priority_id?: string;

  @IsOptional()
  @IsBoolean()
  is_mandatory?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProgramTaskDependencyDto)
  dependencies?: ProgramTaskDependencyDto[];
}

export class ProgramDocumentRequirementDto {
  @IsUUID()
  document_type_id: string;

  @IsOptional()
  @IsBoolean()
  is_mandatory?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  due_after_days?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;
}

export class QuestionTaskMappingDto {
  @IsUUID()
  question_id: string;

  @IsOptional()
  @IsUUID()
  responding_program_task_type_id?: string;
}

export class ProgramReviewLinkDto {
  @IsUUID()
  review_template_id: string;

  @IsOptional()
  @IsIn(['program', 'task', 'mixed'])
  link_scope?: string;

  @IsOptional()
  @IsUUID()
  linked_task_type_id?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionTaskMappingDto)
  question_task_mappings?: QuestionTaskMappingDto[];
}

export class CreateOnboardingProgramDto {
  @IsString()
  @MaxLength(50)
  code: string;

  @IsString()
  @MaxLength(150)
  name: string;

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
