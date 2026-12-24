import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { AdminOnly } from '../auth/decorators/access.decorators';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './product.service';

@Controller('products')
export class ProductController {
	constructor(private readonly productService: ProductService) {}

	@Get()
	findAll() {
		return this.productService.findAll();
	}

	@Get(':id')
	findOne(@Param('id', ParseUUIDPipe) id: string) {
		return this.productService.findOne(id);
	}

	@Post()
	@AdminOnly()
	create(@Body() dto: CreateProductDto) {
		return this.productService.create(dto);
	}

	@Patch(':id')
	@AdminOnly()
	update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
		return this.productService.update(id, dto);
	}

	@Delete(':id')
	@AdminOnly()
	remove(@Param('id', ParseUUIDPipe) id: string) {
		return this.productService.remove(id);
	}

	@Post(':id/variants')
	@AdminOnly()
	createVariant(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateVariantDto) {
		return this.productService.createVariant(id, dto);
	}
}
