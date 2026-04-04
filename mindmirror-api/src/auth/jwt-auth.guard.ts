import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any) {
    console.log('JWT handleRequest — err:', err?.message, 'user:', !!user, 'info:', info?.name);
    if (info?.name === 'TokenExpiredError') {
      throw new UnauthorizedException('Session expired');
    }
    if (err || !user) {
      throw err ?? new UnauthorizedException();
    }
    return user;
  }
}
