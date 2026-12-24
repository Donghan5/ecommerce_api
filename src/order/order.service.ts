import {
	BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuthUser } from '../auth/auth-user';
import { CartItemDto } from '../cart/dto/cart-item.dto';
import { GoServiceClient } from '../go-service/go-service.client';
import { PaymentService } from '../payment/payment.service';
import { ProductVariant } from '../product/entity/product_variant.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderStatus } from './entity/order.entity';

@Injectable()
export class OrderService {
	private readonly logger = new Logger(OrderService.name);

	constructor(
		@InjectRepository(Order)
		private readonly orders: Repository<Order>,
		@InjectRepository(ProductVariant)
		private readonly variants: Repository<ProductVariant>,
		private readonly goService: GoServiceClient,
		private readonly payments: PaymentService,
	) {}

	/** Saves the order, takes the items out of the stock, then pays. A failure undoes all of it. */
	async create(user: AuthUser, dto: CreateOrderDto): Promise<Order> {
		const order = await this.savePendingOrder(user, dto);
		const takenItems: CartItemDto[] = [];

		try {
			for (const item of dto.items) {
				await this.goService.decreaseStock(item.variantId, item.quantity);
				takenItems.push(item);
			}
			await this.payments.pay(order);
			order.status = 'confirmed';
			return await this.orders.save(order);
		} catch (error) {
			await this.putBack(takenItems);
			await this.orders.delete(order.id);
			throw error;
		}
	}

	findOfUser(userId: string): Promise<Order[]> {
		return this.orders.find({
			where: { user: { id: userId } },
			relations: ['items'],
			order: { createdAt: 'DESC' },
		});
	}

	/** Only the buyer and admins can see an order. */
	async findOne(id: string, user: AuthUser): Promise<Order> {
		const order = await this.orders.findOne({ where: { id }, relations: ['items', 'user'] });
		if (!order) {
			throw new NotFoundException('Order not found');
		}
		if (order.user.id !== user.id && user.role !== 'admin') {
			throw new ForbiddenException('No right to access this order');
		}
		return order;
	}

	/** Buyers can cancel their order. All other changes are for admins. */
	async updateStatus(id: string, status: OrderStatus, user: AuthUser): Promise<Order> {
		const order = await this.findOne(id, user);
		if (status === 'cancelled') {
			await this.cancel(order);
			return order;
		}
		if (user.role !== 'admin') {
			throw new ForbiddenException('Orders can only be cancelled');
		}
		if (order.status === 'cancelled') {
			throw new BadRequestException('A cancelled order cannot be reopened');
		}
		order.status = status;
		return this.orders.save(order);
	}

	async remove(id: string, user: AuthUser): Promise<void> {
		const order = await this.findOne(id, user);
		await this.cancel(order);
		await this.orders.delete(id);
	}

	private async savePendingOrder(user: AuthUser, dto: CreateOrderDto): Promise<Order> {
		const items = await Promise.all(dto.items.map((item) => this.describeItem(item)));
		return this.orders.save(this.orders.create({
			user: { id: user.id },
			status: 'pending',
			paymentMethod: 'credit_card',
			shippingAddress: dto.shippingAddress ?? {},
			totalAmount: items.reduce((total, item) => total + item.totalLinePrice, 0),
			items,
		}));
	}

	/** Copies name and price, so the order stays correct when the product changes later. */
	private async describeItem({ variantId, quantity }: CartItemDto) {
		const variant = await this.variants.findOneBy({ id: variantId });
		if (!variant) {
			throw new NotFoundException(`Variant not found: ${variantId}`);
		}
		return {
			variantId,
			quantity,
			productNameSnapshot: variant.name,
			skuSnapshot: variant.sku,
			priceSnapshot: variant.price,
			totalLinePrice: Number(variant.price) * quantity,
		};
	}

	/**
	 * Cancelling twice does nothing. The status is changed by a single conditional
	 * update, so two requests at the same time cannot put the items back twice.
	 */
	private async cancel(order: Order): Promise<void> {
		const { affected } = await this.orders.update(
			{ id: order.id, status: In(['pending', 'confirmed']) },
			{ status: 'cancelled' },
		);
		if (affected) {
			await this.putBack(order.items);
		} else if (order.status === 'shipped') {
			throw new BadRequestException('A shipped order cannot be cancelled or deleted');
		}
		order.status = 'cancelled';
	}

	/** Tries every item, even if one of them fails. */
	private async putBack(items: CartItemDto[]): Promise<void> {
		for (const { variantId, quantity } of items) {
			try {
				await this.goService.increaseStock(variantId, quantity);
			} catch (error) {
				this.logger.error(
					`Could not put back ${quantity} of variant ${variantId}: ${(error as Error).message}`,
				);
			}
		}
	}
}
