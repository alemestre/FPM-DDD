import { DomainValidationErrorFilter } from '../../../shared/interface/http/domain-validation-error.filter';
import { EmailAlreadyUsedErrorFilter } from '../../../auth/interface/http/error/email-already-used-error.filter';
import { EmailAlreadyUsedError } from '../../../shared/domain/errors/email-already-used.error';
import { GetCurrentUserUseCase } from '../../../auth/application/use-cases/get-current-user.use-case';
import { JwtCookieAuthGuard } from '../../../auth/interface/http/guards/jwt-cookie-auth.guard';
import { JwtCookieStrategy } from '../../../auth/interface/http/strategies/jwt-cookie.strategy';
import { CreateAdministratorUseCase } from '../../application/use-cases/create-administrator.use-case';
import { DeleteAdministratorUseCase } from '../../application/use-cases/delete-administrator.use-case';
import { UpdateAdministratorUseCase } from '../../application/use-cases/update-administrator.use-case';
import { ListAdministratorsUseCase } from '../../application/use-cases/list-administrators.use-case';
import { GetAdministratorUseCase } from '../../application/use-cases/get-administrator.use-case';
import {
    ALEX_ID,
    InMemoryAdministratorRepository,
    SAM_ID,
    alex,
    sam
} from '../../application/use-cases/testing';
import { AdministratorInvitation } from '../../application/ports/administrator-invitation';
import { ACCESS_TOKEN_COOKIE } from '../../../auth/interface/http/auth.constants';
import { AdministratorRepository } from '../../domain/administrator.repository';
import { Administrator } from '../../domain/administrator.entity';
import { AdminGuard } from '../../../auth/interface/http/guards/admin.guard';
import { OwnAccountErrorFilter } from './error/own-account-error.filter';
import { AdminAdministratorController } from './admin-administrator.controller';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ZodValidationPipe } from 'nestjs-zod';
import { Test } from '@nestjs/testing';
import { UserRole } from '@fpm/tools';
import cookieParser from 'cookie-parser';

// @nestjs/config est publié en ESM, que ts-jest ne charge pas : seul le jeton ConfigService est utile ici.
jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

const CUSTOMER_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';
const UNKNOWN_ID = '7a1e2b3c-4d5e-4f60-8a9b-0c1d2e3f4a5b';

const ALEX = {
    id: ALEX_ID,
    email: 'alex.martin@example.fr',
    firstName: 'Alex',
    lastName: 'Martin',
    role: 'ADMIN',
    isActive: true,
    emailVerified: true
};
const SAM = {
    id: SAM_ID,
    email: 'sam.lebris@example.fr',
    firstName: 'Sam',
    lastName: 'Le Bris',
    role: 'ADMIN',
    isActive: false,
    emailVerified: true
};
const NEW_ADMIN = {
    firstName: 'Lou',
    lastName: 'Kerjean',
    email: 'lou.kerjean@example.fr',
    isActive: true
};

describe('AdminAdministratorController (HTTP)', () => {
    let app: INestApplication;
    let repository: InMemoryAdministratorRepository;
    let baseUrl: string;
    let adminCookie: string;
    let customerCookie: string;

    // AdminGuard relit le rôle via ce use case : on le simule plutôt que de monter le contexte auth.
    const getCurrentUser = {
        execute: jest.fn(async (userId: string) => ({
            id: userId,
            role: userId === CUSTOMER_ID ? UserRole.CUSTOMER : UserRole.ADMIN
        }))
    };
    const invitation = { invite: jest.fn() };

    const requestAs = async (
        cookie: string | null,
        method: string,
        path: string,
        body?: unknown
    ) => {
        const response = await fetch(`${baseUrl}/admin/administrators${path}`, {
            method,
            headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
            ...(body !== undefined && { body: JSON.stringify(body) })
        });
        const text = await response.text();
        return { status: response.status, body: text ? JSON.parse(text) : undefined };
    };
    /** Requête d'Alex, administrateur connecté. */
    const request = (method: string, path: string, body?: unknown) =>
        requestAs(adminCookie, method, path, body);

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [JwtModule.register({ secret: 'test-secret' })],
            controllers: [AdminAdministratorController],
            providers: [
                JwtCookieAuthGuard,
                JwtCookieStrategy,
                AdminGuard,
                { provide: GetCurrentUserUseCase, useValue: getCurrentUser },
                { provide: ConfigService, useValue: { getOrThrow: () => 'test-secret' } },
                ListAdministratorsUseCase,
                GetAdministratorUseCase,
                CreateAdministratorUseCase,
                UpdateAdministratorUseCase,
                DeleteAdministratorUseCase,
                { provide: AdministratorRepository, useClass: InMemoryAdministratorRepository },
                { provide: AdministratorInvitation, useValue: invitation },
                { provide: APP_PIPE, useClass: ZodValidationPipe },
                { provide: APP_FILTER, useClass: DomainValidationErrorFilter },
                { provide: APP_FILTER, useClass: EmailAlreadyUsedErrorFilter },
                { provide: APP_FILTER, useClass: OwnAccountErrorFilter }
            ]
        }).compile();

        app = moduleRef.createNestApplication();
        app.use(cookieParser());
        await app.listen(0);
        baseUrl = await app.getUrl();
        repository = moduleRef.get(AdministratorRepository);

        const jwt = moduleRef.get(JwtService);
        adminCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: ALEX_ID })}`;
        customerCookie = `${ACCESS_TOKEN_COOKIE}=${await jwt.signAsync({ sub: CUSTOMER_ID })}`;
    });

    beforeEach(() => {
        invitation.invite.mockReset();
        repository.administrators.clear();
        repository.administrators.set(ALEX_ID, alex());
        repository.administrators.set(SAM_ID, sam());
    });

    afterAll(async () => {
        await app.close();
    });

    describe('accès', () => {
        const routes: [string, string][] = [
            ['GET', ''],
            ['GET', `/${SAM_ID}`],
            ['POST', ''],
            ['PATCH', `/${SAM_ID}`],
            ['DELETE', `/${SAM_ID}`]
        ];

        it.each(routes)('%s %s renvoie 401 sans session', async (method, path) => {
            expect((await requestAs(null, method, path)).status).toBe(401);
        });

        it.each(routes)('%s %s renvoie 403 pour un client', async (method, path) => {
            expect((await requestAs(customerCookie, method, path)).status).toBe(403);
        });
    });

    describe('GET /admin/administrators', () => {
        it('liste tous les administrateurs sans filtre', async () => {
            expect(await request('GET', '')).toEqual({ status: 200, body: [ALEX, SAM] });
        });

        it('filtre sur ?isActive=false', async () => {
            expect(await request('GET', '?isActive=false')).toEqual({ status: 200, body: [SAM] });
        });

        it("renvoie 400 si le filtre n'est pas true ou false", async () => {
            expect((await request('GET', '?isActive=oui')).status).toBe(400);
        });
    });

    describe('GET /admin/administrators/:id', () => {
        it("renvoie la fiche d'un administrateur", async () => {
            expect(await request('GET', `/${SAM_ID}`)).toEqual({ status: 200, body: SAM });
        });

        it("renvoie 404 si l'administrateur n'existe pas", async () => {
            expect((await request('GET', `/${UNKNOWN_ID}`)).status).toBe(404);
        });

        it("renvoie 400 si l'id n'est pas un UUID", async () => {
            expect((await request('GET', '/abc')).status).toBe(400);
        });
    });

    describe('POST /admin/administrators', () => {
        it("crée l'administrateur avec son invitation en attente, l'invite à choisir son mot de passe, et renvoie 201", async () => {
            const { status, body } = await request('POST', '', NEW_ADMIN);

            expect(status).toBe(201);
            expect(body).toEqual({
                ...NEW_ADMIN,
                id: expect.stringMatching(/^[0-9a-f-]{36}$/),
                role: 'ADMIN',
                emailVerified: false
            });
            expect(repository.administrators.get(body.id)?.email).toBe('lou.kerjean@example.fr');
            expect(invitation.invite).toHaveBeenCalledWith(
                expect.objectContaining({ id: body.id })
            );
        });

        it("renvoie 409 si l'e-mail est déjà pris", async () => {
            jest.spyOn(repository, 'create').mockRejectedValueOnce(new EmailAlreadyUsedError());

            const { status, body } = await request('POST', '', NEW_ADMIN);

            expect(status).toBe(409);
            expect(body.message).toBe('Un compte existe déjà avec cette adresse email');
            expect(invitation.invite).not.toHaveBeenCalled();
        });

        it.each([
            ['un e-mail mal formé', { ...NEW_ADMIN, email: 'lou' }],
            [
                'un champ manquant',
                { firstName: 'Lou', lastName: 'Kerjean', email: 'lou.kerjean@example.fr' }
            ],
            ['un prénom vide (règle du domaine)', { ...NEW_ADMIN, firstName: '  ' }]
        ])('renvoie 400 pour %s', async (_case, body) => {
            expect((await request('POST', '', body)).status).toBe(400);
        });
    });

    describe('PATCH /admin/administrators/:id', () => {
        it('ne change que les champs envoyés', async () => {
            expect(
                await request('PATCH', `/${SAM_ID}`, { isActive: true, lastName: 'Le Gall' })
            ).toEqual({
                status: 200,
                body: { ...SAM, lastName: 'Le Gall', isActive: true }
            });
        });

        it("renvoie 409 quand l'administrateur se désactive lui-même", async () => {
            const { status, body } = await request('PATCH', `/${ALEX_ID}`, { isActive: false });

            expect(status).toBe(409);
            expect(body.message).toBe(
                'Vous ne pouvez pas supprimer ou désactiver votre propre compte'
            );
            expect(repository.administrators.get(ALEX_ID)?.isActive).toBe(true);
        });

        it("renvoie l'invitation quand l'e-mail d'un administrateur invité change", async () => {
            const lou = Administrator.reconstitute(UNKNOWN_ID, {
                email: 'lou.kerjen@example.fr',
                firstName: 'Lou',
                lastName: 'Kerjean',
                isActive: true,
                emailVerified: false
            });
            repository.administrators.set(UNKNOWN_ID, lou);

            const { status, body } = await request('PATCH', `/${UNKNOWN_ID}`, {
                email: 'lou.kerjean@example.fr'
            });

            expect(status).toBe(200);
            expect(body).toMatchObject({ email: 'lou.kerjean@example.fr', emailVerified: false });
            expect(invitation.invite).toHaveBeenCalledWith(
                expect.objectContaining({ id: UNKNOWN_ID })
            );
        });

        it('renvoie 400 pour un champ inconnu', async () => {
            expect((await request('PATCH', `/${SAM_ID}`, { role: 'CUSTOMER' })).status).toBe(400);
        });

        it("renvoie 404 si l'administrateur n'existe pas", async () => {
            expect((await request('PATCH', `/${UNKNOWN_ID}`, { firstName: 'Lou' })).status).toBe(
                404
            );
        });
    });

    describe('DELETE /admin/administrators/:id', () => {
        it('supprime un autre administrateur et renvoie 204', async () => {
            expect(await request('DELETE', `/${SAM_ID}`)).toEqual({ status: 204, body: undefined });
            expect(repository.administrators.has(SAM_ID)).toBe(false);
        });

        it("renvoie 409 quand l'administrateur se supprime lui-même", async () => {
            expect((await request('DELETE', `/${ALEX_ID}`)).status).toBe(409);
            expect(repository.administrators.has(ALEX_ID)).toBe(true);
        });

        it("renvoie 404 si l'administrateur n'existe pas", async () => {
            expect((await request('DELETE', `/${UNKNOWN_ID}`)).status).toBe(404);
        });
    });
});
