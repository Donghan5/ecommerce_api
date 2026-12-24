import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { AuthUser, CurrentUser } from './auth-user';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@Post('register')
	register(@Body() dto: CreateUserDto) {
		return this.authService.register(dto);
	}

	@Post('login')
	@UseGuards(AuthGuard('local'))
	login(@CurrentUser() user: AuthUser) {
		return this.authService.login(user);
	}

	@Get('google')
	@UseGuards(AuthGuard('google'))
	googleLogin() {
		// The guard redirects to Google.
	}

	@Get('google/redirect')
	@UseGuards(AuthGuard('google'))
	googleLoginCallback(@CurrentUser() user: AuthUser) {
		return this.authService.login(user);
	}
}
