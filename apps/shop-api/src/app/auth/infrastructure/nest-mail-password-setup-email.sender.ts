import { PasswordSetupEmailSender } from '../application/ports/password-setup-email-sender';
import { PasswordSetupEmail } from './mail/password-setup.mail';
import { Injectable, Logger } from '@nestjs/common';
import type { User } from '../domain/user.entity';
import { ConfigService } from '@nestjs/config';
import { MailError, Mailer } from '@nestjs/mail';

/**
 * Sends the password setup email through @nestjs/mail, which already retries transient failures.
 * A failed send is logged, not rethrown: the account is created, and the admin can use
 * « mot de passe oublié » to get a new link.
 */
@Injectable()
export class NestMailPasswordSetupEmailSender implements PasswordSetupEmailSender {
    private readonly logger = new Logger(NestMailPasswordSetupEmailSender.name);

    /**
     * Admin page to choose a first password. It shares the password reset form and API:
     * the token is a password reset token.
     */
    private readonly PASSWORD_PAGE_PATH = '/admin/definir-mot-de-passe';

    constructor(
        private readonly mailer: Mailer,
        private readonly config: ConfigService
    ) {}

    async send(user: User, token: string): Promise<void> {
        const url = new URL(
            this.PASSWORD_PAGE_PATH,
            this.config.getOrThrow<string>('FRONTEND_URL')
        );
        url.searchParams.set('token', token);

        try {
            await this.mailer.send(PasswordSetupEmail, {
                to: { name: `${user.firstName} ${user.lastName}`, address: user.email },
                data: { firstName: user.firstName, url: url.toString() }
            });
        } catch (error) {
            if (!(error instanceof MailError)) {
                throw error;
            }
            this.logger.error(
                `Échec de l'envoi de l'email de définition du mot de passe ${user.id}`,
                error.stack
            );
        }
    }
}
