// dto/revoke-service-request.dto.ts
import { IsUUID } from 'class-validator';

export class RevokeServiceRequestDto {
  @IsUUID()
  service_request_id: string;

  // The uploaded revocation letter arrives on req.file (multer memoryStorage)
  // and is validated by the FileInterceptor on the controller.
  // We don't declare it here because @nestjs/multer binds it before validation.
}
