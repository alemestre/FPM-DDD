import type { Administrator } from "../../domain/administrator.entity";

/** Invites a new administrator to choose their password (email with a link). */
export abstract class AdministratorInvitation {
  abstract invite(administrator: Administrator): Promise<void>;
}
