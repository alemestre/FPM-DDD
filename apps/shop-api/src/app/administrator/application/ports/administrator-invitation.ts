import type { Administrator } from '../../domain/administrator.entity';

/** Invites an administrator to choose their password (email with a link), at creation or after an email change. */
export abstract class AdministratorInvitation {
    abstract invite(administrator: Administrator): Promise<void>;
}
