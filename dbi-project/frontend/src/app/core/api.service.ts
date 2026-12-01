import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Accessory, Bouquet, CreateBouquetRequest, CreateOrderRequest,
  Flower, Order, OrderStatus, Payment
} from './models';

/**
 * Every backend call lives here, so a changed URL is a one-line fix.
 * The GET list URLs for products are ASSUMED (the ProductResource was not shared):
 * check them against your friend's ProductResource.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ----- products -----
  flowers() {
    const params = new HttpParams().set('availableOnly', 'false');
    return this.http.get<Flower[]>('/api/products/flowers', { params });
  }

  accessories() {
    const params = new HttpParams().set('type', 'ACCESSORY').set('active', 'true');
    return this.http.get<Accessory[]>('/api/products', { params });
  }

  bouquets() {
    return this.http.get<Bouquet[]>('/api/products/bouquets');
  }

  createBouquet(request: CreateBouquetRequest) {
    return this.http.post<Bouquet>('/api/products/bouquets', request);
  }

  // ----- orders -----
  placeOrder(request: CreateOrderRequest) {
    return this.http.post<Order>('/api/orders', request);
  }

  orders(filter: { email?: string; status?: OrderStatus } = {}) {
    let params = new HttpParams();
    if (filter.email) params = params.set('email', filter.email);
    if (filter.status) params = params.set('status', filter.status);
    return this.http.get<Order[]>('/api/orders', { params });
  }

  cancelOrder(orderId: number) {
    return this.http.delete<Order>(`/api/orders/${orderId}`);
  }

  setStatus(orderId: number, status: 'READY' | 'COMPLETED') {
    return this.http.put<Order>(`/api/orders/${orderId}/status`, { status });
  }

  payCash(orderId: number, amountGiven: number) {
    return this.http.put<Payment>(`/api/orders/${orderId}/pay`, { amountGiven });
  }
}
