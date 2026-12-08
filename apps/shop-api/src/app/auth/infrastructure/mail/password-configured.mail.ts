import type { Mailable, MailTemplateContent } from '@nestjs/mail';
import { Injectable } from '@nestjs/common';

export interface PasswordConfiguredMailData {
    readonly firstName: string;
    /** Link to the admin login page. */
    readonly url: string;
}

/**
 * Email sent to an invited administrator once their first password is set, with a button to log in.
 * Rendered from `assets/mail/templates/password-configured.html` (and `.txt`), which escape every value they insert.
 */
@Injectable()
export class PasswordConfiguredEmail implements Mailable<PasswordConfiguredMailData> {
    render({ firstName, url }: PasswordConfiguredMailData): MailTemplateContent {
        return {
            subject: 'Votre mot de passe est configuré',
            template: 'password-configured',
            context: { firstName, url }
        };
    }
}
