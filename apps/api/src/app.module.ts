import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, seconds } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';
import { MembersModule } from './members/members.module';
import { ProjectsModule } from './projects/projects.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { AuditModule } from './audit/audit.module';
import { RealtimeModule } from './realtime/realtime.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { TasksModule } from './tasks/tasks.module';

import { ThrottlerAuthGuard } from './common/guards/throttler-auth.guard';
import { RolesGuard } from './auth/rbac/roles.guard';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: seconds(60), limit: 120 }],
      storage: new ThrottlerStorageRedisService(process.env.REDIS_URL!),
    }),

    AuthModule,
    MembersModule,
    ProjectsModule,
    WorkspacesModule,
    AuditModule,
    RealtimeModule,
    ApiKeysModule,
    TasksModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,

    // 1) Rate limit (Redis) — global
    {
      provide: APP_GUARD,
      useClass: ThrottlerAuthGuard,
    },

    // 2) RBAC role enforcement for session requests — global
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
