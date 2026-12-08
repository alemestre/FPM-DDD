import { PasswordConfiguredEmailSender } from '../application/ports/password-configured-email-sender';
import { PasswordConfiguredEmail } from './mail/password-configured.mail';
import { Injectable, Logger } from '@nestjs/common';
import type { User } from '../domain/user.entity';
import { ConfigService } from '@nestjs/config';
import { MailError, Mailer } from '@nestjs/mail';

/**
 * Sends the "password configured" email through @nestjs/mail, which already retries transient failures.
 * A failed send is logged, not rethrown: the password is already saved.
 */
@Injectable()
export class NestMailPasswordConfiguredEmailSender implements PasswordConfiguredEmailSender {
    private readonly logger = new Logger(NestMailPasswordConfiguredEmailSender.name);

    private readonly ADMIN_LOGIN_PATH = '/admin/login';

    constructor(
        private readonly mailer: Mailer,
        private readonly config: ConfigService
    ) {}

    async send(user: User): Promise<void> {
        const url = new URL(this.ADMIN_LOGIN_PATH, this.config.getOrThrow<string>('FRONTEND_URL'));

        try {
            await this.mailer.send(PasswordConfiguredEmail, {
                to: { name: `${user.firstName} ${user.lastName}`, address: user.email },
                data: { firstName: user.firstName, url: url.toString() }
            });
        } catch (error) {
            if (!(error instanceof MailError)) {
                throw error;
            }
            this.logger.error(
                `Échec de l'envoi de l'email de confirmation du mot de passe ${user.id}`,
                error.stack
            );
        }
    }
}
