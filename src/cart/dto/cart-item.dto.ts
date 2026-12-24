import { Type } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

export class CartItemDto {
	@IsUUID('4', { message: 'variantId must be a UUID' })
	variantId!: string;

	@Type(() => Number)
	@IsInt({ message: 'quantity must be an integer' })
	@Min(1, { message: 'quantity must be at least 1' })
	quantity!: number;
}
