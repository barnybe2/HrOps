import { IsUUID, IsOptional, IsDateString } from 'class-validator';

export class AssignOnboardingDto {
  @IsUUID()
  employee_id: string;

  @IsUUID()
  onboarding_program_id: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsUUID()
  coordinator_employee_id?: string;
}
