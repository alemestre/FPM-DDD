import type { User } from './user.entity';

export interface UserCredentials {
    readonly user: User;
    readonly passwordHash: string;
}

/**
 * Stored for an account created without password (an invited administrator) until its user chooses one
 * with the emailed link. It is not an argon2 hash, so no password matches it (Argon2PasswordHasher.verify
 * returns false): the account cannot log in before.
 */
export const NO_PASSWORD_HASH = '';

/** True while the account has never had a password (see NO_PASSWORD_HASH). */
export const hasNoPassword = ({ passwordHash }: UserCredentials): boolean =>
    passwordHash === NO_PASSWORD_HASH;
