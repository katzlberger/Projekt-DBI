import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/error';
import { Order } from '../../core/models';
import { getSavedEmail, saveEmail } from '../../core/session';

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <header class="page-head">
      <h1>My <em>orders</em></h1>
      <p class="muted">Everything you have ordered, in one place.</p>
    </header>

    <div class="layout">

      <!-- ===== left: find your orders ===== -->
      <aside class="lookup">
        <p class="eyebrow">Find your orders</p>
        <h2>Your <em>e-mail</em></h2>
        <p class="small">There are no accounts: enter the e-mail address you ordered with.</p>

        <form (ngSubmit)="load()">
          <input type="email" name="email" placeholder="you&#64;example.com" required
                 [ngModel]="email()" (ngModelChange)="email.set($event)" aria-label="E-mail">
          <button class="btn" type="submit" [disabled]="loading() || !email().trim()">
            {{ loading() ? 'Loading…' : 'Show my orders' }}
          </button>
        </form>

        @if (orders(); as list) {
          <p class="count">{{ list.length }} {{ list.length === 1 ? 'order' : 'orders' }} found</p>
        }
      </aside>

      <!-- ===== right: the orders ===== -->
      <section class="results">
        @if (error(); as e) { <div class="alert error">{{ e }}</div> }

        @if (orders(); as list) {
          @if (list.length === 0) {
            <div class="empty">
              <p>No orders found for this e-mail.</p>
              <a class="btn" routerLink="/builder">Build a bouquet</a>
            </div>
          }

          @for (o of list; track o.id) {
            <article class="order">
              <div class="order-head">
                <div class="title">
                  <h3>Order #{{ o.id }}</h3>
                  <span [class]="'status ' + o.status">{{ o.status }}</span>
                </div>
                <span class="muted when">placed {{ o.orderDate | date:'medium' }}</span>
              </div>

              <div class="where">
                @if (o.fulfillmentType === 'PICKUP') {
                  <span class="label">Pick-up</span>
                  <strong>{{ o.deliveryDate | date:'fullDate' }}</strong>
                } @else {
                  <span class="label">Delivery</span>
                  <strong>{{ o.deliveryDate | date:'fullDate' }}</strong>
                  <span class="muted">to {{ o.deliveryAddress?.street }}, {{ o.deliveryAddress?.zip }} {{ o.deliveryAddress?.city }}</span>
                }
              </div>

              <ul class="rows">
                @for (l of o.lines; track l.id) {
                  <li>
                    <span class="name">{{ l.productName }} <span class="muted type">{{ l.productType.toLowerCase() }}</span></span>
                    <span class="qty">{{ l.quantity }} × {{ l.unitPrice | currency:'EUR' }}</span>
                    <span class="sum">{{ l.lineTotal | currency:'EUR' }}</span>
                  </li>
                }
              </ul>

              <div class="order-foot">
                <div class="foot-left">
                  @if (o.payment; as p) {
                    <p class="pay muted">
                      {{ p.method === 'CARD' ? 'Card' + (p.last4Digits ? ' ending ' + p.last4Digits : '') : 'Cash' }} ·
                      {{ p.status === 'PAID' ? 'paid' : 'to be paid at pick-up' }}
                    </p>
                  }
                  @if (o.status === 'NEW') {
                    <button type="button" class="cancel" (click)="cancel(o)">Cancel order</button>
                  }
                </div>
                <div class="total">
                  <span>Total</span>
                  <strong>{{ o.totalPrice | currency:'EUR' }}</strong>
                </div>
              </div>
            </article>
          }
        } @else if (!loading()) {
          <div class="empty">
            <p>Enter your e-mail on the left to see your orders.</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .page-head { margin-bottom: 2.4rem; }
    .page-head h1 { font-size: clamp(2.2rem, 4vw, 3.2rem); line-height: 1; }
    .page-head h1 em { color: #b8647a; }
    .page-head p { margin: .6rem 0 0; }

    .layout { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 2.25rem; align-items: start; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .lookup { position: static; } }

    /* ===== lookup panel (same dark look with the pink and green glow as the bouquet panel) ===== */
    .lookup { position: sticky; top: 5.4rem; border-radius: 36px; padding: 1.9rem; color: var(--cream);
      box-shadow: 0 24px 50px rgba(31,26,22,.25);
      background:
          radial-gradient(circle at 85% 10%, rgba(231,169,182,.16), transparent 52%),
          radial-gradient(circle at 5% 100%, rgba(95,160,110,.22), transparent 55%),
          var(--dark); }
    .lookup .eyebrow { color: rgba(244,237,223,.5); }
    .lookup h2 { color: var(--cream); font-size: 2.1rem; margin: 0 0 .7rem; }
    .lookup h2 em { color: var(--accent); }
    .small { font-size: .88rem; margin: 0 0 1.4rem; color: rgba(244,237,223,.6); }
    .lookup form { display: flex; flex-direction: column; gap: .7rem; }
    .lookup input { background: rgba(244,237,223,.08); border-color: rgba(244,237,223,.22); color: var(--cream); }
    .lookup input::placeholder { color: rgba(244,237,223,.4); }
    .lookup input:focus-visible { outline: 2px solid var(--cream); outline-offset: 2px; }
    .lookup .btn { background: var(--cream); border-color: var(--cream); color: var(--ink); padding: .85rem 1.3rem; }
    .lookup .btn:hover:not(:disabled) { background: #fff; border-color: #fff; }
    .count { margin: 1.2rem 0 0; font-size: .85rem; color: #9fd3ab; }

    /* ===== orders ===== */
    .results { display: flex; flex-direction: column; gap: 1.25rem; min-width: 0; }
    .order { background: var(--card); border: 1px solid var(--line); border-radius: 30px; padding: 1.5rem 1.8rem 1.6rem; }
    .order-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .title { display: flex; align-items: center; gap: .8rem; }
    .title h3 { margin: 0; font-size: 1.7rem; }
    .when { font-size: .82rem; }

    .where { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem .75rem; margin: 1.1rem 0 1rem;
      padding: .8rem 1.1rem; background: rgba(47,74,58,.08); border-radius: 16px; font-size: .92rem; }
    .label { font-size: .66rem; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--brand); }

    .rows { list-style: none; margin: 0; padding: 0; }
    .rows li { display: grid; grid-template-columns: minmax(0, 1fr) auto 5.5rem; gap: 1rem; align-items: baseline;
      padding: .7rem 0; border-bottom: 1px solid var(--line); }
    .type { font-size: .78rem; margin-left: .35rem; text-transform: lowercase; }
    .qty { color: var(--muted); font-size: .88rem; white-space: nowrap; }
    .sum { text-align: right; font-weight: 500; }

    .order-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-top: 1.3rem; }
    .pay { font-size: .85rem; margin: 0 0 .7rem; }
    .total { display: flex; flex-direction: column; align-items: flex-end; margin-left: auto; }
    .total span { font-size: .68rem; font-weight: 500; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); }
    .total strong { font-family: var(--serif); font-weight: 400; font-size: 2.4rem; letter-spacing: -.03em; line-height: 1.05; }

    .cancel { font: inherit; font-size: .85rem; padding: .45rem 1.1rem; border-radius: 999px; border: 1px solid var(--danger);
      background: transparent; color: var(--danger); cursor: pointer; transition: all .15s; }
    .cancel:hover { background: var(--danger); color: #fff; }

    .empty { text-align: center; padding: 3.5rem 1rem; border: 1px dashed var(--line); border-radius: 30px; color: var(--muted); }
    .empty p { margin: 0 0 1rem; }
    .empty p:last-child { margin: 0; }
  `]
})
export class PurchasesComponent {
  private readonly api = inject(ApiService);

  readonly email = signal(getSavedEmail());
  readonly orders = signal<Order[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    if (this.email()) this.load();
  }

  load(): void {
    const email = this.email().trim();
    if (!email) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.orders({ email }).subscribe({
      next: list => {
        saveEmail(email.toLowerCase());
        this.orders.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  cancel(order: Order): void {
    if (!confirm(`Cancel order #${order.id}?`)) return;
    this.error.set(null);
    this.api.cancelOrder(order.id).subscribe({
      next: updated => this.orders.update(list => (list ?? []).map(o => (o.id === updated.id ? updated : o))),
      error: err => this.error.set(errorMessage(err))
    });
  }
}
