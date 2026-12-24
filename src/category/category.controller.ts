import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { AdminOnly } from '../auth/decorators/access.decorators';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('categories')
export class CategoryController {
	constructor(private readonly categoryService: CategoryService) {}

	@Get()
	findTree() {
		return this.categoryService.findTree();
	}

	@Get(':id')
	findOne(@Param('id', ParseUUIDPipe) id: string) {
		return this.categoryService.findOne(id);
	}

	@Post()
	@AdminOnly()
	create(@Body() dto: CreateCategoryDto) {
		return this.categoryService.create(dto);
	}

	@Patch(':id')
	@AdminOnly()
	update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCategoryDto) {
		return this.categoryService.update(id, dto);
	}

	@Delete(':id')
	@AdminOnly()
	remove(@Param('id', ParseUUIDPipe) id: string) {
		return this.categoryService.remove(id);
	}
}
