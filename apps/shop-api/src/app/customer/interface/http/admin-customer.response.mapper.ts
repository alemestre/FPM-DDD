import { toCustomerProfileResponse } from './customer-profile.response.mapper';
import type { AdminCustomerResponseDto } from '@fpm/contracts';
import type { Customer } from '../../domain/customer.entity';

/** The customer profile, plus whether the email is verified: only the admin sees it. */
export function toAdminCustomerResponse(customer: Customer): AdminCustomerResponseDto {
    return { ...toCustomerProfileResponse(customer), emailVerified: customer.emailVerified };
}
