import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CartService } from './core/cart.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="site-header">
      <a class="brand" routerLink="/builder">&#10048; Flower Shop</a>
      <nav>
        <a routerLink="/builder" routerLinkActive="active">Build a bouquet</a>
        <a routerLink="/extras" routerLinkActive="active">Extras</a>
        <a routerLink="/purchases" routerLinkActive="active">My orders</a>
        <a routerLink="/admin" routerLinkActive="active">Shop</a>
      </nav>
      <a class="cart" routerLink="/checkout" routerLinkActive="active">
        Cart
        @if (cart.count() > 0) { <span class="badge">{{ cart.count() }}</span> }
      </a>
    </header>
    <main class="page"><router-outlet /></main>
  `
})
export class AppComponent {
  protected readonly cart = inject(CartService);
}
