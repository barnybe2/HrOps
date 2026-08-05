import {
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BulkUploadRowDto } from './bulk-upload-row.dto';

export class BulkUploadSubmitDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkUploadRowDto)
  rows: BulkUploadRowDto[];
}