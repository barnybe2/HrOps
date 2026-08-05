import { IsString, IsOptional, IsUUID, IsDateString } from 'class-validator';

export class ChangeEmployeePositionDto {
  @IsUUID()
  employee_id: string;

  @IsUUID()
  new_position_id: string;

  @IsUUID()
  new_organization_node_id: string;

  @IsDateString()
  effective_date: string;

  @IsString()
  change_type: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
