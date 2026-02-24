import { IsString, Length } from 'class-validator';

export class AcceptInviteDto {
  @IsString()
  @Length(20, 200)
  token!: string;
}
