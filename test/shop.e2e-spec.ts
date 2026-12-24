import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

/** One walk through the shop. Needs an empty database: use run_e2e_tests.sh. */
describe('Shop (e2e)', () => {
	const PASSWORD = 'password213';
	const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

	let app: INestApplication;
	let admin: string;
	let buyer: string;
	let stranger: string;
	let buyerId: string;
	let categoryId: string;
	let productId: string;
	let variantId: string;
	let orderId: string;

	const send = (method: 'get' | 'post' | 'patch' | 'delete', path: string, token?: string) => {
		const call = request(app.getHttpServer())[method](path);
		return token ? call.set('Authorization', `Bearer ${token}`) : call;
	};
	const registerBody = (email: string) =>
		({ email, password: PASSWORD, firstName: 'John', lastName: 'Doe' });
	const order = (quantity: number) =>
		send('post', '/order', buyer).send({ items: [{ variantId, quantity }] });

	async function registerAndLogin(email: string) {
		const user = await send('post', '/auth/register').send(registerBody(email)).expect(201);
		expect(user.body).not.toHaveProperty('passwordHash');
		const login = await send('post', '/auth/login').send({ email, password: PASSWORD }).expect(201);
		return { id: user.body.id, token: login.body.accessToken };
	}

	beforeAll(async () => {
		const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
		app = module.createNestApplication();
		await app.init();
	});

	afterAll(() => app?.close());

	describe('users', () => {
		it('registers and logs in', async () => {
			admin = (await registerAndLogin('admin@example.com')).token;
			({ id: buyerId, token: buyer } = await registerAndLogin('buyer@example.com'));
			stranger = (await registerAndLogin('stranger@example.com')).token;
		});

		it('rejects a taken email, a wrong password and a chosen role', async () => {
			const body = registerBody('buyer@example.com');
			await send('post', '/auth/register').send(body).expect(409);
			await send('post', '/auth/login').send({ email: body.email, password: 'wrong' }).expect(401);
			await send('post', '/auth/register')
				.send({ ...registerBody('other@example.com'), role: 'admin' }).expect(400);
		});

		it('shows a profile only to its owner and to admins', async () => {
			await send('get', `/user/${buyerId}`, buyer).expect(200);
			await send('get', `/user/${buyerId}`, admin).expect(200);
			await send('get', `/user/${buyerId}`, stranger).expect(403);
			await send('get', '/user', buyer).expect(403);
			const users = await send('get', '/user', admin).expect(200);
			expect(JSON.stringify(users.body)).not.toContain('$2b$');
		});
	});

	describe('catalogue', () => {
		it('lets only admins create categories', async () => {
			await send('post', '/categories', buyer).send({ name: 'Nope' }).expect(403);
			const { body } = await send('post', '/categories', admin)
				.send({ name: 'Home Electronics' }).expect(201);
			expect(body.slug).toBe('home-electronics');
			categoryId = body.id;
		});

		it('answers with the current category tree', async () => {
			await send('get', '/categories').expect(200);
			await send('post', '/categories', admin)
				.send({ name: 'Phones', parentId: categoryId }).expect(201);
			const { body } = await send('get', '/categories').expect(200);
			expect(body).toMatchObject([{ name: 'Home Electronics', children: [{ name: 'Phones' }] }]);
		});

		it('rejects a taken slug, an unknown parent and a circle', async () => {
			await send('post', '/categories', admin)
				.send({ name: 'x', slug: 'phones' }).expect(409);
			await send('post', '/categories', admin)
				.send({ name: 'x', parentId: UNKNOWN_ID }).expect(404);
			await send('patch', `/categories/${categoryId}`, admin)
				.send({ parentId: categoryId }).expect(400);
		});

		it('creates and changes a product', async () => {
			const { body } = await send('post', '/products', admin).send({
				name: 'Phone', description: 'Testing with Jest', categoryId, basePrice: 1000,
			}).expect(201);
			productId = body.id;
			await send('patch', `/products/${productId}`, admin).send({ name: 'Phone 2' }).expect(200);
			const product = await send('get', `/products/${productId}`).expect(200);
			expect(product.body).toMatchObject({ name: 'Phone 2', base_price: 1000 });
			await send('get', `/products/${UNKNOWN_ID}`).expect(404);
		});

		it('creates a variant with 10 items in stock', async () => {
			const { body } = await send('post', `/products/${productId}/variants`, admin)
				.send({ name: 'Black 128GB', sku: 'BLK-128', price: 1000, stock: 10 }).expect(201);
			variantId = body.id;
		});
	});

	it('adds up the quantity in a cart and checks the stock', async () => {
		const { body: cart } = await send('post', '/carts').expect(201);
		const add = (quantity: number) =>
			send('post', `/carts/${cart.id}/items`).send({ variantId, quantity });
		await add(2).expect(201);
		const { body } = await add(3).expect(201);
		expect(body.items).toHaveLength(1);
		expect(body.items[0].quantity).toBe(5);
		await add(6).expect(400);
		const empty = await send('delete', `/carts/${cart.id}/items/${variantId}`).expect(200);
		expect(empty.body.items).toEqual([]);
	});

	describe('orders', () => {
		it('confirms and pays an order', async () => {
			const { body } = await order(8).expect(201);
			expect(body).toMatchObject({ status: 'confirmed', totalAmount: 8000 });
			orderId = body.id;
			const payments = await send('get', '/payment', buyer).expect(200);
			expect(payments.body).toMatchObject([{ status: 'paid', order: { id: orderId } }]);
		});

		it('refuses an order without enough stock and leaves nothing behind', async () => {
			await order(3).expect(409);
			await send('post', '/order', buyer)
				.send({ items: [{ variantId: UNKNOWN_ID, quantity: 1 }] }).expect(404);
			const { body } = await send('get', '/order', buyer).expect(200);
			expect(body).toHaveLength(1);
		});

		it('sells the last items only once', async () => {
			const statuses = (await Promise.all([order(2), order(2)])).map(({ status }) => status);
			expect(statuses.sort()).toEqual([201, 409]);
		});

		it('keeps strangers away from an order', async () => {
			await send('get', `/order/${orderId}`, stranger).expect(403);
			await send('patch', `/order/${orderId}`, stranger).send({ status: 'cancelled' }).expect(403);
			await send('patch', `/order/${orderId}`, buyer).send({ status: 'shipped' }).expect(403);
			await send('delete', `/order/${orderId}`, buyer).expect(403);
		});

		it('puts the items back once, even if an order is cancelled twice', async () => {
			const cancel = () => send('patch', `/order/${orderId}`, buyer).send({ status: 'cancelled' });
			await Promise.all([cancel().expect(200), cancel().expect(200)]);
			await order(9).expect(409);
			orderId = (await order(8).expect(201)).body.id;
		});

		it('does not cancel or delete a shipped order', async () => {
			await send('patch', `/order/${orderId}`, admin).send({ status: 'shipped' }).expect(200);
			await send('patch', `/order/${orderId}`, buyer).send({ status: 'cancelled' }).expect(400);
			await send('delete', `/order/${orderId}`, admin).expect(400);
		});
	});

	it('deletes a product with its variants', async () => {
		await send('delete', `/products/${productId}`, admin).expect(200);
		await send('get', `/products/${productId}`).expect(404);
		await send('delete', `/categories/${categoryId}`, admin).expect(200);
		const { body } = await send('get', '/categories').expect(200);
		expect(body).toEqual([]);
	});
});
