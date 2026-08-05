import { IsString, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CreateNodeTypeDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  code: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  hierarchy_order: number;
}
