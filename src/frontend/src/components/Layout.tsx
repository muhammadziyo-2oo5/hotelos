import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, BedDouble, CalendarCheck, 
  Brush, ChefHat, Wrench, LogOut, Bell, User, Menu, X 
} from 'lucide-react';
import { authService, User as UserType } from '../services/authService';
import { signalRService } from '../services/signalr';

interface LayoutProps {
  children: React.ReactNode;
}

interface NotificationMsg {
  id: string;
  title: string;
  message: string;
  type: number;
  createdAt: string;
  isRead: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserType | null>(null);
  const [notifications, setNotifications] = useState<NotificationMsg[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);

    if (currentUser) {
      // Connect to SignalR
      signalRService.startConnection();

      // Listen for notifications
      const handleNotification = (notif: NotificationMsg) => {
        setNotifications(prev => [notif, ...prev]);
        // Visual indicator/sound could be added here
      };

      signalRService.addNotificationListener(handleNotification);

      return () => {
        signalRService.removeNotificationListener(handleNotification);
        signalRService.stopConnection();
      };
    }
  }, []);

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Administrator', 'HotelManager'] },
    { name: 'Guests', path: '/guests', icon: Users, roles: ['Administrator', 'HotelManager', 'Receptionist'] },
    { name: 'Rooms', path: '/rooms', icon: BedDouble, roles: ['Administrator', 'HotelManager', 'Receptionist', 'Housekeeping', 'MaintenanceStaff'] },
    { name: 'Reservations', path: '/reservations', icon: CalendarCheck, roles: ['Administrator', 'HotelManager', 'Receptionist'] },
    { name: 'Housekeeping', path: '/housekeeping', icon: Brush, roles: ['Administrator', 'HotelManager', 'Housekeeping'] },
    { name: 'Room Service', path: '/orders', icon: ChefHat, roles: ['Administrator', 'HotelManager', 'KitchenStaff', 'RoomServiceStaff', 'Receptionist'] },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench, roles: ['Administrator', 'HotelManager', 'MaintenanceStaff', 'Receptionist'] },
    { name: 'Users', path: '/users', icon: User, roles: ['Administrator', 'HotelManager'] },
  ];

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Administrator': return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
      case 'HotelManager': return 'bg-purple-500/20 text-purple-400 border border-purple-500/30';
      case 'Receptionist': return 'bg-sky-500/20 text-sky-400 border border-sky-500/30';
      case 'Housekeeping': return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
      case 'MaintenanceStaff': return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border border-slate-500/30';
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar for Mobile */}
      <div className={`fixed inset-0 z-40 md:hidden transition-opacity duration-300 ${sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
        <div className={`absolute top-0 bottom-0 left-0 w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-950">
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500 flex items-center gap-2">
              <span>🏨</span> HotelOS
            </span>
            <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-white">
              <X size={20} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
            {navItems
              .filter(item => !user || item.roles.includes(user.role))
              .map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                      active 
                        ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' 
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
          </nav>
        </div>
      </div>

      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-slate-900 border-r border-slate-800/80 flex-shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-800/80 bg-slate-950/40">
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500 flex items-center gap-2">
            <span className="text-2xl">🏨</span> <span>HotelOS</span>
          </span>
        </div>
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
          {navItems
            .filter(item => !user || item.roles.includes(user.role))
            .map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                    active 
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
        </nav>
        {user && (
          <div className="p-4 border-t border-slate-800/80 bg-slate-950/20">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-bold border border-slate-700">
                {user.firstName[0]}{user.lastName[0]}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-slate-100 truncate">{user.firstName} {user.lastName}</div>
                <div className={`mt-0.5 text-[10px] px-1.5 py-0.5 rounded-full inline-block font-medium ${getRoleBadgeColor(user.role)}`}>
                  {user.role}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header/Navbar */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md flex items-center justify-between px-6 z-10">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden text-slate-400 hover:text-white">
            <Menu size={22} />
          </button>
          
          <div className="hidden md:block text-sm text-slate-400">
            Hotel Operations Dashboard
          </div>

          <div className="flex items-center gap-4 ml-auto">
            {/* Notification Center */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)} 
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white transition-colors relative"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-rose-500 rounded-full text-[10px] font-bold flex items-center justify-center text-white border border-slate-900">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllAsRead} className="text-xs text-sky-400 hover:text-sky-300">
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-slate-500 text-xs">
                        No new notifications.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-3 transition-colors ${n.isRead ? 'bg-slate-900/50' : 'bg-sky-500/5'}`}>
                          <div className="flex justify-between items-start gap-2">
                            <span className={`font-medium text-xs ${n.isRead ? 'text-slate-300' : 'text-sky-400'}`}>{n.title}</span>
                            <span className="text-[10px] text-slate-500">{new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logout button */}
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors text-xs font-semibold"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Component Insertion */}
        <main className="flex-1 overflow-y-auto bg-slate-950 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
