import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/error';
import { Order, OrderStatus } from '../../core/models';
import { ReportsComponent } from './reports.component';

/** The shop's own view: book cash payments, move orders along and look at reports. No login (guest-only project). */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, ReportsComponent],
  template: `
    <header class="page-head">
      <div>
        <h1>Shop</h1>
        <p class="muted">Orders and reports.</p>
      </div>
      @if (tab() === 'orders') {
        <button type="button" class="btn ghost small" (click)="load()">Refresh</button>
      }
    </header>

    <nav class="tabs">
      <button type="button" class="tab" [class.active]="tab() === 'orders'" (click)="tab.set('orders')">Orders</button>
      <button type="button" class="tab" [class.active]="tab() === 'reports'" (click)="tab.set('reports')">Reports</button>
    </nav>

    @if (tab() === 'reports') {

      <app-reports/>

    } @else {

      <div class="chips">
        <button type="button" class="chip" [class.active]="status() === 'ALL'" (click)="filter('ALL')">All</button>
        @for (s of statuses; track s) {
          <button type="button" class="chip" [class.active]="status() === s" (click)="filter(s)">{{ s }}</button>
        }
      </div>

      @if (error(); as e) { <div class="alert error">{{ e }}</div> }

      <div class="grid">
        @for (o of orders(); track o.id) {
          <article class="order">
            <div class="head">
              <strong class="id">#{{ o.id }}</strong>
              <span [class]="'status ' + o.status">{{ o.status }}</span>
              <strong class="total">{{ o.totalPrice | currency:'EUR' }}</strong>
            </div>

            <p class="when">
              {{ o.fulfillmentType === 'PICKUP' ? 'Pick-up' : 'Delivery' }} · {{ o.deliveryDate | date:'mediumDate' }}
              @if (o.payment; as p) {
                <span class="muted"> · {{ p.method === 'CARD' ? 'Card' : 'Cash' }}, {{ p.status === 'PAID' ? 'paid' : 'not paid yet' }}</span>
              }
            </p>

            <ul class="lines">
              @for (l of o.lines; track l.id) { <li>{{ l.quantity }}× {{ l.productName }}</li> }
            </ul>

            @if ((o.payment?.method === 'CASH' && o.payment?.status === 'PENDING' && o.status === 'NEW') || o.status === 'PAID' || o.status === 'READY') {
              <div class="actions">
                @if (o.payment?.method === 'CASH' && o.payment?.status === 'PENDING' && o.status === 'NEW') {
                  <input type="number" min="0" step="0.01" placeholder="Cash given" [name]="'cash' + o.id"
                         [ngModel]="given()[o.id]" (ngModelChange)="setGiven(o.id, $event)">
                  <button type="button" class="btn small" (click)="payCash(o)">Book cash payment</button>
                }
                @if (o.status === 'PAID') {
                  <button type="button" class="btn small" (click)="move(o, 'READY')">Mark ready</button>
                }
                @if (o.status === 'READY') {
                  <button type="button" class="btn small" (click)="move(o, 'COMPLETED')">Mark completed</button>
                }
              </div>
            }
          </article>
        } @empty {
          <p class="muted">No orders.</p>
        }
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.4rem; }
    .page-head h1 { font-size: clamp(2.2rem, 4vw, 3.2rem); line-height: 1; }
    .page-head p { margin: .6rem 0 0; }

    .tabs { display: flex; gap: 1.6rem; margin-bottom: 1.6rem; border-bottom: 1px solid var(--line); }
    .tab { border: 0; background: none; font: inherit; font-size: 1rem; padding: .5rem 0; cursor: pointer; color: var(--muted);
      border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all .15s; }
    .tab:hover { color: var(--ink); }
    .tab.active { color: var(--ink); border-bottom-color: var(--brand); }

    .chips { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: 1.6rem; }
    .chip { border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: .35rem 1rem; cursor: pointer;
      font: inherit; font-size: .82rem; color: var(--ink); transition: all .15s; }
    .chip:hover { border-color: var(--brand); }
    .chip.active { background: var(--brand); border-color: var(--brand); color: var(--cream); }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1.1rem; align-items: start; }
    .order { background: var(--card); border: 1px solid var(--line); border-radius: 24px; padding: 1.3rem 1.5rem; }
    .head { display: flex; align-items: center; gap: .7rem; }
    .id { font-family: var(--serif); font-weight: 400; font-size: 1.5rem; letter-spacing: -.02em; }
    .total { margin-left: auto; font-family: var(--serif); font-weight: 400; font-size: 1.4rem; }
    .when { margin: .5rem 0 .2rem; font-size: .88rem; }
    .lines { margin: .5rem 0 0; padding: 0; list-style: none; font-size: .92rem; }
    .lines li { padding: .35rem 0; border-top: 1px solid var(--line); }
    .actions { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: .9rem; }
    .actions input { width: 9rem; padding: .45rem .9rem; }
  `]
})
export class AdminComponent {
  private readonly api = inject(ApiService);

  readonly tab = signal<'orders' | 'reports'>('orders');
  readonly statuses: OrderStatus[] = ['NEW', 'PAID', 'READY', 'COMPLETED', 'CANCELLED'];
  readonly status = signal<'ALL' | OrderStatus>('NEW');
  readonly orders = signal<Order[]>([]);
  readonly error = signal<string | null>(null);
  readonly given = signal<Record<number, number | null>>({});

  constructor() {
    this.load();
  }

  filter(s: 'ALL' | OrderStatus): void {
    this.status.set(s);
    this.load();
  }

  load(): void {
    this.error.set(null);
    const s = this.status();
    this.api.orders(s === 'ALL' ? {} : { status: s }).subscribe({
      next: list => this.orders.set(list),
      error: err => this.error.set(errorMessage(err))
    });
  }

  setGiven(orderId: number, value: number | null): void {
    this.given.update(g => ({ ...g, [orderId]: value }));
  }

  payCash(order: Order): void {
    const amount = this.given()[order.id];
    if (amount == null || amount <= 0) {
      this.error.set('Enter the cash amount the customer gave.');
      return;
    }
    this.error.set(null);
    this.api.payCash(order.id, amount).subscribe({
      next: () => this.load(),
      error: err => this.error.set(errorMessage(err))
    });
  }

  move(order: Order, target: 'READY' | 'COMPLETED'): void {
    this.error.set(null);
    this.api.setStatus(order.id, target).subscribe({
      next: () => this.load(),
      error: err => this.error.set(errorMessage(err))
    });
  }
}