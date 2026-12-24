import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { GoServiceClient } from './go-service.client';

@Module({
	imports: [HttpModule.register({ timeout: 5000 })],
	providers: [GoServiceClient],
	exports: [GoServiceClient],
})
export class GoServiceModule {}
