import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);

	const swagger = new DocumentBuilder()
		.setTitle('Ecommerce API')
		.setDescription('API documentation for the Ecommerce platform')
		.setVersion('1.0')
		.addBearerAuth()
		.build();
	SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, swagger));

	const port = process.env.PORT || 3000;
	await app.listen(port);
	Logger.log(`Listening on http://localhost:${port}, documentation at /api`, 'Bootstrap');
}

bootstrap();
