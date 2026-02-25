import { Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [RealtimeModule],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
