import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import { AuthService } from './auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy) {
	constructor(private readonly authService: AuthService, config: ConfigService) {
		super({
			clientID: config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
			clientSecret: config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
			callbackURL: config.get('GOOGLE_CALLBACK_URL')
				|| 'http://localhost:3000/auth/google/redirect',
			scope: ['email', 'profile'],
		});
	}

	async validate(_accessToken: string, _refreshToken: string, profile: Profile) {
		const email = profile.emails?.[0]?.value;
		if (!email) {
			return null;
		}
		return this.authService.validateGoogleUser({
			email,
			firstName: profile.name?.givenName ?? '',
			lastName: profile.name?.familyName ?? '',
			socialId: profile.id,
		});
	}
}
