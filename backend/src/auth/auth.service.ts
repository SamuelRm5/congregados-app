import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  login(password: string) {
    const expected = this.configService.getOrThrow<string>('ACCESS_PASSWORD');
    // Se comparan hashes de igual longitud para que el tiempo de respuesta
    // no revele cuántos caracteres coinciden
    const valid = timingSafeEqual(this.hash(password), this.hash(expected));
    if (!valid) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }
    return { accessToken: this.jwtService.sign({ sub: 'admin' }) };
  }

  private hash(value: string): Buffer {
    return createHash('sha256').update(value).digest();
  }
}
