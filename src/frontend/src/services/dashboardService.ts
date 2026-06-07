import api from './api';

export interface DashboardStatsDto {
  occupiedRooms: number;
  availableRooms: number;
  dirtyRooms: number;
  cleaningRooms: number;
  maintenanceRooms: number;
  totalRooms: number;
  activeGuests: number;
  activeOrders: number;
  pendingMaintenanceRequests: number;
  todayRevenue: number;
  occupancyRate?: number;
  activeReservations?: number;
  todayCheckIns?: number;
  todayCheckOuts?: number;
  pendingHousekeeping?: number;
  openMaintenanceRequests?: number;
  activeRoomServiceOrders?: number;
  revenueByRoomType?: Record<string, decimal>;
  recentActivity?: ActivityLogDto[];
}

export interface ActivityLogDto {
  timestamp: string;
  category: string;
  description: string;
}

export const dashboardService = {
  getStats: async (): Promise<DashboardStatsDto> => {
    const response = await api.get<DashboardStatsDto>('/dashboard/stats');
    return response.data;
  },

  getMonthlyRevenue: async (): Promise<any> => {
    const response = await api.get('/dashboard/monthly-revenue');
    return response.data;
  }
};

type decimal = number;
