import api from './api';

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export const authService = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', { username, password });
    const rawUser = response.data.user;
    // Map numerical role from backend UserRole enum if it is a number
    const roleMapping = ['Administrator', 'Receptionist', 'Housekeeping', 'KitchenStaff', 'RoomServiceStaff', 'MaintenanceStaff', 'HotelManager', 'Client'];
    const roleName = typeof rawUser.role === 'number' ? roleMapping[rawUser.role] : rawUser.role;
    
    const user = {
      ...rawUser,
      role: roleName
    };
    
    localStorage.setItem('hotelos_token', response.data.token);
    localStorage.setItem('hotelos_refreshToken', response.data.refreshToken);
    localStorage.setItem('hotelos_user', JSON.stringify(user));
    return {
      ...response.data,
      user
    };
  },

  logout: () => {
    localStorage.removeItem('hotelos_token');
    localStorage.removeItem('hotelos_refreshToken');
    localStorage.removeItem('hotelos_user');
  },

  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem('hotelos_user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('hotelos_token');
  },

  hasRole: (allowedRoles: string[]): boolean => {
    const user = authService.getCurrentUser();
    if (!user) return false;
    return allowedRoles.includes(user.role);
  }
};
