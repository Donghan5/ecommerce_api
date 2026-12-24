import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

/** Runs after the JWT guard, which has set request.user. */
@Injectable()
export class AdminGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		return context.switchToHttp().getRequest().user?.role === 'admin';
	}
}
