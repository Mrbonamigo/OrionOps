import { Module } from '@nestjs/common';
import { PrismaModule } from '../db/prisma.module';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

/**
 * Audit feature module.
 */
@Module({
  imports: [PrismaModule],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
