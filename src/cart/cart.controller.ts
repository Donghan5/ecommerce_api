import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartItemDto } from './dto/cart-item.dto';

/** Carts work without a login: whoever knows the ID of a cart can use it. */
@Controller('carts')
export class CartController {
	constructor(private readonly cartService: CartService) {}

	@Post()
	createCart() {
		return this.cartService.createCart();
	}

	@Get(':cartId')
	getCart(@Param('cartId', ParseUUIDPipe) cartId: string) {
		return this.cartService.getCart(cartId);
	}

	@Post(':cartId/items')
	addItem(@Param('cartId', ParseUUIDPipe) cartId: string, @Body() dto: CartItemDto) {
		return this.cartService.addItem(cartId, dto);
	}

	@Delete(':cartId/items/:variantId')
	removeItem(
		@Param('cartId', ParseUUIDPipe) cartId: string,
		@Param('variantId', ParseUUIDPipe) variantId: string,
	) {
		return this.cartService.removeItem(cartId, variantId);
	}
}
