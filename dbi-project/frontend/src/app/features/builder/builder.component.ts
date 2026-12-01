import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { colorToCss } from '../../core/colors';
import { errorMessage } from '../../core/error';
import { Bouquet, CreateBouquetRequest, Flower } from '../../core/models';

interface Row {
  flower: Flower;
  quantity: number;
  subtotal: number;
}

type Kind = 'rose' | 'peony' | 'tulip' | 'lily' | 'sweetpea' | 'feverfew' | 'babysbreath' | 'sunflower' | 'generic';

interface Bloom {
  x: number;
  y: number;
  r: number;
  s: number;      // scale of the drawn flower (shapes are drawn about 20 units wide)
  rot: number;    // lean outwards a little, like a real bouquet
  fill: string;
  kind: Kind;
  variant: number; // which look an unrecognised flower gets (0-2)
  sym: string;     // id of the drawing to use (see <defs> in the template)
  stem: string;
  leaf: string;    // transform for a small leaf sitting on the stem
}

/**
 * Decides which drawing a flower gets, based on its name (English and German names).
 * The backend only sends name/colour/price/stock, so the name is all we have to go on.
 * Unknown flowers get a simple flower; the variant (from the id) keeps different ones looking different.
 */
function flowerKind(name: string): Kind {
  const n = name.toLowerCase().replace(/[^a-zäöüß]/g, '');
  const has = (...words: string[]) => words.some(w => n.includes(w));
  if (has('babysbreath', 'babybreath', 'gypsophila', 'schleierkraut')) return 'babysbreath';
  if (has('sweetpea', 'wicke')) return 'sweetpea';
  if (has('feverfew', 'mutterkraut', 'matricaria', 'daisy', 'margerite', 'gänseblümchen')) return 'feverfew';
  if (has('sunflower', 'sonnenblume', 'helianthus')) return 'sunflower';
  if (has('peon', 'pfingstrose')) return 'peony';
  if (has('rose')) return 'rose';
  if (has('tulip', 'tulpe')) return 'tulip';
  if (has('lily', 'lilies', 'lilie')) return 'lily';
  return 'generic';
}

/** Big flowers go in the middle, fillers on the outside. */
const DRAW_ORDER: Record<Kind, number> = {
  rose: 0, peony: 0, sunflower: 0, lily: 1, tulip: 1, generic: 2, sweetpea: 3, feverfew: 4, babysbreath: 5
};

/**
 * The bouquet builder: the main feature of the shop.
 * State lives in signals; everything shown on screen is a computed value of them.
 */
@Component({
  selector: 'app-builder',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, NgTemplateOutlet, RouterLink],
  templateUrl: './builder.component.html',
  styleUrl: './builder.component.css'
})
export class BuilderComponent {
  private readonly api = inject(ApiService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);

  // ----- rules (decide these together) -----
  readonly MIN_STEMS = 3;          // fewest flowers for a bouquet (UI rule only)
  readonly MAX_STEMS = 50;         // most flowers in one bouquet (UI rule only)
  readonly LOW_STOCK = 5;          // "only N left" warning from this stock level

  // ----- data from the server -----
  readonly flowers = signal<Flower[]>([]);
  readonly templates = signal<Bouquet[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  // ----- filters -----
  readonly search = signal('');
  readonly colorFilter = signal('ALL');
  readonly inStockOnly = signal(false);

  // ----- the bouquet being built -----
  /** flower id -> number of stems */
  readonly selection = signal<Map<number, number>>(new Map());
  readonly bouquetName = signal('My bouquet');

  // ----- saving -----
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly created = signal<Bouquet | null>(null);

  // ----- derived values -----
  readonly colors = computed(() =>
      [...new Set(this.flowers().map(f => f.color))].sort((a, b) => a.localeCompare(b))
  );

  readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    const color = this.colorFilter();
    return this.flowers().filter(f =>
        (color === 'ALL' || f.color === color) &&
        (!term || f.name.toLowerCase().includes(term)) &&
        (!this.inStockOnly() || f.stock > 0)
    );
  });

  readonly rows = computed<Row[]>(() => {
    const sel = this.selection();
    return this.flowers()
        .filter(f => (sel.get(f.id) ?? 0) > 0)
        .map(f => {
          const quantity = sel.get(f.id) ?? 0;
          return { flower: f, quantity, subtotal: (Math.round(f.price * 100) * quantity) / 100 };
        });
  });

  readonly stems = computed(() => this.rows().reduce((sum, r) => sum + r.quantity, 0));

  /** Live preview of the price. The server calculates the real one when the bouquet is created. */
  readonly total = computed(
      () => this.rows().reduce((sum, r) => sum + Math.round(r.flower.price * 100) * r.quantity, 0) / 100
  );

  readonly missingStems = computed(() => Math.max(0, this.MIN_STEMS - this.stems()));

  readonly canCreate = computed(
      () => this.stems() >= this.MIN_STEMS && this.bouquetName().trim().length > 0 && !this.saving()
  );

  /** One drawn flower per stem, laid out like a sunflower head (golden angle). */
  readonly blooms = computed<Bloom[]>(() => {
    const items = this.rows()
        .flatMap(row => {
          const fill = colorToCss(row.flower.color);
          const kind = flowerKind(row.flower.name);
          const variant = row.flower.id % 3;
          return Array.from({ length: row.quantity }, () => ({ fill, kind, variant }));
        })
        .sort((a, b) => DRAW_ORDER[a.kind] - DRAW_ORDER[b.kind])
        .slice(0, 60);

    const n = items.length;
    const r = Math.max(7, Math.min(17, 19 - n / 3));                    // few flowers: big, many: smaller
    const spread = Math.min(r * 1.3, 64 / Math.sqrt(n + 0.5));          // flowers overlap, bouquet stays compact
    const GX = 0, GY = 50;                                              // where the stems are tied together
    return items
        .map((item, i) => {
          const angle = i * 2.399963;                                     // golden angle in radians
          const dist = spread * Math.sqrt(i + 0.5);
          const x = Math.cos(angle) * dist;
          const y = Math.sin(angle) * dist * 0.85 - 30;
          const cx = x * 0.12;
          const cy = (GY + y) / 2 + 10;                                   // stems leave almost straight up, then bend out
          const t = 0.35 + (i % 3) * 0.12;                                // where the leaf sits on the stem
          const lx = (1 - t) * (1 - t) * GX + 2 * (1 - t) * t * cx + t * t * x;
          const ly = (1 - t) * (1 - t) * GY + 2 * (1 - t) * t * cy + t * t * y;
          const dir = x >= 0 ? 1 : -1;
          return {
            x, y, r,
            s: r / 10,
            rot: x * 0.35 + ((i * 53) % 36) - 18,          // lean outwards + a little individual tilt
            fill: item.fill,
            kind: item.kind,
            variant: item.variant,
            sym: item.kind === 'generic' ? 'generic' + item.variant : item.kind,
            stem: `M${GX} ${GY} Q${cx} ${cy} ${x} ${y}`,
            leaf: `translate(${lx} ${ly}) scale(${(dir * r) / 12} ${r / 12}) rotate(-35)`
          };
        })
        .reverse();                                                       // fillers are drawn first, big flowers end up on top
  });

  // shapes used by the preview drawings
  protected readonly angles3 = [0, 120, 240];
  protected readonly angles5 = [0, 72, 144, 216, 288];
  protected readonly angles6 = [0, 60, 120, 180, 240, 300];
  protected readonly angles8 = [0, 45, 90, 135, 180, 225, 270, 315];
  protected readonly angles10 = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
  protected readonly babyDots = [
    { x: -8, y: -5 }, { x: -3, y: -10 }, { x: 4, y: -9 }, { x: 9, y: -4 },
    { x: 7, y: 3 }, { x: -9, y: 2 }, { x: 0, y: -2 }, { x: -3, y: 6 }, { x: 4, y: 7 }
  ];

  protected readonly css = colorToCss;

  /** Id of the drawing (see <defs> in the template) that belongs to a flower. */
  protected symbolFor(f: Flower): string {
    const kind = flowerKind(f.name);
    return kind === 'generic' ? 'generic' + (f.id % 3) : kind;
  }

  constructor() {
    this.load();
  }

  // ----- loading -----
  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      flowers: this.api.flowers(),
      templates: this.api.bouquets().pipe(catchError(() => of<Bouquet[]>([])))
    }).subscribe({
      next: ({ flowers, templates }) => {
        this.flowers.set(flowers.filter(f => f.active !== false));
        this.templates.set(templates.filter(b => b.template && b.active !== false));
        this.loading.set(false);
      },
      error: err => {
        this.loadError.set(errorMessage(err));
        this.loading.set(false);
      }
    });
  }

  /** After a stock conflict: fetch fresh stock and cut the selection down to what is left. */
  private refreshStock(): void {
    this.api.flowers().subscribe({
      next: flowers => {
        this.flowers.set(flowers.filter(f => f.active !== false));
        const next = new Map<number, number>();
        for (const f of this.flowers()) {
          const wanted = this.selection().get(f.id) ?? 0;
          const allowed = Math.min(wanted, f.stock);
          if (allowed > 0) next.set(f.id, allowed);
        }
        this.selection.set(next);
      }
    });
  }

  // ----- selecting flowers -----
  qty(flowerId: number): number {
    return this.selection().get(flowerId) ?? 0;
  }

  canAdd(f: Flower): boolean {
    return this.qty(f.id) < f.stock && this.stems() < this.MAX_STEMS;
  }

  inc(f: Flower): void {
    if (this.canAdd(f)) this.setQty(f.id, this.qty(f.id) + 1);
  }

  dec(f: Flower): void {
    this.setQty(f.id, this.qty(f.id) - 1);
  }

  remove(f: Flower): void {
    this.setQty(f.id, 0);
  }

  private setQty(flowerId: number, quantity: number): void {
    const next = new Map(this.selection());
    if (quantity <= 0) next.delete(flowerId);
    else next.set(flowerId, quantity);
    this.selection.set(next);
    this.saveError.set(null);
  }

  clear(): void {
    this.selection.set(new Map());
    this.saveError.set(null);
  }

  /** Copies a shop template into the builder so the customer can change it. */
  loadTemplate(idText: string): void {
    const template = this.templates().find(t => t.id === Number(idText));
    if (!template) return;
    const next = new Map<number, number>();
    for (const item of template.items) {
      const flower = this.flowers().find(f => f.id === item.flowerId);
      if (flower && flower.stock > 0) next.set(flower.id, Math.min(item.quantity, flower.stock));
    }
    this.selection.set(next);
    this.bouquetName.set(`${template.name} (my version)`);
    this.created.set(null);
    this.saveError.set(null);
  }

  // ----- creating the bouquet -----
  create(): void {
    if (!this.canCreate()) return;
    const request: CreateBouquetRequest = {
      name: this.bouquetName().trim(),
      template: false,
      items: [...this.selection()].map(([flowerId, quantity]) => ({ flowerId, quantity }))
    };
    this.saving.set(true);
    this.saveError.set(null);
    this.api.createBouquet(request).subscribe({
      next: bouquet => {
        this.saving.set(false);
        this.created.set(bouquet);
        this.cart.add({
          productId: bouquet.id,
          type: 'BOUQUET',
          name: bouquet.name,
          unitPrice: bouquet.price,
          quantity: 1,
          detail: bouquet.items.map(i => `${i.quantity}× ${i.flowerName}`).join(', ')
        });
      },
      error: err => {
        this.saving.set(false);
        this.saveError.set(errorMessage(err));
        if (err instanceof HttpErrorResponse && err.status === 409) this.refreshStock();
      }
    });
  }

  buildAnother(): void {
    this.created.set(null);
    this.clear();
    this.bouquetName.set('My bouquet');
  }

  scrollToReview(): void {
    document.getElementById('review')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  goToExtras(): void {
    void this.router.navigateByUrl('/extras');
  }
}
