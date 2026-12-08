import { RESET_PASSWORD_TTL_SECONDS } from '../jwt-forgot-password.token';
import type { Mailable, MailTemplateContent } from '@nestjs/mail';
import { Injectable } from '@nestjs/common';

export interface PasswordSetupMailData {
    readonly firstName: string;
    /** Link to the page where the user chooses a password, with its token. */
    readonly url: string;
}

/**
 * Email sent to an administrator account created by another admin, with the link to choose its first password.
 * Rendered from `assets/mail/templates/password-setup.html` (and `.txt`), which escape every value they insert.
 */
@Injectable()
export class PasswordSetupEmail implements Mailable<PasswordSetupMailData> {
    render({ firstName, url }: PasswordSetupMailData): MailTemplateContent {
        return {
            subject: 'Votre compte administrateur',
            template: 'password-setup',
            context: { firstName, url, validityMinutes: RESET_PASSWORD_TTL_SECONDS / 60 }
        };
    }
}
