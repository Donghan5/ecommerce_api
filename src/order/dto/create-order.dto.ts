import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsObject, IsOptional, ValidateNested } from 'class-validator';
import { CartItemDto } from '../../cart/dto/cart-item.dto';

export class CreateOrderDto {
	@IsArray()
	@ArrayNotEmpty()
	@ValidateNested({ each: true })
	@Type(() => CartItemDto)
	items!: CartItemDto[];

	@IsOptional()
	@IsObject()
	shippingAddress?: Record<string, unknown>;
}
