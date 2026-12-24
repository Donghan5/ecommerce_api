import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CategoryService } from '../category/category.service';
import { GoServiceClient } from '../go-service/go-service.client';
import { Inventory } from '../inventory/entity/inventory.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductVariant } from './entity/product_variant.entity';
import { Product } from './entity/product.entity';

/** Reads go through the Go service, writes go to the database directly. */
@Injectable()
export class ProductService {
	constructor(
		@InjectRepository(Product)
		private readonly products: Repository<Product>,
		private readonly dataSource: DataSource,
		private readonly categories: CategoryService,
		private readonly goService: GoServiceClient,
	) {}

	findAll() {
		return this.goService.getProducts();
	}

	findOne(id: string) {
		return this.goService.getProduct(id);
	}

	async create(dto: CreateProductDto): Promise<Product> {
		await this.categories.findOne(dto.categoryId);
		return this.products.save(this.products.create(dto));
	}

	async update(id: string, dto: UpdateProductDto): Promise<Product> {
		const product = await this.load(id);
		if (dto.categoryId) {
			await this.categories.findOne(dto.categoryId);
		}
		return this.products.save(this.products.merge(product, dto));
	}

	/** Also deletes the variants and their stock. Orders keep their own copy of the data. */
	async remove(id: string) {
		await this.products.remove(await this.load(id));
		return { message: `Product ${id} successfully deleted` };
	}

	/** A variant and its inventory are created together or not at all. */
	async createVariant(productId: string, dto: CreateVariantDto): Promise<ProductVariant> {
		const product = await this.load(productId);
		const { stock, ...details } = dto;

		return this.dataSource.transaction(async (manager) => {
			const variant = await manager.save(manager.create(ProductVariant, {
				...details,
				product,
				compareAtPrice: dto.compareAtPrice ?? dto.price,
				attributes: dto.attributes ?? {},
			}));
			await manager.save(manager.create(Inventory, {
				variant,
				quantityAvailable: stock,
				quantityReserved: 0,
				warehouseLocation: 'Default Warehouse',
				lastRestoredAt: new Date(),
			}));
			return variant;
		});
	}

	private async load(id: string): Promise<Product> {
		const product = await this.products.findOneBy({ id });
		if (!product) {
			throw new NotFoundException(`Product with ID ${id} not found`);
		}
		return product;
	}
}
