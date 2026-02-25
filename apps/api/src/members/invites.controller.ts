import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../auth/types/auth-user';

import { MembersService } from './members.service';
import { AcceptInviteDto } from './dto/accept-invite.dto';

@Controller('invites')
@UseGuards(BetterAuthGuard)
export class InvitesController {
  constructor(private readonly members: MembersService) {}

  @Post('accept')
  async accept(@Body() body: AcceptInviteDto, @CurrentUser() user: AuthUser) {
    return this.members.acceptInvite({
      actorUserId: user.id,
      tokenRaw: body.token,
    });
  }
}
