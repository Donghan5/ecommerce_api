import { Controller, Get } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { LoggedIn } from '../auth/decorators/access.decorators';
import { PaymentService } from './payment.service';

@Controller('payment')
@LoggedIn()
export class PaymentController {
	constructor(private readonly paymentService: PaymentService) {}

	@Get()
	getMyPayments(@CurrentUser() user: AuthUser) {
		return this.paymentService.getPaymentsOfUser(user.id);
	}
}
