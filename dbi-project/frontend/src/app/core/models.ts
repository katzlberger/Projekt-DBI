// Mirrors the Quarkus DTOs. If a backend record changes, change it here.

export interface Flower {
  id: number;
  name: string;
  price: number;
  active: boolean;
  color: string;
  stock: number;
}

export interface Accessory {
  id: number;
  name: string;
  price: number;
  active: boolean;
  type?: string;
  accessoryType?: string;
}

export interface BouquetItem {
  flowerId: number;
  flowerName: string;
  flowerPrice: number;
  quantity: number;
}

export interface Bouquet {
  id: number;
  name: string;
  price: number;
  active?: boolean;
  template: boolean;
  items: BouquetItem[];
}

export interface CreateBouquetRequest {
  name: string;
  template: boolean;
  items: { flowerId: number; quantity: number }[];
}

export interface Address {
  id: number;
  street: string;
  city: string;
  zip: string;
}

export interface Payment {
  id: number;
  method: 'CARD' | 'CASH';
  amount: number;
  status: 'PENDING' | 'PAID';
  paidAt: string | null;
  last4Digits: string | null;
  changeReturned: number | null;
}

export interface OrderLine {
  id: number;
  productId: number;
  productName: string;
  productType: 'FLOWER' | 'ACCESSORY' | 'BOUQUET';
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type OrderStatus = 'NEW' | 'PAID' | 'READY' | 'COMPLETED' | 'CANCELLED';

export interface Order {
  id: number;
  orderDate: string;
  status: OrderStatus;
  fulfillmentType: 'DELIVERY' | 'PICKUP';
  deliveryDate: string;
  customerId: number;
  deliveryAddress: Address | null;
  lines: OrderLine[];
  payment: Payment | null;
  totalPrice: number;
}

export interface CreateOrderRequest {
  firstName: string | null;
  lastName: string;
  email: string;
  street: string | null;
  city: string | null;
  zip: string | null;
  fulfillmentType: 'DELIVERY' | 'PICKUP';
  deliveryDate: string;
  paymentMethod: 'CARD' | 'CASH';
  cardHolder: string | null;
  cardNumber: string | null;
  lines: { productId: number; quantity: number }[];
}
