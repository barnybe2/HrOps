import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  MaxLength,
  Min,
  IsNotEmpty,
} from 'class-validator';

export class CreatePositionDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(150, { message: 'Title must be at most 150 characters' })
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Code must be at most 50 characters' })
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must be at most 500 characters' })
  description?: string;

  @IsInt({ message: 'Hierarchy rank must be an integer' })
  @Min(1, { message: 'Hierarchy rank must be at least 1' })
  hierarchy_rank: number;

  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Grade level must be at most 50 characters' })
  grade_level?: string;

  @IsOptional()
  @IsBoolean()
  is_managerial?: boolean;

  @IsOptional()
  @IsBoolean()
  is_executive?: boolean;

  @IsOptional()
  @IsInt({ message: 'Allowed headcount must be an integer' })
  @Min(1, { message: 'Allowed headcount must be at least 1' })
  allowed_headcount?: number;
}
