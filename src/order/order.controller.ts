import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { AdminOnly, LoggedIn } from '../auth/decorators/access.decorators';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderService } from './order.service';

@Controller('order')
@LoggedIn()
export class OrderController {
	constructor(private readonly orderService: OrderService) {}

	@Post()
	create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser) {
		return this.orderService.create(user, dto);
	}

	@Get()
	findMine(@CurrentUser() user: AuthUser) {
		return this.orderService.findOfUser(user.id);
	}

	@Get(':id')
	findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
		return this.orderService.findOne(id, user);
	}

	@Patch(':id')
	updateStatus(
		@Param('id', ParseUUIDPipe) id: string,
		@Body() dto: UpdateOrderStatusDto,
		@CurrentUser() user: AuthUser,
	) {
		return this.orderService.updateStatus(id, dto.status, user);
	}

	@Delete(':id')
	@AdminOnly()
	remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
		return this.orderService.remove(id, user);
	}
}
