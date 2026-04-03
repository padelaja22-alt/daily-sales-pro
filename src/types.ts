export interface Product {
  id: string;
  name: string;
  unitPrice: number;
}

export interface ProductSale {
  open: number;
  sold: number;
  balance: number;
}

export interface SalesEntry {
  id: string;
  time: string;
  productSales: Record<string, ProductSale>;
}

export interface DailyRecord {
  id: string;
  date: string;
  businessName: string;
  attendantName: string;
  entries: SalesEntry[];
  products: Product[];
}

export interface AuthState {
  isAuthenticated: boolean;
  businessName: string;
  attendantName: string;
}
