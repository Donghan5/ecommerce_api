import { HttpService } from '@nestjs/axios';
import { BadGatewayException, HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError, AxiosResponse } from 'axios';
import { firstValueFrom, Observable } from 'rxjs';

/** All requests to the Go service, which reads the catalogue and owns the stock. */
@Injectable()
export class GoServiceClient {
	private readonly logger = new Logger(GoServiceClient.name);
	private readonly baseUrl: string;

	constructor(private readonly http: HttpService, config: ConfigService) {
		this.baseUrl = config.get('GO_ADDRESS') || 'http://localhost:8080';
	}

	getProducts(): Promise<unknown> {
		return this.send(this.http.get(`${this.baseUrl}/products`));
	}

	getProduct(id: string): Promise<unknown> {
		return this.send(this.http.get(`${this.baseUrl}/products/${id}`));
	}

	getCategoryTree(): Promise<unknown> {
		return this.send(this.http.get(`${this.baseUrl}/categories`));
	}

	async decreaseStock(variantId: string, quantity: number): Promise<void> {
		await this.changeStock('decrease', variantId, quantity);
	}

	async increaseStock(variantId: string, quantity: number): Promise<void> {
		await this.changeStock('increase', variantId, quantity);
	}

	private changeStock(direction: 'decrease' | 'increase', variantId: string, quantity: number) {
		return this.send(this.http.post(`${this.baseUrl}/inventory/${direction}`, {
			variant_id: variantId,
			quantity,
		}));
	}

	/** Passes on 4xx answers such as "not enough stock"; anything else is a bad gateway. */
	private async send<T>(request: Observable<AxiosResponse<T>>): Promise<T> {
		try {
			return (await firstValueFrom(request)).data;
		} catch (error) {
			const { response, message } = error as AxiosError<{ error?: string }>;
			if (response && response.status >= 400 && response.status < 500) {
				throw new HttpException(response.data?.error ?? message, response.status);
			}
			this.logger.error(message);
			throw new BadGatewayException('The catalogue service is not available');
		}
	}
}
