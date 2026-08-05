import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { BulkUploadRowDto } from './bulk-upload-row.dto';

export class BulkUploadCommitDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkUploadRowDto)
  rows: BulkUploadRowDto[];
}
