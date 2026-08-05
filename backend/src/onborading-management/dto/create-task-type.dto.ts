import {
  IsString,
  IsOptional,
  IsUUID,
  IsBoolean,
  IsNumber,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class CreateTaskTypeDto {
  @IsString()
  @Max(50)
  code: string;

  @IsString()
  @Max(150)
  name: string;

  @IsOptional()
  @IsString()
  @Max(1000)
  description?: string;

  @IsUUID()
  owner_node_id: string;

  @IsUUID()
  priority_id: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(1000)
  estimated_hours?: number;

  @IsOptional()
  @IsBoolean()
  requires_evidence?: boolean;

  @IsOptional()
  @IsBoolean()
  is_mandatory?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  default_due_days?: number;
}