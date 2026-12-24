import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AdminGuard } from '../guards/admin.guard';

/** The request needs a valid JWT. */
export const LoggedIn = () => applyDecorators(ApiBearerAuth(), UseGuards(AuthGuard('jwt')));

/** The request needs the JWT of an admin. */
export const AdminOnly = () =>
	applyDecorators(ApiBearerAuth(), UseGuards(AuthGuard('jwt'), AdminGuard));
