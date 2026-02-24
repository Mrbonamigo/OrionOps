import { IsEnum } from 'class-validator';

export class UpdateMemberRoleDto {
  @IsEnum(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'])
  role!: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
}
