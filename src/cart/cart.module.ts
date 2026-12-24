import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Inventory } from '../inventory/entity/inventory.entity';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartItem } from './entity/cart_item.entity';
import { Cart } from './entity/cart.entity';

@Module({
	imports: [TypeOrmModule.forFeature([Cart, CartItem, Inventory])],
	controllers: [CartController],
	providers: [CartService],
})
export class CartModule {}
