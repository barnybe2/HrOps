import {
  IsString,
  IsOptional,
  IsEmail,
  MaxLength,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

export class ITTaskCompletionDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @IsString()
  status: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  completion_percentage: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remarks?: string;
}