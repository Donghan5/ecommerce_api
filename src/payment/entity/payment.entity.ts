import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Order } from '../../order/entity/order.entity';

@Entity('payments')
export class Payment {
	@PrimaryGeneratedColumn('uuid') id!: string;

	@Column('varchar', { length: 50 }) provider!: string;

	@Column('varchar', { length: 255, name: 'transaction_id' }) transactionId!: string;

	@Column('decimal', { precision: 19, scale: 4 }) amount!: number;

	@Column('varchar', { length: 3 }) currency!: string;

	@Column('varchar', { length: 50 }) status!: string;

	@Column('varchar', { length: 255, unique: true, name: 'idempotency_key' }) idempotencyKey!: string;

	@CreateDateColumn({ type: 'timestamp', name: 'created_at' }) createdAt!: Date;

	@ManyToOne(() => Order, (order) => order.payments, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'order_id' })
	order!: Order;
}
