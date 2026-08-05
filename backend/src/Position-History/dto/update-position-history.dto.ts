import { IsString, IsOptional, IsUUID, IsDateString } from 'class-validator';

export class UpdatePositionHistoryDto {
  @IsOptional()
  @IsUUID()
  position_id?: string;

  @IsOptional()
  @IsUUID()
  organization_node_id?: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  change_type?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
