import { IsEmail, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { WORKSPACE_ROLES } from '../../auth/rbac/roles';
import type { WorkspaceRole } from '../../auth/rbac/roles';

export class CreateInviteDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsIn(WORKSPACE_ROLES)
  role?: WorkspaceRole;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  expiresInDays?: number;
}
