import type { Prisma } from '../../../generated/prisma/client';
import { PostalAddress } from '../../shared/domain/value-objects/postal-address.value-object';
import { CustomerRepository, type CustomerListFilter } from '../domain/customer.repository';
import { PrismaService } from '../../../prisma/prisma.service';
import { Customer } from '../domain/customer.entity';
import { Injectable } from '@nestjs/common';

/** Names, email and its verification live on the user row, contact details on the customer row. */
const CUSTOMER_INCLUDE = {
    user: { select: { email: true, emailVerified: true, firstName: true, lastName: true } }
} as const satisfies Prisma.CustomerInclude;

type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof CUSTOMER_INCLUDE }>;

@Injectable()
export class PrismaCustomerRepository implements CustomerRepository {
    constructor(private readonly prisma: PrismaService) {}

    async findById(id: string): Promise<Customer | null> {
        const row = await this.prisma.customer.findUnique({
            where: { id },
            include: CUSTOMER_INCLUDE
        });

        return row ? this.toDomain(row) : null;
    }

    async findAll({ emailVerified, isActive }: CustomerListFilter): Promise<Customer[]> {
        const user = {
            ...(emailVerified === undefined ? {} : { emailVerified }),
            ...(isActive === undefined ? {} : { isActive })
        };
        const rows = await this.prisma.customer.findMany({
            where: Object.keys(user).length === 0 ? {} : { user },
            include: CUSTOMER_INCLUDE,
            orderBy: [{ user: { lastName: 'asc' } }, { user: { firstName: 'asc' } }]
        });

        return rows.map((row) => this.toDomain(row));
    }

    /** The profile spans two tables: both are written in one transaction. */
    async save(customer: Customer): Promise<void> {
        const { address } = customer;

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: customer.id },
                data: { firstName: customer.firstName, lastName: customer.lastName }
            }),
            this.prisma.customer.update({
                where: { id: customer.id },
                data: {
                    phone: customer.phone,
                    addressLine1: address.line1,
                    addressLine2: address.line2,
                    postalCode: address.postalCode,
                    city: address.city
                }
            })
        ]);
    }

    private toDomain(row: CustomerRow): Customer {
        const { addressLine1, addressLine2, postalCode, city } = row;
        const address = PostalAddress.create({
            line1: addressLine1,
            line2: addressLine2,
            postalCode,
            city
        });

        const { user } = row;
        return Customer.reconstitute(
            row.id,
            user.email,
            user.firstName,
            user.lastName,
            row.phone,
            address,
            user.emailVerified
        );
    }
}
