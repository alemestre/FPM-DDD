import type { User } from '../../domain/user.entity';

/** Sends the email that invites a new account to choose its first password. */
export abstract class PasswordSetupEmailSender {
    abstract send(user: User, token: string): Promise<void>;
}
