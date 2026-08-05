import { IsUUID } from 'class-validator';

export class RevokeSessionDto {
  @IsUUID('4', { message: 'Session ID must be a valid UUID' })
  sessionId!: string;
}
