import api from './api';

// --- GUEST INTERFACES & SERVICE ---
export interface Guest {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  idNumber: string;
  idType: string;
  dateOfBirth: string;
  vipStatus: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GuestHistory {
  guestId: string;
  guestFullName: string;
  totalReservations: number;
  totalSpent: number;
  reservations: {
    reservationId: string;
    roomNumber: string;
    checkInDate: string;
    checkOutDate: string;
    status: string;
    totalAmount: number;
  }[];
}

export const guestService = {
  getAll: async (searchTerm?: string) => {
    const url = searchTerm ? `/guests?searchTerm=${encodeURIComponent(searchTerm)}` : '/guests';
    const response = await api.get<Guest[]>(url);
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<Guest>(`/guests/${id}`);
    return response.data;
  },
  getHistory: async (id: string) => {
    const response = await api.get<GuestHistory>(`/guests/${id}/history`);
    return response.data;
  },
  create: async (guest: Omit<Guest, 'id'>) => {
    const response = await api.post<Guest>('/guests', guest);
    return response.data;
  },
  update: async (id: string, guest: Omit<Guest, 'id'>) => {
    const response = await api.put<Guest>(`/guests/${id}`, guest);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/guests/${id}`);
    return response.data;
  }
};

// --- ROOM INTERFACES & SERVICE ---
export interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  maxOccupancy: number;
  amenities: string;
}

export interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  roomTypeId: string;
  roomTypeName: string;
  status: number; // Enum: 0=Available, 1=Reserved, 2=Occupied, 3=Dirty, 4=Cleaning, 5=Clean, 6=Maintenance
  isActive: boolean;
  pricePerNight: number;
  description: string;
  maxOccupancy: number;
  hasElevatorAccess: boolean;
  lastCleanedAt?: string;
  cleanedAt?: string;
}

export const roomService = {
  getAll: async () => {
    const response = await api.get<Room[]>('/rooms');
    return response.data;
  },
  getAvailable: async (checkIn: string, checkOut: string, type?: number) => {
    let url = `/rooms/available?checkIn=${checkIn}&checkOut=${checkOut}`;
    if (type !== undefined) url += `&type=${type}`;
    const response = await api.get<Room[]>(url);
    return response.data;
  },
  getTypes: async () => {
    const response = await api.get<RoomType[]>('/rooms/types');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<Room>(`/rooms/${id}`);
    return response.data;
  },
  create: async (room: Omit<Room, 'id' | 'roomTypeName'>) => {
    const response = await api.post<Room>('/rooms', room);
    return response.data;
  },
  update: async (id: string, room: Omit<Room, 'id' | 'roomTypeName'>) => {
    const response = await api.put<Room>(`/rooms/${id}`, room);
    return response.data;
  },
  updateStatus: async (id: string, status: number) => {
    const response = await api.patch(`/rooms/${id}/status`, status, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  }
};

// --- RESERVATION INTERFACES & SERVICE ---
export interface Reservation {
  id: string;
  guestId: string;
  guestFullName: string;
  roomId?: string;
  roomNumber?: string;
  checkInDate: string;
  checkOutDate: string;
  actualCheckIn?: string;
  actualCheckOut?: string;
  status: number; // Enum: 0=Pending, 1=Confirmed, 2=CheckedIn, 3=CheckedOut, 4=Cancelled, 5=NoShow
  numberOfGuests: number;
  specialRequests?: string;
  totalAmount: number;
  preferredFloor?: number;
  preferElevatorAccess?: boolean;
  roomTypePreference?: number;
  createdBy?: string;
}

export const reservationService = {
  getAll: async () => {
    const response = await api.get<Reservation[]>('/reservations');
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get<Reservation>(`/reservations/${id}`);
    return response.data;
  },
  create: async (reservation: Omit<Reservation, 'id' | 'guestFullName' | 'status' | 'totalAmount'>) => {
    const response = await api.post<Reservation>('/reservations', reservation);
    return response.data;
  },
  checkIn: async (id: string, roomId: string) => {
    const response = await api.post(`/reservations/${id}/check-in`, { roomId });
    return response.data;
  },
  checkOut: async (id: string) => {
    const response = await api.post(`/reservations/${id}/check-out`);
    return response.data;
  },
  cancel: async (id: string) => {
    const response = await api.post(`/reservations/${id}/cancel`);
    return response.data;
  }
};

// --- HOUSEKEEPING INTERFACES & SERVICE ---
export interface HousekeepingTask {
  roomId: string;
  roomNumber: string;
  floor: number;
  status: number;
  lastCleanedAt?: string;
}

export const housekeepingService = {
  getDirtyRooms: async () => {
    const response = await api.get<HousekeepingTask[]>('/housekeeping/dirty');
    return response.data;
  },
  startCleaning: async (roomId: string) => {
    const response = await api.post(`/housekeeping/start/${roomId}`);
    return response.data;
  },
  completeCleaning: async (roomId: string) => {
    const response = await api.post(`/housekeeping/complete/${roomId}`);
    return response.data;
  }
};

// --- ROOM SERVICE / KITCHEN INTERFACES & SERVICE ---
export interface OrderItem {
  itemName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface Order {
  id: string;
  guestId: string;
  guestFullName: string;
  roomId: string;
  roomNumber: string;
  orderNumber: string;
  status: number; // Enum: 0=Received, 1=Preparing, 2=Ready, 3=Delivering, 4=Delivered
  totalAmount: number;
  notes?: string;
  deliveredAt?: string;
  assignedToId?: string;
  assignedToName?: string;
  items: OrderItem[];
}

export const orderService = {
  getAll: async () => {
    const response = await api.get<Order[]>('/kitchen/orders');
    return response.data;
  },
  getActive: async () => {
    const response = await api.get<Order[]>('/kitchen/orders/active');
    return response.data;
  },
  create: async (order: { guestId: string; roomId: string; notes?: string; items: Omit<OrderItem, 'totalPrice'>[] }) => {
    const response = await api.post<Order>('/roomservice/orders', order);
    return response.data;
  },
  updateStatus: async (id: string, status: number) => {
    const response = await api.put(`/roomservice/orders/${id}/status`, { status });
    return response.data;
  },
  assignOrder: async (id: string, userId: string) => {
    const response = await api.post(`/roomservice/orders/${id}/assign`, { userId });
    return response.data;
  }
};

// --- MAINTENANCE INTERFACES & SERVICE ---
export interface MaintenanceRequest {
  id: string;
  roomId: string;
  roomNumber: string;
  title: string;
  description: string;
  priority: number; // Enum: 0=Critical, 1=High, 2=Medium, 3=Low
  status: number; // Enum: 0=Open, 1=Assigned, 2=InProgress, 3=Resolved
  assignedToId?: string;
  assignedToName?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export const maintenanceService = {
  getAll: async () => {
    const response = await api.get<MaintenanceRequest[]>('/maintenance');
    return response.data;
  },
  getActive: async () => {
    const response = await api.get<MaintenanceRequest[]>('/maintenance/active');
    return response.data;
  },
  create: async (request: { roomId: string; title: string; description: string; priority: number }) => {
    const response = await api.post<MaintenanceRequest>('/maintenance', request);
    return response.data;
  },
  assign: async (id: string, userId: string) => {
    const response = await api.post(`/maintenance/${id}/assign`, { userId });
    return response.data;
  },
  resolve: async (id: string, resolutionNotes: string) => {
    const response = await api.post(`/maintenance/${id}/resolve`, { resolutionNotes });
    return response.data;
  }
};

// --- BILLING INTERFACES & SERVICE ---
export interface BillItem {
  id: string;
  description: string;
  itemType: number; // Enum: 0=RoomCharge, 1=FoodCharge, 2=MiniBarCharge, 3=LateCheckoutCharge, 4=Discount, 5=ServiceCharge
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  serviceDate: string;
}

export interface Payment {
  id: string;
  amount: number;
  paymentMethod: number; // Enum: 0=Cash, 1=Card, 2=BankTransfer
  status: number; // Enum: 0=Pending, 1=Completed, 2=Failed, 3=Refunded
  transactionReference: string;
  paidAt?: string;
  notes?: string;
}

export interface Bill {
  id: string;
  reservationId: string;
  guestId: string;
  guestFullName: string;
  totalAmount: number;
  discountAmount: number;
  taxAmount: number;
  finalAmount: number;
  isPaid: boolean;
  notes?: string;
  items: BillItem[];
  payments: Payment[];
}

export const billingService = {
  getBillForReservation: async (reservationId: string) => {
    const response = await api.get<Bill>(`/billing/reservation/${reservationId}`);
    return response.data;
  },
  addItem: async (billId: string, item: { description: string; itemType: number; quantity: number; unitPrice: number }) => {
    const response = await api.post<Bill>(`/billing/${billId}/items`, item);
    return response.data;
  },
  processPayment: async (billId: string, payment: { amount: number; paymentMethod: number; notes?: string }) => {
    const response = await api.post<Payment>(`/payments/charge`, { billId, ...payment });
    return response.data;
  }
};
