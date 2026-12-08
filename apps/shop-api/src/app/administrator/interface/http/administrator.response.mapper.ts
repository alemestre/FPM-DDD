import type { AdministratorResponseDto } from '@fpm/contracts';
import type { Administrator } from '../../domain/administrator.entity';
import { UserRole } from '@fpm/tools';

/** Maps the aggregate to its HTTP representation, through its getters. */
export function toAdministratorResponse(administrator: Administrator): AdministratorResponseDto {
    return {
        id: administrator.id,
        email: administrator.email,
        firstName: administrator.firstName,
        lastName: administrator.lastName,
        role: UserRole.ADMIN,
        isActive: administrator.isActive,
        emailVerified: administrator.emailVerified
    };
}
