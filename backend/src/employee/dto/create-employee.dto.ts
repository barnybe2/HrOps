import {
  IsString,
  IsOptional,
  IsUUID,
  IsDateString,
  IsEmail,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  first_name: string;

  @IsOptional()
  @IsString()
  middle_name?: string;

  @IsString()
  last_name: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsDateString()
  birth_date?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone_number?: string;

  @IsOptional()
  @IsString()
  national_id?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  emergency_contact_name?: string;

  @IsOptional()
  @IsString()
  emergency_contact_phone?: string;

  @IsDateString()
  hire_date: string;

  @IsOptional()
  @IsDateString()
  probation_end_date?: string;

  @IsOptional()
  @IsUUID()
  employee_status_id?: string;

  @IsUUID()
  organization_node_id: string;

  @IsUUID()
  organization_role_type_id: string;

  @IsUUID()
  current_position_id: string;

  @IsOptional()
  @IsUUID()
  supervisor_employee_id?: string;

  @IsOptional()
  @IsString()
  manual_employee_code?: string;

  @IsOptional()
  @IsString()
  profile_image_url?: string;

  @IsOptional()
  @IsString()
  hire_type?: string;

  @IsOptional()
  @IsString()
  tin_number?: string;

  @IsOptional()
  @IsString()
  pension_number?: string;
}
