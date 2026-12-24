import { Controller, ForbiddenException, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { AdminOnly, LoggedIn } from '../auth/decorators/access.decorators';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
	constructor(private readonly userService: UserService) {}

	@Get()
	@AdminOnly()
	findAll() {
		return this.userService.findAll();
	}

	@Get(':id')
	@LoggedIn()
	getProfile(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
		assertSelfOrAdmin(user, id);
		return this.userService.getProfile(id);
	}

	@Get(':id/addresses')
	@LoggedIn()
	getAddresses(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
		assertSelfOrAdmin(user, id);
		return this.userService.getAddresses(id);
	}
}

function assertSelfOrAdmin(user: AuthUser, id: string) {
	if (user.id !== id && user.role !== 'admin') {
		throw new ForbiddenException('No right to access this user');
	}
}
