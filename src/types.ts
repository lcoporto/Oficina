export interface Part {
  id?: string;
  sku: string;
  name: string;
  category: string;
  brand: string;
  compatibility: string;
  quantity: number;
  minStock: number;
  price: number;
  imageUrl?: string;
  createdAt: any;
  updatedAt: any;
}

export interface ServiceOrder {
  id?: string;
  customerName: string;
  vehicle: string;
  plate: string;
  description: string;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  parts: { partId: string; name: string; quantity: number; price: number }[];
  totalCost: number;
  createdAt: any;
  updatedAt: any;
}

export interface Appointment {
  id?: string;
  customerName: string;
  phone: string;
  vehicle: string;
  date: any;
  serviceType: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

export interface InventoryLog {
  id?: string;
  partId: string;
  partName: string;
  userId: string;
  userName: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: number;
  serviceOrderId?: string;
  timestamp: any;
}
