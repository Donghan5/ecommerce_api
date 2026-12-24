import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoServiceModule } from '../go-service/go-service.module';
import { RedisModule } from '../redis/redis.module';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { Category } from './entity/category.entity';

@Module({
	imports: [TypeOrmModule.forFeature([Category]), GoServiceModule, RedisModule],
	controllers: [CategoryController],
	providers: [CategoryService],
	exports: [CategoryService],
})
export class CategoryModule {}
