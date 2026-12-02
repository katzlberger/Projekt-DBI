import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { colorToCss } from '../../core/colors';
import { errorMessage } from '../../core/error';

interface FlowerDemand { flowerId: number; name: string; color: string; stock: number; stemsSold: number; }
interface CustomerRevenue { customerId: number; email: string; orderCount: number; revenue: number; }
interface UnsoldProduct { id: number; name: string; type: string; price: number; }

/** The three report queries of the backend (GET /api/reports/...), shown as tables. */
@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [FormsModule, CurrencyPipe],
    template: `
        @if (error(); as e) { <div class="alert error">{{ e }}</div> }

        <!-- ===== 1. flower demand ===== -->
        <section class="report">
            <div class="head">
                <div>
                    <h2>Flower <em>demand</em></h2>
                    <p class="muted">Stems sold inside bouquets. Flowers nobody bought show up with 0.</p>
                </div>
                <label class="param">Sold at most
                    <input type="number" min="0" name="maxStems" [ngModel]="maxStems()"
                           (ngModelChange)="maxStems.set($event); loadDemand()"> stems
                </label>
            </div>

            <table>
                <thead><tr><th>Flower</th><th>Colour</th><th class="num">In stock</th><th class="num">Stems sold</th></tr></thead>
                <tbody>
                    @for (d of demand(); track d.flowerId) {
                        <tr>
                            <td>{{ d.name }}</td>
                            <td><span class="dot" [style.background]="css(d.color)"></span> <span class="lbl">{{ d.color }}</span></td>
                            <td class="num">{{ d.stock }}</td>
                            <td class="num" [class.zero]="d.stemsSold === 0">{{ d.stemsSold }}</td>
                        </tr>
                    } @empty {
                        <tr><td colspan="4" class="muted">No flowers match.</td></tr>
                    }
                </tbody>
            </table>
        </section>

        <!-- ===== 2. customer revenue ===== -->
        <section class="report">
            <div class="head">
                <div>
                    <h2>Revenue per <em>customer</em></h2>
                    <p class="muted">Cancelled orders are not counted.</p>
                </div>
                <div class="params">
                    <label class="param">From
                        <input type="date" name="from" [ngModel]="from()" (ngModelChange)="from.set($event); loadRevenue()">
                    </label>
                    <label class="param">To
                        <input type="date" name="to" [ngModel]="to()" (ngModelChange)="to.set($event); loadRevenue()">
                    </label>
                    <label class="param">At least (€)
                        <input type="number" min="0" step="1" name="minRevenue" [ngModel]="minRevenue()"
                               (ngModelChange)="minRevenue.set($event); loadRevenue()">
                    </label>
                </div>
            </div>

            <table>
                <thead><tr><th>Customer</th><th class="num">Orders</th><th class="num">Revenue</th></tr></thead>
                <tbody>
                    @for (r of revenue(); track r.customerId) {
                        <tr>
                            <td>{{ r.email }}</td>
                            <td class="num">{{ r.orderCount }}</td>
                            <td class="num">{{ r.revenue | currency:'EUR' }}</td>
                        </tr>
                    } @empty {
                        <tr><td colspan="3" class="muted">No customers match.</td></tr>
                    }
                </tbody>
            </table>
        </section>

        <!-- ===== 3. unsold products ===== -->
        <section class="report">
            <div class="head">
                <div>
                    <h2>Never <em>ordered</em></h2>
                    <p class="muted">Active products that are in no order yet.</p>
                </div>
                <label class="check">
                    <input type="checkbox" name="includeBouquets" [ngModel]="includeBouquets()"
                           (ngModelChange)="includeBouquets.set($event); loadUnsold()">
                    Include bouquets
                </label>
            </div>

            <table>
                <thead><tr><th>Product</th><th>Type</th><th class="num">Price</th></tr></thead>
                <tbody>
                    @for (p of unsold(); track p.id) {
                        <tr>
                            <td>{{ p.name }}</td>
                            <td class="lbl">{{ p.type }}</td>
                            <td class="num">{{ p.price | currency:'EUR' }}</td>
                        </tr>
                    } @empty {
                        <tr><td colspan="3" class="muted">Everything has been ordered at least once.</td></tr>
                    }
                </tbody>
            </table>
        </section>
    `,
    styles: [`
        .report { background: var(--card); border: 1px solid var(--line); border-radius: 24px; padding: 1.5rem 1.8rem; margin-bottom: 1.2rem; }
        .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1.2rem; flex-wrap: wrap; margin-bottom: 1rem; }
        .head h2 { margin: 0; font-size: 1.7rem; }
        .head h2 em { color: #b8647a; }
        .head p { margin: .3rem 0 0; font-size: .88rem; }

        .params { display: flex; flex-wrap: wrap; gap: .8rem; }
        .param { display: flex; align-items: center; gap: .5rem; font-size: .85rem; color: var(--muted); }
        .params .param { flex-direction: column; align-items: flex-start; gap: .2rem; }
        .param input { width: 8.5rem; padding: .4rem .9rem; }
        .check { display: flex; align-items: center; gap: .5rem; font-size: .88rem; color: var(--muted); cursor: pointer; }
        .check input { width: 1rem; height: 1rem; padding: 0; accent-color: var(--brand); }

        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; font-size: .68rem; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--muted);
            padding: .5rem .4rem; border-bottom: 1px solid var(--line); }
        td { padding: .65rem .4rem; border-bottom: 1px solid var(--line); font-size: .93rem; }
        tr:last-child td { border-bottom: 0; }
        .num { text-align: right; }
        .zero { color: var(--danger); font-weight: 600; }
        .dot { width: .7rem; height: .7rem; border-radius: 50%; border: 1px solid rgba(0,0,0,.15); display: inline-block; }
        .lbl { text-transform: lowercase; }
        .lbl::first-letter { text-transform: uppercase; }
    `]
})
export class ReportsComponent {
    private readonly http = inject(HttpClient);
    protected readonly css = colorToCss;

    readonly error = signal<string | null>(null);

    // report 1: flower demand
    readonly maxStems = signal<number | null>(5);
    readonly demand = signal<FlowerDemand[]>([]);

    // report 2: revenue per customer
    readonly from = signal('');
    readonly to = signal('');
    readonly minRevenue = signal<number | null>(0);
    readonly revenue = signal<CustomerRevenue[]>([]);

    // report 3: products nobody ordered
    readonly includeBouquets = signal(false);
    readonly unsold = signal<UnsoldProduct[]>([]);

    constructor() {
        this.loadDemand();
        this.loadRevenue();
        this.loadUnsold();
    }

    loadDemand(): void {
        const params = new HttpParams().set('maxStems', this.maxStems() ?? 0);
        this.http.get<FlowerDemand[]>('/api/reports/flower-demand', { params }).subscribe({
            next: list => { this.demand.set(list); this.error.set(null); },
            error: err => this.error.set(errorMessage(err))
        });
    }

    loadRevenue(): void {
        let params = new HttpParams().set('minRevenue', this.minRevenue() ?? 0);
        if (this.from()) params = params.set('from', this.from());
        if (this.to()) params = params.set('to', this.to());
        this.http.get<CustomerRevenue[]>('/api/reports/customer-revenue', { params }).subscribe({
            next: list => { this.revenue.set(list); this.error.set(null); },
            error: err => this.error.set(errorMessage(err))
        });
    }

    loadUnsold(): void {
        const params = new HttpParams().set('includeBouquets', this.includeBouquets());
        this.http.get<UnsoldProduct[]>('/api/reports/unsold-products', { params }).subscribe({
            next: list => { this.unsold.set(list); this.error.set(null); },
            error: err => this.error.set(errorMessage(err))
        });
    }
}