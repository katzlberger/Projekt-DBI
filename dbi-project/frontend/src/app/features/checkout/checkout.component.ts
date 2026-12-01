import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { errorMessage } from '../../core/error';
import { CreateOrderRequest, Order } from '../../core/models';
import { getSavedEmail, saveEmail } from '../../core/session';

function localDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('sv-SE');          // yyyy-MM-dd
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <header class="page-head">
      <h1>Checkout</h1>
    </header>

    @if (placed(); as o) {

      <!-- ===== order placed ===== -->
      <section class="card done">
        <div class="check" aria-hidden="true">✓</div>
        <h2>Thank you! Order #{{ o.id }} is placed</h2>
        <p class="info">
          @if (o.fulfillmentType === 'PICKUP') { Pick it up in the shop on {{ o.deliveryDate | date:'mediumDate' }}. }
          @else { We deliver on {{ o.deliveryDate | date:'mediumDate' }} to {{ o.deliveryAddress?.street }}, {{ o.deliveryAddress?.zip }} {{ o.deliveryAddress?.city }}. }
          @if (o.payment; as p) {
            @if (p.method === 'CARD') { Paid by card ending in {{ p.last4Digits }}. }
            @else { Please pay {{ p.amount | currency:'EUR' }} in cash when you pick it up. }
          }
        </p>

        <ul class="rows">
          @for (l of o.lines; track l.id) {
            <li><span>{{ l.quantity }}× {{ l.productName }}</span><span>{{ l.lineTotal | currency:'EUR' }}</span></li>
          }
        </ul>
        <div class="total"><span>Total</span><strong>{{ o.totalPrice | currency:'EUR' }}</strong></div>

        <div class="actions">
          <a class="btn" routerLink="/purchases">See my orders</a>
          <a class="btn ghost" routerLink="/builder">Build another bouquet</a>
        </div>
      </section>

    } @else if (cart.lines().length === 0) {

      <div class="empty">
        <p>Your cart is empty.</p>
        <a class="btn" routerLink="/builder">Build a bouquet</a>
      </div>

    } @else {

      <div class="layout">

        <!-- ===== form ===== -->
        <form #f="ngForm" class="card" (ngSubmit)="submit(f)" novalidate>

          <div class="step"><span class="num">1</span><h2>Your details</h2></div>
          <div class="form-grid">
            <label class="field">First name
              <input name="firstName" [(ngModel)]="form.firstName" maxlength="100">
            </label>
            <label class="field">Last name *
              <input name="lastName" [(ngModel)]="form.lastName" required maxlength="100">
            </label>
            <label class="field wide">E-mail *
              <input name="email" type="email" [(ngModel)]="form.email" required email maxlength="120">
            </label>
          </div>

          <div class="step"><span class="num">2</span><h2>How do you get it?</h2></div>
          <div class="choices">
            <label class="choice" [class.on]="form.fulfillment === 'PICKUP'">
              <input type="radio" name="fulfillment" value="PICKUP"
                     [ngModel]="form.fulfillment" (ngModelChange)="setFulfillment($event)">
              Pick up in the shop
            </label>
            <label class="choice" [class.on]="form.fulfillment === 'DELIVERY'">
              <input type="radio" name="fulfillment" value="DELIVERY"
                     [ngModel]="form.fulfillment" (ngModelChange)="setFulfillment($event)">
              Delivery
            </label>
          </div>
          <div class="form-grid">
            <label class="field">{{ form.fulfillment === 'PICKUP' ? 'Pick-up date *' : 'Delivery date *' }}
              <input name="date" type="date" [(ngModel)]="form.date" required [min]="today">
            </label>
          </div>
          @if (form.fulfillment === 'DELIVERY') {
            <div class="form-grid">
              <label class="field wide">Street *
                <input name="street" [(ngModel)]="form.street" required maxlength="120">
              </label>
              <label class="field">ZIP *
                <input name="zip" [(ngModel)]="form.zip" required maxlength="10">
              </label>
              <label class="field">City *
                <input name="city" [(ngModel)]="form.city" required maxlength="80">
              </label>
            </div>
          }

          <div class="step"><span class="num">3</span><h2>Payment</h2></div>
          <div class="choices">
            <label class="choice" [class.on]="form.payment === 'CARD'">
              <input type="radio" name="payment" value="CARD"
                     [ngModel]="form.payment" (ngModelChange)="form.payment = $event">
              Card
            </label>
            <label class="choice" [class.on]="form.payment === 'CASH'" [class.off]="form.fulfillment === 'DELIVERY'">
              <input type="radio" name="payment" value="CASH" [disabled]="form.fulfillment === 'DELIVERY'"
                     [ngModel]="form.payment" (ngModelChange)="form.payment = $event">
              Cash at pick-up
            </label>
          </div>
          @if (form.fulfillment === 'DELIVERY') {
            <p class="muted note">Cash is only possible when you pick the order up.</p>
          }
          @if (form.payment === 'CARD') {
            <div class="form-grid">
              <label class="field">Card holder *
                <input name="cardHolder" [(ngModel)]="form.cardHolder" required maxlength="100">
              </label>
              <label class="field">Card number * (16 digits)
                <input name="cardNumber" [(ngModel)]="form.cardNumber" required inputmode="numeric"
                       pattern="[0-9]{16}" maxlength="16">
              </label>
            </div>
            <p class="muted note">Demo shop: no real payment is made, and only the last 4 digits are stored.</p>
          }

          @if (error(); as e) { <div class="alert error">{{ e }}</div> }

          <button type="submit" class="btn place" [disabled]="sending()">
            {{ sending() ? 'Placing order…' : 'Place order' }}
          </button>
        </form>

        <!-- ===== cart ===== -->
        <aside class="card summary">
          <h2 class="summary-title">Your cart</h2>
          <ul class="cart">
            @for (l of cart.lines(); track l.productId) {
              <li>
                <div class="top">
                  <strong>{{ l.name }}</strong>
                  <span>{{ l.unitPrice * l.quantity | currency:'EUR' }}</span>
                </div>
                @if (l.detail) { <div class="muted detail">{{ l.detail }}</div> }
                <div class="qtyrow">
                  <span class="stepper">
                    <button type="button" (click)="cart.setQuantity(l.productId, l.quantity - 1)" aria-label="One less">−</button>
                    <span class="qty">{{ l.quantity }}</span>
                    <button type="button" (click)="cart.setQuantity(l.productId, l.quantity + 1)" aria-label="One more">+</button>
                  </span>
                  <button type="button" class="rm" (click)="cart.remove(l.productId)">Remove</button>
                </div>
              </li>
            }
          </ul>

          <div class="total"><span>Estimated total</span><strong>{{ cart.total() | currency:'EUR' }}</strong></div>
          <p class="muted note">The shop confirms the final price when the order is placed.</p>

          <div class="links">
            <a class="btn ghost small" routerLink="/builder">Add another bouquet</a>
            <a class="btn ghost small" routerLink="/extras">Add extras</a>
          </div>
        </aside>
      </div>
    }
  `,
  styles: [`
    .page-head { margin-bottom: 2rem; }
    .page-head h1 { font-size: clamp(2.2rem, 4vw, 3.2rem); line-height: 1; }

    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 2rem; align-items: start; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }

    .card { border-radius: 28px; padding: 1.8rem 2rem; margin: 0; }
    .summary { position: sticky; top: 5.4rem; }

    /* numbered steps */
    .step { display: flex; align-items: baseline; gap: .7rem; margin: 2.2rem 0 1rem; }
    .step:first-child { margin-top: 0; }
    .step h2 { margin: 0; font-size: 1.45rem; }
    .num { font-family: var(--serif); font-style: italic; font-size: 1.3rem; color: var(--brand); }
    .note { font-size: .82rem; margin: .6rem 0 0; }

    /* radio options as selectable pills */
    .choices { display: flex; flex-wrap: wrap; gap: .6rem; margin-bottom: 1rem; }
    .choice { display: inline-flex; align-items: center; gap: .6rem; padding: .7rem 1.2rem; border: 1px solid var(--line);
      border-radius: 999px; cursor: pointer; font-size: .92rem; background: rgba(255,255,255,.4); transition: all .15s; }
    .choice:hover { border-color: var(--brand); }
    .choice.on { border-color: var(--brand); background: rgba(47,74,58,.1); }
    .choice.off { opacity: .45; cursor: not-allowed; }
    .choice input { width: 1.05rem; height: 1.05rem; padding: 0; accent-color: var(--brand); }

    .place { width: 100%; margin-top: 1.8rem; padding: 1rem 1.5rem; }

    /* cart */
    .summary-title { margin: 0 0 1rem; font-size: 1.45rem; }
    .cart { list-style: none; padding: 0; margin: 0 0 1rem; }
    .cart li { padding: .8rem 0; border-bottom: 1px solid var(--line); }
    .top { display: flex; justify-content: space-between; gap: .6rem; }
    .detail { font-size: .8rem; margin-top: .15rem; }
    .qtyrow { display: flex; align-items: center; justify-content: space-between; margin-top: .55rem; }
    .stepper { display: inline-flex; align-items: center; gap: .15rem; border: 1px solid var(--line); border-radius: 999px; padding: .15rem; }
    .stepper button { width: 1.7rem; height: 1.7rem; border-radius: 50%; border: 0; background: transparent; cursor: pointer;
      font-size: 1.05rem; line-height: 1; color: var(--ink); transition: all .15s; }
    .stepper button:hover { background: var(--brand); color: var(--cream); }
    .qty { min-width: 1.4rem; text-align: center; font-weight: 600; font-size: .9rem; }
    .rm { border: 0; background: none; padding: 0; font: inherit; font-size: .8rem; color: var(--muted); cursor: pointer; text-decoration: underline; }
    .rm:hover { color: var(--danger); }

    .total { display: flex; justify-content: space-between; align-items: baseline; margin-top: .4rem; }
    .total span { font-size: .72rem; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); }
    .total strong { font-family: var(--serif); font-weight: 400; font-size: 2.3rem; letter-spacing: -.03em; line-height: 1.05; }
    .links { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1rem; }

    /* order placed */
    .done { max-width: 640px; }
    .check { width: 3rem; height: 3rem; border-radius: 50%; display: grid; place-items: center; font-size: 1.4rem;
      background: rgba(47,74,58,.14); color: var(--brand); margin-bottom: 1rem; }
    .done h2 { margin: 0 0 .6rem; font-size: 1.9rem; }
    .info { margin: 0 0 1.2rem; color: var(--muted); }
    .rows { list-style: none; margin: 0 0 1rem; padding: 0; }
    .rows li { display: flex; justify-content: space-between; gap: 1rem; padding: .6rem 0; border-bottom: 1px solid var(--line); }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1.6rem; }

    .empty { text-align: center; padding: 3.5rem 1rem; border: 1px dashed var(--line); border-radius: 30px; color: var(--muted); }
    .empty p { margin: 0 0 1rem; }
  `]
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  private readonly api = inject(ApiService);

  readonly today = localDate(0);
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);
  readonly placed = signal<Order | null>(null);

  form = {
    firstName: '',
    lastName: '',
    email: getSavedEmail(),
    fulfillment: 'PICKUP' as 'PICKUP' | 'DELIVERY',
    date: localDate(1),
    street: '',
    zip: '',
    city: '',
    payment: 'CASH' as 'CARD' | 'CASH',
    cardHolder: '',
    cardNumber: ''
  };

  /** Cash only works for pick-up, so switching to delivery switches the payment to card. */
  setFulfillment(value: 'PICKUP' | 'DELIVERY'): void {
    this.form.fulfillment = value;
    if (value === 'DELIVERY' && this.form.payment === 'CASH') this.form.payment = 'CARD';
  }

  submit(f: NgForm): void {
    this.error.set(null);
    if (f.invalid) {
      f.form.markAllAsTouched();
      this.error.set('Please fill in all required fields.');
      return;
    }
    const x = this.form;
    const delivery = x.fulfillment === 'DELIVERY';
    const card = x.payment === 'CARD';
    const request: CreateOrderRequest = {
      firstName: x.firstName.trim() || null,
      lastName: x.lastName.trim(),
      email: x.email.trim(),
      street: delivery ? x.street.trim() : null,
      city: delivery ? x.city.trim() : null,
      zip: delivery ? x.zip.trim() : null,
      fulfillmentType: x.fulfillment,
      deliveryDate: x.date,
      paymentMethod: x.payment,
      cardHolder: card ? x.cardHolder.trim() : null,
      cardNumber: card ? x.cardNumber : null,
      lines: this.cart.lines().map(l => ({ productId: l.productId, quantity: l.quantity }))
    };
    this.sending.set(true);
    this.api.placeOrder(request).subscribe({
      next: order => {
        this.sending.set(false);
        saveEmail(request.email.toLowerCase());
        this.cart.clear();
        this.placed.set(order);
      },
      error: err => {
        this.sending.set(false);
        this.error.set(errorMessage(err));
      }
    });
  }
}
