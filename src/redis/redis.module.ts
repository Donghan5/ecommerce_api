import { Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS_CLIENT = 'REDIS_CLIENT';

@Module({
	providers: [
		{
			provide: REDIS_CLIENT,
			inject: [ConfigService],
			useFactory: (config: ConfigService) => new Redis({
				host: config.get('REDIS_HOST') || 'localhost',
				port: config.get<number>('REDIS_PORT') || 6379,
			}),
		},
	],
	exports: [REDIS_CLIENT],
})
export class RedisModule implements OnModuleDestroy {
	constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

	onModuleDestroy() {
		this.redis.disconnect();
	}
}
