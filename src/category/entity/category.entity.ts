import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from '../../product/entity/product.entity';

/** The Go service reads this table, so its queries depend on the column names. */
@Entity('categories')
export class Category {
	@PrimaryGeneratedColumn('uuid')
	id!: string;

	@Column('uuid', { name: 'parent_id', nullable: true })
	parentId!: string | null;

	@ManyToOne(() => Category, (category) => category.children, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'parent_id' })
	parentCategory!: Category | null;

	@OneToMany(() => Category, (category) => category.parentCategory)
	children!: Category[];

	@Column('varchar', { length: 255 })
	name!: string;

	@Column('varchar', { length: 255, unique: true })
	slug!: string;

	@Column('text', { nullable: true })
	description!: string | null;

	@Column('int', { name: 'display_order', default: 0 })
	displayOrder!: number;

	@Column('boolean', { name: 'is_active', default: true })
	isActive!: boolean;

	@OneToMany(() => Product, (product) => product.category)
	products!: Product[];
}
