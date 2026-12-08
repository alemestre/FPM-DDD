import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    Signal,
    signal
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ADMIN_LOGIN_URL } from '../../guards/admin.guard';
import { AuthService } from '../../services/auth.service';
import { AdminOrderService } from '../../services/entities/admin/admin-order.service';
import { CURRENT_ORDER_STATUSES } from '../../services/entities/orders.service';

interface AdminNavItem {
    label: string;
    /** Classe Bootstrap Icons, sans le préfixe `bi`. */
    icon: string;
    link: string;
    /** Actif seulement sur ce lien exact (le tableau de bord, sinon il serait actif partout). */
    exact?: boolean;
    badge?: string | number;
}

@Component({
    selector: 'app-admin-layout',
    imports: [RouterLink, RouterLinkActive, RouterOutlet],
    templateUrl: './admin-layout.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(document:keydown.escape)': 'closeSidebar()' }
})
export class AdminLayout {
    protected readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    protected readonly ordersResource = inject(AdminOrderService).entitiesResource();

    public pendingOrdersCount = computed(() => {
        // `value()` lève une erreur quand la ressource est en erreur (401, réseau…).
        const orders = this.ordersResource.hasValue() ? this.ordersResource.value() : [];
        return orders.filter((order) => order.status === 'PENDING').length;
    });

    protected readonly navItems: Signal<AdminNavItem[]> = computed(() => [
        { label: 'Tableau de bord', icon: 'bi-speedometer2', link: '/admin', exact: true },
        { label: 'Produits', icon: 'bi-basket', link: '/admin/produits' },
        { label: 'Catégories', icon: 'bi-tags', link: '/admin/categories' },
        { label: 'Producteurs', icon: 'bi-shop', link: '/admin/producteurs' },
        {
            label: 'Commandes',
            icon: 'bi-receipt',
            link: '/admin/commandes',
            badge: this.pendingOrdersCount()
        },
        { label: 'Clients', icon: 'bi-people', link: '/admin/clients' },
        { label: 'Administrateurs', icon: 'bi-person-badge', link: '/admin/administrateurs' }
    ]);

    /** Sidebar ouverte sur mobile (sous lg) ; à partir de lg elle est toujours visible. */
    protected readonly sidebarOpen = signal(false);

    protected openSidebar(): void {
        this.sidebarOpen.set(true);
    }

    protected closeSidebar(): void {
        this.sidebarOpen.set(false);
    }

    protected logout(): void {
        this.closeSidebar();
        this.authService.logout().subscribe({
            // Si l'API échoue, la session reste ouverte : le garde de /admin/login renvoie alors sur le tableau de bord.
            complete: () => this.router.navigateByUrl(ADMIN_LOGIN_URL),
            error: () => this.router.navigateByUrl(ADMIN_LOGIN_URL)
        });
    }
}
