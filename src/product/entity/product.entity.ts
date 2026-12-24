import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Category } from '../../category/entity/category.entity';
import { ProductVariant } from './product_variant.entity';

@Entity('products')
export class Product {
	@PrimaryGeneratedColumn('uuid')
	id!: string;

	@Column('varchar', { length: 255 })
	name!: string;

	@Column('text', { nullable: true })
	description!: string | null;

	@Column('decimal', { precision: 19, scale: 4, name: 'base_price' })
	basePrice!: number;

	@Column('boolean', { default: true, name: 'is_published' })
	isPublished!: boolean;

	@CreateDateColumn({ type: 'timestamp', name: 'created_at' })
	createdAt!: Date;

	@Column('uuid', { name: 'category_id', nullable: true })
	categoryId!: string | null;

	@ManyToOne(() => Category, (category) => category.products, { onDelete: 'SET NULL' })
	@JoinColumn({ name: 'category_id' })
	category!: Category | null;

	@OneToMany(() => ProductVariant, (variant) => variant.product)
	variants!: ProductVariant[];
}
