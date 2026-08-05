import { IsString, IsOptional, IsUUID, IsDateString } from 'class-validator';

export class CreatePositionHistoryDto {
  @IsUUID()
  employee_id: string;

  @IsUUID()
  position_id: string;

  @IsUUID()
  organization_node_id: string;

  @IsDateString()
  start_date: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsString()
  change_type: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
