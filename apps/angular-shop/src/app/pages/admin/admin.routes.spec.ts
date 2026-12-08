import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../services/auth.service';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import type { User } from '../../models/entities/user';
import { TestBed } from '@angular/core/testing';
import { adminRoutes } from './admin.routes';
import { signal } from '@angular/core';

const CATEGORY_ID = 'b3bb189e-8bf9-4888-9912-ace4e6543002';
const PRODUCER_ID = 'c4f2a8d1-3b6e-4f7a-9d2c-1e5b8a7f6c30';
const PRODUCT_ID = 'e3bb189e-8bf9-4888-9912-ace4e6543002';
const CUSTOMER_ID = '3f0c9a52-8a6e-4c1b-9d57-2b1e7f4a6c10';
const ADMINISTRATOR_ID = '9b2d7c1e-4f3a-4e8b-a6d5-1c0f2e3d4b5a';
const ORDER_ID = '6d4e2f1a-8b3c-4d5e-9f60-7a1b2c3d4e5f';
const ADMIN: User = {
    id: 'a-1',
    email: 'admin@example.fr',
    firstName: 'Alice',
    lastName: 'Martin',
    role: 'ADMIN'
};

describe("routes de l'espace admin", () => {
    const currentUser = signal<User | null>(null);
    const isAdmin = signal(false);

    const harnessAs = async (user: User | null) => {
        currentUser.set(user);
        isAdmin.set(user?.role === 'ADMIN');
        TestBed.configureTestingModule({
            providers: [
                provideRouter(adminRoutes),
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: AuthService,
                    useValue: { currentUser, isAdmin, isConnected: signal(user !== null) }
                }
            ]
        });
        return RouterTestingHarness.create();
    };

    const currentUrl = () => TestBed.inject(Router).url;

    it('affiche le tableau de bord sur /admin pour un admin', async () => {
        const harness = await harnessAs(ADMIN);

        await harness.navigateByUrl('/admin');

        expect(currentUrl()).toBe('/admin');
        expect(
            harness.fixture.nativeElement.querySelector('app-admin-home')?.textContent
        ).toContain('Bonjour Alice');
    });

    it('ramène un admin sur le tableau de bord depuis une page admin inconnue', async () => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl('/admin/inconnue');

        expect(currentUrl()).toBe('/admin');
    });

    it('ramène un admin déjà connecté de /admin/login vers le tableau de bord', async () => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl('/admin/login');

        expect(currentUrl()).toBe('/admin');
    });

    it.each([
        ['un visiteur', null],
        ['un client', { ...ADMIN, role: 'CUSTOMER' } satisfies User]
    ])('envoie %s de /admin vers /admin/login', async (_case, user) => {
        const harness = await harnessAs(user);
        await harness.navigateByUrl('/admin');

        expect(currentUrl()).toBe('/admin/login');
    });

    it('ouvre /admin/definir-mot-de-passe sans session, avec la page de définition du mot de passe', async () => {
        const harness = await harnessAs(null);
        await harness.navigateByUrl('/admin/definir-mot-de-passe?token=setup.jwt.token');

        expect(currentUrl()).toBe('/admin/definir-mot-de-passe?token=setup.jwt.token');
        expect(
            harness.fixture.nativeElement.querySelector('app-reset-password h1')?.textContent
        ).toContain('Choisir votre mot de passe');
    });

    it('envoie un visiteur d’une page admin inconnue vers /admin/login, avec le formulaire', async () => {
        const harness = await harnessAs(null);
        await harness.navigateByUrl('/admin/inconnue');

        expect(currentUrl()).toBe('/admin/login');
        expect(harness.fixture.nativeElement.querySelector('app-admin-login')).not.toBeNull();
    });

    it.each([
        ['/admin/commandes', 'app-admin-order-list'],
        [`/admin/commandes/${ORDER_ID}`, 'app-admin-order-detail']
    ])('ouvre %s sur la page commandes', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it("n'a pas de page de modification des commandes : retour au tableau de bord", async () => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(`/admin/commandes/${ORDER_ID}/modifier`);

        expect(currentUrl()).toBe('/admin');
    });

    it('envoie un visiteur de /admin/commandes vers /admin/login', async () => {
        const harness = await harnessAs(null);
        await harness.navigateByUrl('/admin/commandes');

        expect(currentUrl()).toBe('/admin/login');
    });

    it.each([
        ['/admin/categories', 'app-admin-category-list'],
        ['/admin/categories/nouveau', 'app-admin-category-form'],
        [`/admin/categories/${CATEGORY_ID}`, 'app-admin-category-detail'],
        [`/admin/categories/${CATEGORY_ID}/modifier`, 'app-admin-category-form']
    ])('ouvre %s sur la page catégories', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it.each([
        ['/admin/producteurs', 'app-admin-producer-list'],
        ['/admin/producteurs/nouveau', 'app-admin-producer-form'],
        [`/admin/producteurs/${PRODUCER_ID}`, 'app-admin-producer-detail'],
        [`/admin/producteurs/${PRODUCER_ID}/modifier`, 'app-admin-producer-form']
    ])('ouvre %s sur la page producteurs', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it.each([
        ['/admin/produits', 'app-admin-product-list'],
        ['/admin/produits/nouveau', 'app-admin-product-form'],
        [`/admin/produits/${PRODUCT_ID}`, 'app-admin-product-detail'],
        [`/admin/produits/${PRODUCT_ID}/modifier`, 'app-admin-product-form']
    ])('ouvre %s sur la page produits', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it.each([
        ['/admin/clients', 'app-admin-customer-list'],
        [`/admin/clients/${CUSTOMER_ID}`, 'app-admin-customer-detail']
    ])('ouvre %s sur la page clients', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it.each([
        ['/admin/administrateurs', 'app-administrator-list'],
        ['/admin/administrateurs/nouveau', 'app-administrator-form'],
        [`/admin/administrateurs/${ADMINISTRATOR_ID}`, 'app-administrator-detail'],
        [`/admin/administrateurs/${ADMINISTRATOR_ID}/modifier`, 'app-administrator-form']
    ])('ouvre %s sur la page administrateurs', async (url, selector) => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(url);

        expect(currentUrl()).toBe(url);
        expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });

    it("n'a pas de page de modification des clients : retour au tableau de bord", async () => {
        const harness = await harnessAs(ADMIN);
        await harness.navigateByUrl(`/admin/clients/${CUSTOMER_ID}/modifier`);

        expect(currentUrl()).toBe('/admin');
    });
});
