import { Injectable, computed, signal } from '@angular/core';

export interface CartLine {
  productId: number;
  type: 'BOUQUET' | 'FLOWER' | 'ACCESSORY';
  name: string;
  unitPrice: number;
  quantity: number;
  detail?: string;
}

/** The shopping cart, kept in memory. A reload empties it. */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly lines = signal<CartLine[]>([]);

  readonly count = computed(() => this.lines().reduce((sum, l) => sum + l.quantity, 0));

  /** Estimate only: the server calculates the real total. Cents avoid float errors. */
  readonly total = computed(
    () => this.lines().reduce((sum, l) => sum + Math.round(l.unitPrice * 100) * l.quantity, 0) / 100
  );

  quantityOf(productId: number): number {
    return this.lines().find(l => l.productId === productId)?.quantity ?? 0;
  }

  add(line: CartLine): void {
    const existing = this.lines().find(l => l.productId === line.productId);
    if (existing) {
      this.setQuantity(line.productId, existing.quantity + line.quantity);
    } else {
      this.lines.update(lines => [...lines, line]);
    }
  }

  setQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    this.lines.update(lines => lines.map(l => (l.productId === productId ? { ...l, quantity } : l)));
  }

  remove(productId: number): void {
    this.lines.update(lines => lines.filter(l => l.productId !== productId));
  }

  clear(): void {
    this.lines.set([]);
  }
}
