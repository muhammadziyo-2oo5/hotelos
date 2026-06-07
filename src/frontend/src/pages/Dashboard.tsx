import React, { useState, useEffect } from 'react';
import { 
  Calendar, DollarSign, Brush, Wrench, RefreshCw, 
  TrendingUp, Activity, Clock 
} from 'lucide-react';
import { dashboardService, DashboardStatsDto } from '../services/dashboardService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardService.getStats();
      setStats(data);
    } catch (err) {
      setError('Failed to fetch dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="w-10 h-10 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-center gap-3">
        <Activity size={18} />
        <span>{error || 'No statistics data available.'}</span>
        <button onClick={fetchStats} className="ml-auto underline text-xs font-semibold">Retry</button>
      </div>
    );
  }

  // Calculate occupancy rate and housekeeping/maintenance counts dynamically if not returned directly
  const occupancyRate = stats.occupancyRate !== undefined 
    ? stats.occupancyRate 
    : (stats.totalRooms > 0 ? (stats.occupiedRooms / stats.totalRooms) * 100 : 0);

  const pendingHousekeeping = stats.pendingHousekeeping !== undefined 
    ? stats.pendingHousekeeping 
    : (stats.dirtyRooms + stats.cleaningRooms);

  const openMaintenanceRequests = stats.openMaintenanceRequests !== undefined 
    ? stats.openMaintenanceRequests 
    : stats.pendingMaintenanceRequests;

  const activeReservations = stats.activeReservations !== undefined 
    ? stats.activeReservations 
    : stats.activeGuests;

  const todayCheckIns = stats.todayCheckIns !== undefined ? stats.todayCheckIns : 0;
  const todayCheckOuts = stats.todayCheckOuts !== undefined ? stats.todayCheckOuts : 0;
  const activeRoomServiceOrders = stats.activeRoomServiceOrders !== undefined ? stats.activeRoomServiceOrders : stats.activeOrders;

  // Dummy monthly revenue trend for the line chart (or we could fetch from API if we want)
  const lineChartData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    datasets: [
      {
        label: 'Occupancy Rate (%)',
        data: [65, 70, 75, 82, 85, 90, 94, 91, 84, 78, 72, 80],
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  // Build Doughnut chart for revenue split
  const roomTypes = Object.keys(stats.revenueByRoomType || {});
  const revenueValues = Object.values(stats.revenueByRoomType || {});
  const doughnutChartData = {
    labels: roomTypes.length ? roomTypes : ['Single', 'Double', 'Deluxe', 'Suite'],
    datasets: [
      {
        label: 'Revenue',
        data: revenueValues.length ? revenueValues : [1200, 2400, 3600, 4800],
        backgroundColor: [
          '#38bdf8', // sky-400
          '#6366f1', // indigo-500
          '#ec4899', // pink-500
          '#10b981'  // emerald-500
        ],
        borderWidth: 1,
        borderColor: '#0f172a'
      }
    ]
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Upper header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500">
            System Overview
          </h1>
          <p className="text-slate-400 text-sm mt-1">Real-time status updates of hotel operations.</p>
        </div>
        <button 
          onClick={fetchStats}
          className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl transition-all duration-200 flex items-center gap-2 text-sm font-semibold"
        >
          <RefreshCw size={16} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Occupancy Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden transition-all duration-300 border border-slate-850 hover:border-sky-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-xl -mr-6 -mt-6" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Occupancy Rate</p>
              <h3 className="text-3xl font-bold mt-2 text-sky-400">{occupancyRate.toFixed(1)}%</h3>
            </div>
            <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">{stats.occupiedRooms}</span> of {stats.totalRooms} rooms occupied.
          </div>
        </div>

        {/* Today's Revenue Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden transition-all duration-300 border border-slate-850 hover:border-emerald-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl -mr-6 -mt-6" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Revenue</p>
              <h3 className="text-3xl font-bold mt-2 text-emerald-400">${stats.todayRevenue.toFixed(2)}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">{activeReservations}</span> active bookings in house.
          </div>
        </div>

        {/* Housekeeping Tasks Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden transition-all duration-300 border border-slate-850 hover:border-amber-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl -mr-6 -mt-6" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Housekeeping</p>
              <h3 className="text-3xl font-bold mt-2 text-amber-400">{pendingHousekeeping}</h3>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
              <Brush size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">Dirty / Cleaning</span> rooms pending attention.
          </div>
        </div>

        {/* Maintenance Requests Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden transition-all duration-300 border border-slate-850 hover:border-rose-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-xl -mr-6 -mt-6" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Maintenance</p>
              <h3 className="text-3xl font-bold mt-2 text-rose-400">{openMaintenanceRequests}</h3>
            </div>
            <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
              <Wrench size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">Open requests</span> currently assigned or unresolved.
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850">
          <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center gap-2">
            <TrendingUp size={16} className="text-sky-400" />
            <span>Occupancy Rate Trend</span>
          </h3>
          <div className="h-[260px] flex items-center">
            <Line 
              data={lineChartData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                  x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
                },
                plugins: { legend: { display: false } }
              }} 
            />
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-850">
          <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center gap-2">
            <DollarSign size={16} className="text-emerald-400" />
            <span>Revenue by Room Type</span>
          </h3>
          <div className="h-[220px] flex items-center justify-center">
            <Doughnut 
              data={doughnutChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { color: '#94a3b8', boxWidth: 12, padding: 15 }
                  }
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Row - Checkins/Checkout Stats and Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Operations panel */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-850 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Calendar size={16} className="text-sky-400" />
              <span>Front Desk Operations</span>
            </h3>
            <p className="text-xs text-slate-400 mb-6">Operations summary for reception staff check-in queue.</p>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span className="text-xs font-semibold text-slate-300">Expected Check-Ins Today</span>
                </div>
                <span className="text-sm font-bold text-slate-100">{todayCheckIns}</span>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  <span className="text-xs font-semibold text-slate-300">Expected Check-Outs Today</span>
                </div>
                <span className="text-sm font-bold text-slate-100">{todayCheckOuts}</span>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-semibold text-slate-300">Room Service Orders Active</span>
                </div>
                <span className="text-sm font-bold text-slate-100">{activeRoomServiceOrders}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Logs */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850">
          <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
            <Activity size={16} className="text-sky-400" />
            <span>Recent Activity Feed</span>
          </h3>
          <p className="text-xs text-slate-400 mb-6">Chronological audit stream of operations inside the system.</p>

          <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2">
            {(!stats.recentActivity || stats.recentActivity.length === 0) ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No recent activity. Let's make some bookings!
              </div>
            ) : (
              stats.recentActivity.map((activity, idx) => (
                <div key={idx} className="flex items-start gap-4 p-3 bg-slate-900/40 rounded-xl border border-slate-850 hover:border-slate-800 transition-colors">
                  <div className="mt-0.5">
                    {activity.category.includes('CheckIn') || activity.category.includes('CheckOut') || activity.category.includes('Reservation') ? (
                      <div className="w-6 h-6 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center text-[10px]">
                        📅
                      </div>
                    ) : activity.category.includes('Payment') || activity.category.includes('Billing') ? (
                      <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">
                        💵
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center text-[10px]">
                        🔔
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-200">{activity.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-md font-medium">
                        {activity.category}
                      </span>
                      <span className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Clock size={10} />
                        {new Date(activity.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
