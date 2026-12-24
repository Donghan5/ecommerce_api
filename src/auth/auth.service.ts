import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../users/entity/user.entity';
import { UserService } from '../users/user.service';
import { AuthUser } from './auth-user';

const SALT_ROUNDS = 10;

export interface GoogleProfile {
	email: string;
	firstName: string;
	lastName: string;
	socialId: string;
}

@Injectable()
export class AuthService {
	constructor(
		private readonly users: UserService,
		private readonly jwt: JwtService,
		private readonly config: ConfigService,
	) {}

	login(user: AuthUser) {
		return {
			accessToken: this.jwt.sign({ sub: user.id, email: user.email, role: user.role }),
		};
	}

	async register(dto: CreateUserDto): Promise<Omit<User, 'passwordHash'>> {
		if (await this.users.findByEmail(dto.email)) {
			throw new ConflictException('User already exists');
		}
		const { passwordHash, ...user } = await this.users.create({
			email: dto.email,
			firstName: dto.firstName,
			lastName: dto.lastName,
			provider: 'local',
			passwordHash: await bcrypt.hash(dto.password, SALT_ROUNDS),
			role: dto.email === this.config.get('ADMIN_EMAIL') ? 'admin' : 'user',
		});
		return user;
	}

	/** Returns null if the email or the password is wrong. */
	async validateLocalUser(email: string, password: string): Promise<User | null> {
		const user = await this.users.findLocalUserWithPassword(email);
		if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
			return null;
		}
		return user;
	}

	/** Creates the account on the first login. Returns null if the email has a local account. */
	async validateGoogleUser(profile: GoogleProfile): Promise<User | null> {
		const user = await this.users.findByEmail(profile.email);
		if (user) {
			return user.provider === 'google' ? user : null;
		}
		return this.users.create({ ...profile, provider: 'google' });
	}
}
