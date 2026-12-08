import { CreateAdministratorUseCase } from './application/use-cases/create-administrator.use-case';
import { DeleteAdministratorUseCase } from './application/use-cases/delete-administrator.use-case';
import { UpdateAdministratorUseCase } from './application/use-cases/update-administrator.use-case';
import { ListAdministratorsUseCase } from './application/use-cases/list-administrators.use-case';
import { GetAdministratorUseCase } from './application/use-cases/get-administrator.use-case';
import { PrismaAdministratorRepository } from './infrastructure/prisma-administrator.repository';
import { AdminAdministratorController } from './interface/http/admin-administrator.controller';
import { AuthAdministratorInvitation } from './infrastructure/auth-administrator-invitation';
import { OwnAccountErrorFilter } from './interface/http/error/own-account-error.filter';
import { AdministratorInvitation } from './application/ports/administrator-invitation';
import { AdministratorRepository } from './domain/administrator.repository';
import { AuthModule } from '../auth/auth.module';
import { APP_FILTER } from '@nestjs/core';
import { Module } from '@nestjs/common';

@Module({
    // Provides the guards behind @OnlyAdmin, and SendPasswordSetupLinkUseCase for the invitation email.
    imports: [AuthModule],
    controllers: [AdminAdministratorController],
    providers: [
        ListAdministratorsUseCase,
        GetAdministratorUseCase,
        CreateAdministratorUseCase,
        UpdateAdministratorUseCase,
        DeleteAdministratorUseCase,
        { provide: AdministratorRepository, useClass: PrismaAdministratorRepository },
        { provide: AdministratorInvitation, useClass: AuthAdministratorInvitation },
        { provide: APP_FILTER, useClass: OwnAccountErrorFilter }
    ]
})
export class AdministratorModule {}
