import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoServiceModule } from '../go-service/go-service.module';
import { PaymentModule } from '../payment/payment.module';
import { ProductVariant } from '../product/entity/product_variant.entity';
import { OrderItem } from './entity/order_item.entity';
import { Order } from './entity/order.entity';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

@Module({
	imports: [
		TypeOrmModule.forFeature([Order, OrderItem, ProductVariant]),
		GoServiceModule,
		PaymentModule,
	],
	controllers: [OrderController],
	providers: [OrderService],
})
export class OrderModule {}
