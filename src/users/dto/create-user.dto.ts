import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateUserDto {
	@IsEmail({}, { message: 'Not a valid email' })
	email!: string;

	@IsString()
	@MinLength(6, { message: 'Password must be at least 6 characters' })
	@MaxLength(32, { message: 'Password must be at most 32 characters' })
	password!: string;

	@IsNotEmpty()
	@IsString()
	firstName!: string;

	@IsNotEmpty()
	@IsString()
	lastName!: string;

	/** Accepted for older clients and ignored: registration always creates a local account. */
	@IsOptional()
	@IsString()
	provider?: string;
}
