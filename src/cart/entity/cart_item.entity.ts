import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Cart } from './cart.entity';
import { ProductVariant } from '../../product/entity/product_variant.entity';

@Entity('cart_items')
export class CartItem {
	@PrimaryGeneratedColumn('uuid') id!: string;

	@Column('int', { default: 1 }) quantity!: number;

	@CreateDateColumn({ type: 'timestamp', name: 'added_at' }) addedAt!: Date;

	@ManyToOne(() => Cart, (cart) => cart.items, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'cart_id' })
	cart!: Cart;

	@ManyToOne(() => ProductVariant, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'variant_id' })
	variant!: ProductVariant;
}
