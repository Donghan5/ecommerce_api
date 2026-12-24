import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type Role = 'user' | 'admin';

/** What a request knows about the logged-in user: the content of the JWT. */
export interface AuthUser {
	id: string;
	email: string;
	role: Role;
}

/** Controller parameter with the logged-in user. */
export const CurrentUser = createParamDecorator(
	(_: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest().user,
);
