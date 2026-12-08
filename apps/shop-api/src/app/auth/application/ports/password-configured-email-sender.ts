import type { User } from '../../domain/user.entity';

/** Tells an administrator that their first password is set, with a link to the admin login page. */
export abstract class PasswordConfiguredEmailSender {
    abstract send(user: User): Promise<void>;
}
