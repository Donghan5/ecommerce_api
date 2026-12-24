import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Redis } from 'ioredis';
import { Repository } from 'typeorm';
import { GoServiceClient } from '../go-service/go-service.client';
import { REDIS_CLIENT } from '../redis/redis.module';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entity/category.entity';

/** Written by the Go service when it answers a tree request. */
const TREE_CACHE_KEY = 'category_tree';

@Injectable()
export class CategoryService {
	constructor(
		@InjectRepository(Category)
		private readonly categories: Repository<Category>,
		@Inject(REDIS_CLIENT)
		private readonly redis: Redis,
		private readonly goService: GoServiceClient,
	) {}

	findTree() {
		return this.goService.getCategoryTree();
	}

	async findOne(id: string): Promise<Category> {
		const category = await this.categories.findOneBy({ id });
		if (!category) {
			throw new NotFoundException(`Category with ID ${id} not found`);
		}
		return category;
	}

	async create(dto: CreateCategoryDto): Promise<Category> {
		const category = this.categories.create({ ...dto, slug: dto.slug ?? slugify(dto.name) });
		return this.save(category);
	}

	async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
		const category = await this.findOne(id);
		return this.save(this.categories.merge(category, dto));
	}

	/** Also deletes the subcategories. Products stay, without a category. */
	async remove(id: string) {
		await this.categories.remove(await this.findOne(id));
		await this.redis.del(TREE_CACHE_KEY);
		return { message: `Category ${id} successfully deleted` };
	}

	private async save(category: Category): Promise<Category> {
		await this.assertParentIsValid(category);
		await this.assertSlugIsFree(category);
		const saved = await this.categories.save(category);
		await this.redis.del(TREE_CACHE_KEY);
		return saved;
	}

	/** Follows the parents up to the root, which must not lead back to the category. */
	private async assertParentIsValid(category: Category) {
		let parentId = category.parentId;
		while (parentId) {
			if (parentId === category.id) {
				throw new BadRequestException('A category cannot be below itself');
			}
			parentId = (await this.findOne(parentId)).parentId;
		}
	}

	private async assertSlugIsFree(category: Category) {
		const other = await this.categories.findOneBy({ slug: category.slug });
		if (other && other.id !== category.id) {
			throw new ConflictException(`Slug ${category.slug} is already used`);
		}
	}
}

function slugify(name: string): string {
	return name.trim().toLowerCase().replace(/\s+/g, '-');
}
