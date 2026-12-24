import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserAddress } from './entity/user_addresses.entity';
import { User } from './entity/user.entity';

/** The password hash is only loaded by findLocalUserWithPassword. */
@Injectable()
export class UserService {
	constructor(
		@InjectRepository(User)
		private readonly users: Repository<User>,
		@InjectRepository(UserAddress)
		private readonly addresses: Repository<UserAddress>,
	) {}

	create(user: Partial<User>): Promise<User> {
		return this.users.save(this.users.create(user));
	}

	findAll(): Promise<User[]> {
		return this.users.find();
	}

	findByEmail(email: string): Promise<User | null> {
		return this.users.findOneBy({ email });
	}

	findLocalUserWithPassword(email: string) {
		return this.users.findOne({
			where: { email, provider: 'local' },
			select: { id: true, email: true, role: true, passwordHash: true },
		});
	}

	async getProfile(id: string) {
		const profile = await this.users.findOne({
			where: { id },
			select: { id: true, email: true, firstName: true, lastName: true, provider: true },
		});
		if (!profile) {
			throw new NotFoundException(`User with ID ${id} not found`);
		}
		return profile;
	}

	getAddresses(userId: string): Promise<UserAddress[]> {
		return this.addresses.findBy({ user: { id: userId } });
	}
}
