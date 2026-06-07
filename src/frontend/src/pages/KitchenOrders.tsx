import React, { useState, useEffect } from 'react';
import { orderService, Order } from '../services/hotelServices';
import { ChefHat, Play, Check, Navigation, RefreshCw } from 'lucide-react';

const KitchenOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await orderService.getActive();
      setOrders(data);
    } catch (err) {
      setError('Failed to fetch kitchen orders queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdateStatus = async (id: string, currentStatus: number) => {
    const nextStatus = currentStatus + 1;
    if (nextStatus > 4) return;
    try {
      await orderService.updateStatus(id, nextStatus);
      fetchOrders();
    } catch (err) {
      alert('Failed to update order status.');
    }
  };

  // Helper mapping
  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0: return 'bg-rose-500/10 text-rose-400 border border-rose-500/20'; // Received
      case 1: return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'; // Preparing
      case 2: return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'; // Ready
      case 3: return 'bg-sky-500/10 text-sky-400 border border-sky-500/20'; // Delivering
      case 4: return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'; // Delivered
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  const getStatusLabel = (status: number) => {
    switch (status) {
      case 0: return 'Received';
      case 1: return 'Preparing';
      case 2: return 'Ready for Pickup';
      case 3: return 'Out for Delivery';
      case 4: return 'Delivered';
      default: return 'Unknown';
    }
  };

  const getActionLabel = (status: number) => {
    switch (status) {
      case 0: return 'Start Preparing';
      case 1: return 'Mark as Ready';
      case 2: return 'Start Delivery';
      case 3: return 'Complete Delivery';
      default: return 'Done';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Room Service & Kitchen Orders
          </h1>
          <p className="text-slate-400 text-sm mt-1">Monitor active room service orders, prep timers and staff assignments.</p>
        </div>
        <button 
          onClick={fetchOrders}
          className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 hover:text-white rounded-xl transition-all duration-200"
          title="Refresh Active Orders"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-455 rounded-xl">{error}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10 max-w-lg mx-auto">
          <ChefHat className="mx-auto text-sky-450 mb-3" size={36} />
          <p className="text-slate-200 font-semibold text-sm">Order Board is Clear</p>
          <p className="text-slate-500 text-xs mt-1">No active room service orders. Kitchen staff can rest!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <div 
              key={order.id}
              className="glass-panel p-5 rounded-2xl border border-slate-850 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-bold text-slate-250">Order {order.orderNumber}</h3>
                    <p className="text-[10px] text-slate-500">Room {order.roomNumber} &bull; Guest: {order.guestFullName}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${getStatusBadge(order.status)}`}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                {/* Items list */}
                <div className="mt-4 border-t border-slate-900 pt-3 space-y-2">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Ordered Items</div>
                  {order.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-start text-xs bg-slate-900/40 p-2 rounded-lg border border-slate-900">
                      <div>
                        <span className="font-semibold text-slate-300">{item.itemName}</span>
                        <span className="text-slate-500 ml-1.5">x{item.quantity}</span>
                        {item.notes && <p className="text-[10px] text-amber-400 mt-0.5">Note: {item.notes}</p>}
                      </div>
                      <span className="font-semibold text-slate-400">${item.totalPrice.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {order.notes && (
                  <div className="mt-3 text-xs bg-slate-950/20 border border-slate-850 p-2.5 rounded-lg text-slate-400">
                    <span className="font-bold text-[10px] block text-slate-500 uppercase mb-0.5">Order Notes</span>
                    {order.notes}
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-slate-900 pt-4">
                <div className="flex justify-between items-center text-xs mb-3">
                  <span className="text-slate-500 font-semibold">Total Amount</span>
                  <span className="text-base font-bold text-sky-400">${order.totalAmount.toFixed(2)}</span>
                </div>

                {order.status < 4 ? (
                  <button
                    onClick={() => handleUpdateStatus(order.id, order.status)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    {order.status === 0 && <Play size={12} />}
                    {order.status === 1 && <Check size={12} />}
                    {order.status === 2 && <Navigation size={12} />}
                    {order.status === 3 && <Check size={12} />}
                    <span>{getActionLabel(order.status)}</span>
                  </button>
                ) : (
                  <div className="w-full py-2.5 bg-slate-900 text-slate-500 rounded-xl text-xs font-bold text-center border border-slate-805">
                    Order Completed
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default KitchenOrders;
