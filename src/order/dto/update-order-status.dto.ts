import { IsIn } from 'class-validator';
import { ORDER_STATUSES, OrderStatus } from '../entity/order.entity';

export class UpdateOrderStatusDto {
	@IsIn(ORDER_STATUSES)
	status!: OrderStatus;
}
