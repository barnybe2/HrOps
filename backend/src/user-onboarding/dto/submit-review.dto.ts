// src/user-onboarding/dto/submit-review.dto.ts

import {
  IsString,
  IsUUID,
  IsArray,
  ValidateNested,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ReviewAnswerDto {
  @IsUUID()
  @IsNotEmpty()
  questionId: string;

  @IsOptional()
  @IsString()
  answerText?: string;

  @IsOptional()
  @IsUUID()
  selectedOptionId?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  selectedOptionIds?: string[];
}

export class SubmitReviewDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReviewAnswerDto)
  answers: ReviewAnswerDto[];

  @IsOptional()
  @IsString()
  overallComment?: string;
}