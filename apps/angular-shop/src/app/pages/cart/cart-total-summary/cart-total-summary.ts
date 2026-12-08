import { NotificationService } from '../../../services/notification.service';
import { CartService } from '../../../services/cart.service';
import { Component, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';

@Component({
    selector: 'app-cart-total-summary',
    imports: [CurrencyPipe],
    templateUrl: './cart-total-summary.html'
})
export class CartTotalSummaryComponent {
    private readonly notificationService = inject(NotificationService);
    private readonly cartService = inject(CartService);
    private readonly router = inject(Router);

    /** Masque « Passer au paiement » et « Vider le panier » (page checkout). */
    readonly showActions = input(true);

    // Expose cart service for template
    get cart() {
        return this.cartService;
    }

    proceedToCheckout(): void {
        if (this.cartService.isEmpty()) {
            this.notificationService.showError(
                'Your cart is empty. Add some items before checkout.'
            );
            return;
        }

        // Navigate to checkout page
        void this.router.navigate(['/checkout']);
    }

    clearCart(): void {
        if (this.cartService.isEmpty()) {
            this.notificationService.showInfo('Votre panier est deja vide.');
            return;
        }

        this.cartService.clearCart();
    }
}
