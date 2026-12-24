import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { setTimeout as sleep } from 'timers/promises';
import { Repository } from 'typeorm';
import { Order } from '../order/entity/order.entity';
import { Payment } from './entity/payment.entity';

const PROVIDER_DELAY_MS = 1000;

@Injectable()
export class PaymentService {
	constructor(
		@InjectRepository(Payment)
		private readonly payments: Repository<Payment>,
	) {}

	/** Stands in for a payment provider such as Stripe: waits a moment and always succeeds. */
	async pay(order: Order): Promise<Payment> {
		await sleep(PROVIDER_DELAY_MS);
		return this.payments.save(this.payments.create({
			order: { id: order.id },
			provider: 'stripe_mock',
			transactionId: `txn_${randomUUID()}`,
			amount: order.totalAmount,
			currency: 'USD',
			status: 'paid',
			idempotencyKey: `ikey_${order.id}`,
		}));
	}

	getPaymentsOfUser(userId: string): Promise<Payment[]> {
		return this.payments.find({
			where: { order: { user: { id: userId } } },
			relations: ['order'],
			order: { createdAt: 'DESC' },
		});
	}
}
