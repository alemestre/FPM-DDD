import { PasswordSetupEmailSender } from '../ports/password-setup-email-sender';
import { ForgotPasswordToken } from '../ports/forgot-password-token';
import { UserRepository } from '../../domain/user.repository';
import { Inject } from '@nestjs/common';

/**
 * Sends a new account (created by an admin, without password) a link to choose its first password.
 * The link is a password reset token: it opens the same page and works only once.
 * Exported by AuthModule for the contexts that create accounts. Does nothing for an unknown account.
 */
export class SendPasswordSetupLinkUseCase {
    constructor(
        @Inject(UserRepository) private readonly repository: UserRepository,
        @Inject(ForgotPasswordToken) private readonly forgotPasswordToken: ForgotPasswordToken,
        @Inject(PasswordSetupEmailSender) private readonly emailSender: PasswordSetupEmailSender
    ) {}

    async execute(userId: string): Promise<void> {
        const credentials = await this.repository.findCredentialsById(userId);
        if (!credentials) {
            return;
        }

        const token = await this.forgotPasswordToken.issue(credentials);
        await this.emailSender.send(credentials.user, token);
    }
}
