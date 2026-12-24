import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';

export class CreateVariantDto {
	@IsNotEmpty()
	@IsString()
	name!: string;

	@IsNotEmpty()
	@IsString()
	sku!: string;

	@Type(() => Number)
	@IsNumber()
	@Min(0, { message: 'Price must be greater than or equal to 0' })
	price!: number;

	@Type(() => Number)
	@IsInt()
	@Min(0, { message: 'Stock must be greater than or equal to 0' })
	stock!: number;

	/** The price before a discount. The same as the price if missing. */
	@IsOptional()
	@Type(() => Number)
	@IsNumber()
	@Min(0, { message: 'Compare at price must be greater than or equal to 0' })
	compareAtPrice?: number;

	@IsOptional()
	@IsObject()
	attributes?: Record<string, unknown>;
}
