import { IsString, IsOptional, IsUUID } from 'class-validator';

export class AssignEmployeeStatusDto {
  @IsUUID()
  employee_id: string;

  @IsUUID()
  status_id: string;

  @IsOptional()
  @IsString()
  archived_reason?: string;
}
