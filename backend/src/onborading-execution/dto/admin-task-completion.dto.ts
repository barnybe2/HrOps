import {
  IsUUID,
  IsString,
  IsOptional,
  IsEmail,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class AdminTaskCompletionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  @Matches(/^[a-zA-Z0-9._@-]+$/, {
    message:
      'Username can only contain letters, numbers, dots, underscores, @ and hyphens',
  })
  username: string;

  @IsUUID()
  role_id: string;

  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remarks?: string;
}
