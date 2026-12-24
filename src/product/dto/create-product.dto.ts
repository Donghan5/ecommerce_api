import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString, IsUUID, Min } from 'class-validator';

export class CreateProductDto {
	@IsNotEmpty()
	@IsString()
	name!: string;

	@IsNotEmpty()
	@IsString()
	description!: string;

	@Type(() => Number)
	@IsNumber()
	@Min(0, { message: 'Base price must be at least 0' })
	basePrice!: number;

	@IsUUID('4', { message: 'Invalid UUID form' })
	categoryId!: string;
}
