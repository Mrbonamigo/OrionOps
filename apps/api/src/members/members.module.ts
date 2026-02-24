import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MembersService } from './members.service';
import { WorkspaceMembersController } from './workspace-members.controller';
import { InvitesController } from './invites.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [WorkspaceMembersController, InvitesController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
