import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateNodeDto {
  @IsOptional()
  @IsUUID()
  parent_node_id?: string;

  @IsUUID()
  node_type_id: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
