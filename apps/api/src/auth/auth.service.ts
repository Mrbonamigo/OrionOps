import { Injectable } from '@nestjs/common';
import type { AuthUser } from './types/auth-user';

@Injectable()
export class AuthService {
  me(user: AuthUser) {
    return { ok: true, user };
  }
}
