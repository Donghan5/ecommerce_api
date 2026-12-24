import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoryModule } from '../category/category.module';
import { GoServiceModule } from '../go-service/go-service.module';
import { Inventory } from '../inventory/entity/inventory.entity';
import { ProductVariant } from './entity/product_variant.entity';
import { Product } from './entity/product.entity';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
	imports: [
		TypeOrmModule.forFeature([Product, ProductVariant, Inventory]),
		CategoryModule,
		GoServiceModule,
	],
	controllers: [ProductController],
	providers: [ProductService],
})
export class ProductModule {}
