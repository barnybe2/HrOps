import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsUUID,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export const VALID_ANSWER_TYPES = [
  'TEXT',
  'TEXTAREA',
  'NUMBER',
  'DATE',
  'SINGLE_SELECT',
  'MULTI_SELECT',
  'RATING',
] as const;

export class QuestionOptionDto {
  @IsOptional()
  @IsUUID()
  id?: string; // For upsert operations

  @IsString()
  @Max(100)
  option_value: string;

  @IsString()
  @Max(255)
  option_label: string;

  @IsInt()
  @Min(0)
  display_order: number;
}

export class ReviewQuestionDto {
  @IsOptional()
  @IsUUID()
  id?: string; // For upsert operations

  @IsString()
  @Max(1000)
  question: string;

  @IsString()
  @IsIn(VALID_ANSWER_TYPES)
  answer_type: string;

  @IsOptional()
  @IsBoolean()
  is_required?: boolean;

  @IsInt()
  @Min(1)
  sequence_no: number;

  @IsOptional()
  @IsString()
  @Max(500)
  help_text?: string;

  @IsOptional()
  @IsUUID()
  responding_program_task_id?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];
}

export class CreateReviewTemplateDto {
  @IsString()
  @Max(50)
  code: string;

  @IsString()
  @Max(150)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1)
  @Max(365)
  trigger_after_days: number;

  @IsOptional()
  @IsString()
  @IsIn(['AFTER_DAYS', 'ON_COMPLETION', 'TASK_BASED'])
  trigger_type?: string;

  @IsOptional()
  @IsBoolean()
  is_mandatory?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReviewQuestionDto)
  questions?: ReviewQuestionDto[];
}
