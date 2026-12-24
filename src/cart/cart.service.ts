import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { Inventory } from '../inventory/entity/inventory.entity';
import { CartItemDto } from './dto/cart-item.dto';
import { CartItem } from './entity/cart_item.entity';
import { Cart } from './entity/cart.entity';

@Injectable()
export class CartService {
	constructor(
		@InjectRepository(Cart)
		private readonly carts: Repository<Cart>,
		@InjectRepository(CartItem)
		private readonly items: Repository<CartItem>,
		@InjectRepository(Inventory)
		private readonly inventories: Repository<Inventory>,
	) {}

	createCart(): Promise<Cart> {
		return this.carts.save(this.carts.create({ items: [], sessionId: `sess_${randomUUID()}` }));
	}

	async getCart(cartId: string): Promise<Cart> {
		const cart = await this.carts.findOne({
			where: { id: cartId },
			relations: ['items', 'items.variant'],
		});
		if (!cart) {
			throw new NotFoundException(`Cart with ID ${cartId} not found`);
		}
		return cart;
	}

	/** Adds to the quantity if the variant is already in the cart. Does not reserve stock. */
	async addItem(cartId: string, { variantId, quantity }: CartItemDto): Promise<Cart> {
		const cart = await this.getCart(cartId);
		const item = cart.items.find(({ variant }) => variant.id === variantId)
			?? this.items.create({ cart: { id: cartId }, variant: { id: variantId }, quantity: 0 });

		item.quantity += quantity;
		await this.assertInStock(variantId, item.quantity);
		await this.items.save(item);
		return this.getCart(cartId);
	}

	async removeItem(cartId: string, variantId: string): Promise<Cart> {
		await this.items.delete({ cart: { id: cartId }, variant: { id: variantId } });
		return this.getCart(cartId);
	}

	private async assertInStock(variantId: string, requested: number) {
		const inventory = await this.inventories.findOneBy({ variant: { id: variantId } });
		if (!inventory) {
			throw new NotFoundException(`Product Variant with ID ${variantId} not found`);
		}
		const available = inventory.quantityAvailable;
		if (requested > available) {
			throw new BadRequestException(
				`Not enough stock for variant ${variantId} (requested: ${requested}, available: ${available})`,
			);
		}
	}
}
