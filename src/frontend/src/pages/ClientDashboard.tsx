import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { authService, User as UserType } from '../services/authService';
import { 
  Bed, CreditCard, User, Check, 
  LogOut, ArrowRight, Compass, Ticket, ClipboardList, AlertTriangle
} from 'lucide-react';

interface PublicRoom {
  id: string;
  roomNumber: string;
  floor: number;
  roomTypeId: string;
  roomTypeName: string;
  pricePerNight: number;
  description: string;
  maxOccupancy: number;
  hasElevatorAccess: boolean;
}

const FOOD_MENU = [
  { name: 'Steak Frites', price: 28.00, description: 'Steak cooked to your liking served with garlic herb frites' },
  { name: 'Club Sandwich', price: 14.50, description: 'Smoked turkey breast, crispy bacon, fresh lettuce, tomato, and avocado spread' },
  { name: 'Classic Caesar Salad', price: 12.00, description: 'Crispy romaine lettuce, herb croutons, parmigiano-reggiano' },
  { name: 'Margherita Pizza', price: 16.00, description: 'Fresh mozzarella, heirloom tomatoes, fresh basil, extra virgin olive oil' },
  { name: 'Penne alla Vodka', price: 18.50, description: 'Penne pasta tossed in a rich, creamy tomato and vodka sauce' },
  { name: 'Cappuccino', price: 4.50, description: 'Rich espresso with steamed milk foam' }
];

interface ClientBooking {
  id: string;
  guestId: string;
  guestFullName: string;
  roomTypeName: string;
  roomId: string | null;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  actualCheckIn: string | null;
  actualCheckOut: string | null;
  status: string;
  numberOfGuests: number;
  specialRequests: string;
  totalAmount: number;
  createdAt: string;
  billId?: string;
  isPaid?: boolean;
}

const ClientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings'>('rooms');
  
  // API Data
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [bookings, setBookings] = useState<ClientBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');

  // Booking Flow State
  const [selectedRoom, setSelectedRoom] = useState<PublicRoom | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3>(1); // 1 = Details, 2 = Payment, 3 = Success

  // Food Ordering Flow State
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedBookingForOrder, setSelectedBookingForOrder] = useState<ClientBooking | null>(null);
  const [orderNotes, setOrderNotes] = useState('');
  const [orderQuantities, setOrderQuantities] = useState<{ [itemName: string]: number }>({});
  const [orderingFood, setOrderingFood] = useState(false);
  const [bookingOrders, setBookingOrders] = useState<{ [bookingId: string]: any[] }>({});

  const [bookingDetails, setBookingDetails] = useState({
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    numberOfGuests: 1,
    specialRequests: ''
  });

  const [paymentDetails, setPaymentDetails] = useState({
    cardHolderName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: ''
  });

  const [createdBooking, setCreatedBooking] = useState<{
    reservationId: string;
    billId: string;
    totalAmount: number;
    roomNumber: string;
  } | null>(null);

  const [paying, setPaying] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user) {
      navigate('/login');
      return;
    }
    setCurrentUser(user);

    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch available rooms
      const roomsRes = await api.get<PublicRoom[]>('/publicrooms/rooms');
      setRooms(roomsRes.data);

      // Fetch my bookings
      const bookingsRes = await api.get<ClientBooking[]>('/publicrooms/my-bookings');
      // Sort bookings by date descending
      const sortedBookings = bookingsRes.data.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setBookings(sortedBookings);

      // Fetch orders for active bookings
      const checkedInBookings = sortedBookings.filter((b: ClientBooking) => b.status === 'CheckedIn' && b.roomId);
      const ordersPromises = checkedInBookings.map(async (b: ClientBooking) => {
        try {
          const res = await api.get(`/roomservice/rooms/${b.roomId}/orders`);
          return { bookingId: b.id, orders: res.data };
        } catch (e) {
          console.error('Failed to fetch orders for room ' + b.roomNumber, e);
          return { bookingId: b.id, orders: [] };
        }
      });
      const ordersResults = await Promise.all(ordersPromises);
      const ordersMap: { [bookingId: string]: any[] } = {};
      ordersResults.forEach(r => {
        ordersMap[r.bookingId] = r.orders;
      });
      setBookingOrders(ordersMap);
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Error occurred while loading client portal data.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/hotel');
  };

  const openBooking = (room: PublicRoom) => {
    setSelectedRoom(room);
    setBookingDetails({
      checkInDate: new Date().toISOString().split('T')[0],
      checkOutDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      numberOfGuests: 1,
      specialRequests: ''
    });
    setPaymentDetails({
      cardHolderName: '',
      cardNumber: '',
      expiryDate: '',
      cvv: ''
    });
    setBookingStep(1);
    setShowBookingModal(true);
  };

  const closeBookingModal = () => {
    setShowBookingModal(false);
    setSelectedRoom(null);
    setCreatedBooking(null);
  };

  const openOrderModal = (booking: ClientBooking) => {
    setSelectedBookingForOrder(booking);
    setOrderNotes('');
    const initialQuantities: { [itemName: string]: number } = {};
    FOOD_MENU.forEach(item => {
      initialQuantities[item.name] = 0;
    });
    setOrderQuantities(initialQuantities);
    setShowOrderModal(true);
  };

  const updateOrderQty = (itemName: string, delta: number) => {
    setOrderQuantities(prev => ({
      ...prev,
      [itemName]: Math.max(0, (prev[itemName] || 0) + delta)
    }));
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingForOrder || !selectedBookingForOrder.roomId) return;

    const itemsToOrder = FOOD_MENU.map(menuItem => {
      const qty = orderQuantities[menuItem.name] || 0;
      if (qty > 0) {
        return {
          itemName: menuItem.name,
          description: menuItem.description,
          quantity: qty,
          unitPrice: menuItem.price,
          notes: ''
        };
      }
      return null;
    }).filter(item => item !== null);

    if (itemsToOrder.length === 0) {
      alert("Iltimos, kamida bitta taom tanlang.");
      return;
    }

    setOrderingFood(true);
    try {
      await api.post('/roomservice/orders', {
        guestId: selectedBookingForOrder.guestId,
        roomId: selectedBookingForOrder.roomId,
        notes: orderNotes,
        items: itemsToOrder
      });
      alert("Buyurtmangiz qabul qilindi! Oshxona tayyorlashni boshlaydi.");
      setShowOrderModal(false);
      fetchData(); // Refresh bookings and orders
    } catch (err: any) {
      alert(err.response?.data?.message || "Buyurtma berishda xatolik yuz berdi.");
    } finally {
      setOrderingFood(false);
    }
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !currentUser) return;

    setBookingLoading(true);
    try {
      const response = await api.post('/publicrooms/book', {
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        email: currentUser.email,
        phone: '+998900000000', // standard phone or fetch if we had it
        roomId: selectedRoom.id,
        checkInDate: bookingDetails.checkInDate,
        checkOutDate: bookingDetails.checkOutDate,
        numberOfGuests: bookingDetails.numberOfGuests,
        specialRequests: bookingDetails.specialRequests
      });

      setCreatedBooking(response.data);
      setBookingStep(2);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error occurred while drafting reservation.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBooking) return;

    setPaying(true);
    try {
      await api.post(`/publicrooms/pay/${createdBooking.billId}`, paymentDetails);
      setBookingStep(3);
      // Refresh rooms and bookings behind the scenes
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Card payment declined. Please verify inputs.');
    } finally {
      setPaying(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    const confirmed = window.confirm(
      "Ushbu xonani bookingdan chiqarmoqchimisiz?\nTo'lov qilgan bo'lsangiz, pulingiz 5 ish kuni ichida qaytarib beriladi."
    );
    if (!confirmed) return;

    setActionLoadingId(bookingId);
    try {
      await api.post(`/publicrooms/cancel/${bookingId}`);
      alert("Booking muvaffaqiyatli bekor qilindi. To'lov 5 ish kuni ichida qaytarib beriladi.");
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || "Xonani bekor qilishda xatolik yuz berdi.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCheckoutBooking = async (bookingId: string) => {
    const confirmed = window.confirm(
      "Xonadan ketmoqchimisiz (Check-out)?"
    );
    if (!confirmed) return;

    setActionLoadingId(bookingId);
    try {
      await api.post(`/publicrooms/checkout/${bookingId}`);
      alert("Xonadan muvaffaqiyatli ketdingiz. Xona tozalash navbatiga qo'shildi.");
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || "Check-out qilishda xatolik yuz berdi.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const getNightsCount = () => {
    const start = new Date(bookingDetails.checkInDate).getTime();
    const end = new Date(bookingDetails.checkOutDate).getTime();
    const diff = Math.round((end - start) / 86400000);
    return diff <= 0 ? 1 : diff;
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/25';
      case 'checkedin':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/25';
      case 'checkedout':
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/25';
      case 'cancelled':
        return 'bg-rose-500/10 text-rose-450 border border-rose-500/25';
      default:
        return 'bg-sky-500/10 text-sky-400 border border-sky-500/25';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-500 selection:text-white flex flex-col">
      {/* Client Navbar */}
      <header className="border-b border-slate-900 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500 flex items-center gap-2">
            <span>🏨</span> HotelOS Grand Luxe
          </span>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
              <User size={13} className="text-sky-400" />
              <span>{currentUser?.firstName} {currentUser?.lastName} (Client)</span>
            </div>
            
            <button 
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors text-xs font-semibold"
            >
              <LogOut size={13} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Welcome Hero */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden border border-slate-900">
          <div className="absolute top-0 right-0 w-96 h-full bg-gradient-to-l from-sky-500/5 to-transparent rounded-r-3xl pointer-events-none" />
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome to your Client Portal, <span className="bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-400">{currentUser?.firstName}</span>!
          </h1>
          <p className="text-slate-400 text-xs mt-2 max-w-xl leading-relaxed">
            Manage your online bookings, check available premium suites, and pay securely using our streamlined checkout portal.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-slate-900 pb-px">
          <button
            onClick={() => setActiveTab('rooms')}
            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'rooms' 
                ? 'border-sky-500 text-sky-400' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass size={14} />
            <span>Available Suites</span>
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'bookings' 
                ? 'border-sky-500 text-sky-400' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Ticket size={14} />
            <span>My Bookings ({bookings.length})</span>
          </button>
        </div>

        {/* Tab Contents */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="glass-panel p-6 border-rose-500/20 text-rose-400 text-xs rounded-2xl flex items-center gap-3">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        ) : activeTab === 'rooms' ? (
          /* ROOMS GRID */
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
                <Bed className="text-sky-500" size={18} />
                <span>Vacant Suites Ready For Stay</span>
              </h2>
              <p className="text-slate-450 text-[11px] mt-0.5">Select a suite to book and checkout instantly.</p>
            </div>

            {rooms.length === 0 ? (
              <div className="glass-panel p-12 text-center rounded-2xl border border-slate-900">
                <p className="text-slate-450 text-sm">All hotel suites are currently occupied. Please check back later!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {rooms.map((room) => (
                  <div key={room.id} className="glass-panel rounded-2xl border border-slate-900 overflow-hidden flex flex-col group hover:border-slate-800 transition-all duration-200">
                    <div className="h-44 bg-slate-900 overflow-hidden relative">
                      <img 
                        src={
                          room.roomTypeName.toLowerCase().includes('suite') 
                            ? 'https://images.unsplash.com/photo-1582719508461-905c673771fd?q=80&w=1000'
                            : 'https://images.unsplash.com/photo-1611891405120-449a5624792f?q=80&w=1000'
                        } 
                        alt="Suite" 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 filter brightness-90"
                      />
                      <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-md border border-slate-850 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-sky-400 uppercase tracking-wider">
                        {room.roomTypeName}
                      </div>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-extrabold text-slate-100 text-base">Room {room.roomNumber}</h3>
                          <span className="text-base font-black text-emerald-450">${room.pricePerNight} <span className="text-[9px] text-slate-400 font-normal">/ Night</span></span>
                        </div>
                        <p className="text-slate-450 text-[11px] mt-2 leading-relaxed">
                          {room.description || 'Premium comfort with customized features, local climate control and premium entertainment configurations.'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-3 border-t border-slate-900">
                        <span>Guests: <strong className="text-slate-300">{room.maxOccupancy} max</strong></span>
                        <span>Elevator access: <strong className="text-slate-300">{room.hasElevatorAccess ? 'Yes' : 'No'}</strong></span>
                      </div>

                      <button
                        onClick={() => openBooking(room)}
                        className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold py-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <span>Book & Pay</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* MY BOOKINGS LIST */
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
                <ClipboardList className="text-sky-500" size={18} />
                <span>Your Booking Log & Schedule</span>
              </h2>
              <p className="text-slate-455 text-[11px] mt-0.5">Historical and active reservations linked to your client profile.</p>
            </div>

            {bookings.length === 0 ? (
              <div className="glass-panel p-12 text-center rounded-2xl border border-slate-900">
                <p className="text-slate-450 text-xs">You don't have any bookings yet. Browse the Available Suites tab to book your first room!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div key={booking.id} className="glass-panel p-5 rounded-2xl border border-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20 flex items-center justify-center text-xl flex-shrink-0">
                        🛏️
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-slate-200 text-sm">Room {booking.roomNumber} ({booking.roomTypeName})</h4>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${getStatusBadgeClass(booking.status)}`}>
                            {booking.status === 'CheckedIn' ? 'Occupied (Band)' : booking.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 text-[10px] text-slate-400">
                          <div>Guest Name: <strong className="text-slate-350">{booking.guestFullName}</strong></div>
                          <div>Guests count: <strong className="text-slate-300">{booking.numberOfGuests}</strong></div>
                          <div>Check In: <strong className="text-slate-300">{new Date(booking.checkInDate).toLocaleDateString()}</strong></div>
                          <div>Check Out: <strong className="text-slate-300">{new Date(booking.checkOutDate).toLocaleDateString()}</strong></div>
                          <div className="col-span-2">Reserved at: <strong className="text-slate-300">{new Date(booking.createdAt).toLocaleDateString()}</strong></div>
                        </div>
                        {booking.specialRequests && (
                          <div className="text-[10px] text-slate-500 mt-1 italic">
                            Request: "{booking.specialRequests}"
                          </div>
                        )}
                        {booking.status.toLowerCase() === 'checkedin' && (
                          <div className="mt-2 text-[10px] text-emerald-450 font-semibold flex items-center gap-1.5 bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2 max-w-sm">
                            <span>✨</span>
                            <span>Taom buyurtma qilishingiz mumkin.</span>
                          </div>
                        )}
                        {booking.status === 'CheckedIn' && bookingOrders[booking.id] && bookingOrders[booking.id].length > 0 && (
                          <div className="mt-3 border-t border-slate-900 pt-3">
                            <div className="text-[10px] text-sky-400 font-bold uppercase tracking-wider mb-2">Buyurtma qilingan taomlar:</div>
                            <div className="space-y-2 max-w-md">
                              {bookingOrders[booking.id].map((order: any) => (
                                <div key={order.id} className="bg-slate-950 border border-slate-900 p-2 rounded-xl text-xs">
                                  <div className="flex justify-between items-center mb-1">
                                    <span className="font-bold text-slate-350">Buyurtma #{order.orderNumber.split('-').pop()}</span>
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                                      order.status === 4 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                                    }`}>
                                      {order.status === 0 ? 'Qabul qilindi' :
                                       order.status === 1 ? 'Tayyorlanmoqda' :
                                       order.status === 2 ? 'Tayyor' :
                                       order.status === 3 ? 'Yo\'lda' :
                                       order.status === 4 ? 'Yetkazildi' : 'Noma\'lum'}
                                    </span>
                                  </div>
                                  <div className="text-slate-400 text-[11px] space-y-1">
                                    {order.items.map((item: any, idx: number) => (
                                      <div key={idx} className="flex justify-between">
                                        <span>{item.itemName} x{item.quantity}</span>
                                        <span>${item.totalPrice.toFixed(2)}</span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="flex justify-between border-t border-slate-905 mt-2 pt-1.5 text-[11px]">
                                    <span className="text-slate-500">Jami:</span>
                                    <span className="font-bold text-emerald-450">${order.totalAmount.toFixed(2)}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:flex-col md:items-end border-t border-slate-900 md:border-t-0 pt-3 md:pt-0 gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 md:mb-1 block">Amount Paid</span>
                        <span className="text-lg font-black text-emerald-450">${booking.totalAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="flex gap-2">
                        {booking.status.toLowerCase() === 'confirmed' && !booking.isPaid && (
                          <button
                            onClick={() => {
                              setSelectedRoom({
                                id: booking.roomId || '',
                                roomNumber: booking.roomNumber,
                                floor: 0,
                                roomTypeId: '',
                                roomTypeName: '',
                                pricePerNight: booking.totalAmount,
                                description: '',
                                maxOccupancy: booking.numberOfGuests,
                                hasElevatorAccess: false
                              });
                              setCreatedBooking({
                                reservationId: booking.id,
                                billId: booking.billId || '',
                                totalAmount: booking.totalAmount,
                                roomNumber: booking.roomNumber
                              });
                              setBookingStep(2);
                              setShowBookingModal(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white transition-all text-[10px] font-bold"
                          >
                            To'lash (Pay)
                          </button>
                        )}
                        {booking.status.toLowerCase() === 'checkedin' && (
                          <>
                            <button
                              onClick={() => openOrderModal(booking)}
                              className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-405 border border-sky-500/20 transition-all text-[10px] font-bold"
                            >
                              Taom Buyurtma Qilish
                            </button>
                            <button
                              onClick={() => handleCheckoutBooking(booking.id)}
                              disabled={actionLoadingId !== null}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/20 transition-all text-[10px] font-bold disabled:opacity-50"
                            >
                              Check-out (Ketish)
                            </button>
                          </>
                        )}
                        {(booking.status.toLowerCase() === 'confirmed' || booking.status.toLowerCase() === 'checkedin') && (
                          <button
                            onClick={() => handleCancelBooking(booking.id)}
                            disabled={actionLoadingId !== null}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-455 border border-rose-500/20 transition-all text-[10px] font-bold disabled:opacity-50"
                          >
                            Bookingdan chiqarish
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Booking Overlay Modal */}
      {showBookingModal && selectedRoom && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass-panel p-6 rounded-2xl border border-slate-800 shadow-2xl relative">
            <button 
              onClick={closeBookingModal}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg font-semibold"
            >
              ✕
            </button>

            {bookingStep === 1 && (
              <form onSubmit={handleDetailsSubmit} className="space-y-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-200">Confirm Stay Schedule</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Room {selectedRoom.roomNumber} ({selectedRoom.roomTypeName}) &bull; ${selectedRoom.pricePerNight}/night</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Check In</label>
                    <input
                      type="date"
                      value={bookingDetails.checkInDate}
                      onChange={(e) => setBookingDetails(prev => ({ ...prev, checkInDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-455 uppercase mb-1">Check Out</label>
                    <input
                      type="date"
                      value={bookingDetails.checkOutDate}
                      onChange={(e) => setBookingDetails(prev => ({ ...prev, checkOutDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-455 uppercase mb-1">Number of Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={selectedRoom.maxOccupancy}
                    value={bookingDetails.numberOfGuests}
                    onChange={(e) => setBookingDetails(prev => ({ ...prev, numberOfGuests: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                  <span className="text-[9px] text-slate-500 mt-1 block">Maximum capacity for this suite is {selectedRoom.maxOccupancy} guests.</span>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-455 uppercase mb-1">Special Requests</label>
                  <textarea
                    value={bookingDetails.specialRequests}
                    onChange={(e) => setBookingDetails(prev => ({ ...prev, specialRequests: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-855 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    rows={2}
                    placeholder="Feather pillows, silent corner, etc."
                  />
                </div>

                {/* Subtotal preview */}
                <div className="bg-slate-950 border border-slate-900 p-3 rounded-xl flex justify-between items-center text-xs">
                  <span className="text-slate-400">Total Draft Estimations ({getNightsCount()} nights)</span>
                  <span className="font-extrabold text-emerald-400">${(selectedRoom.pricePerNight * getNightsCount()).toFixed(2)}</span>
                </div>

                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center"
                >
                  {bookingLoading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 'Confirm Order Details'}
                </button>
              </form>
            )}

            {bookingStep === 2 && createdBooking && (
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-200 flex items-center gap-1.5">
                    <CreditCard className="text-sky-400" size={18} />
                    <span>Checkout Payment Gateway</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Please provide credit card billing details to finalize.</p>
                </div>

                {/* Bill details */}
                <div className="bg-slate-950 border border-slate-900 p-3.5 rounded-xl text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-450">
                    <span>Suite Number</span>
                    <strong className="text-slate-250">Room {createdBooking.roomNumber}</strong>
                  </div>
                  <div className="flex justify-between text-slate-450 border-t border-slate-900/80 pt-1.5">
                    <span>Final Checkout Invoice (incl. taxes)</span>
                    <strong className="text-emerald-405 text-sm">${createdBooking.totalAmount.toFixed(2)}</strong>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      value={paymentDetails.cardHolderName}
                      onChange={(e) => setPaymentDetails(prev => ({ ...prev, cardHolderName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 uppercase"
                      placeholder="JANE DOE"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Card Number</label>
                    <input
                      type="text"
                      maxLength={16}
                      value={paymentDetails.cardNumber}
                      onChange={(e) => setPaymentDetails(prev => ({ ...prev, cardNumber: e.target.value.replace(/\D/g, '') }))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                      placeholder="4000123456789010"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Expiration Date</label>
                      <input
                        type="text"
                        maxLength={5}
                        value={paymentDetails.expiryDate}
                        onChange={(e) => setPaymentDetails(prev => ({ ...prev, expiryDate: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                        placeholder="MM/YY"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">CVV Code</label>
                      <input
                        type="password"
                        maxLength={3}
                        value={paymentDetails.cvv}
                        onChange={(e) => setPaymentDetails(prev => ({ ...prev, cvv: e.target.value.replace(/\D/g, '') }))}
                        className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                        placeholder="•••"
                        required
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={paying}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-450 hover:to-teal-400 text-white font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center shadow-lg shadow-emerald-500/10"
                >
                  {paying ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : `Pay $${createdBooking.totalAmount.toFixed(2)}`}
                </button>
              </form>
            )}

            {bookingStep === 3 && createdBooking && selectedRoom && (
              <div className="text-center space-y-5 py-4">
                <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-xl">
                  <Check size={24} />
                </div>
                
                <div>
                  <h3 className="font-extrabold text-base text-slate-200 font-sans">Payment Authorized Successfully!</h3>
                  <p className="text-[11px] text-slate-400 mt-1 px-4 leading-relaxed">
                    Suite <strong>Room {createdBooking.roomNumber}</strong> has been booked and assigned. Your reservation status is now <span className="text-indigo-400 font-bold uppercase">CheckedIn</span>, marking room status as <span className="text-indigo-400 font-bold">Occupied (Band)</span>.
                  </p>
                </div>

                <div className="bg-slate-950 border border-slate-900/60 p-3 rounded-xl text-left text-xs divide-y divide-slate-900">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-450">Reservation reference ID</span>
                    <span className="font-mono text-[10px] text-slate-350">{createdBooking.reservationId.slice(0, 8)}...</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-455">Total stayed nights</span>
                    <span className="text-slate-300 font-bold">{getNightsCount()} nights</span>
                  </div>
                </div>

                <button
                  onClick={closeBookingModal}
                  className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold py-2 rounded-xl text-xs transition-all"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showOrderModal && selectedBookingForOrder && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass-panel p-6 rounded-2xl border border-slate-800 shadow-2xl relative max-h-[85vh] flex flex-col">
            <button 
              onClick={() => setShowOrderModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg font-semibold"
            >
              ✕
            </button>

            <div className="mb-4">
              <h3 className="font-extrabold text-base text-slate-200">Xonaga taom buyurtma qilish</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Xona {selectedBookingForOrder.roomNumber} &bull; Taomlar xonangizga keltirib beriladi</p>
            </div>

            <form onSubmit={handleOrderSubmit} className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="space-y-3">
                {FOOD_MENU.map((item) => {
                  const qty = orderQuantities[item.name] || 0;
                  return (
                    <div key={item.name} className="bg-slate-950 border border-slate-900 p-3 rounded-xl flex items-center justify-between gap-3">
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-200 text-xs">{item.name}</h4>
                        <p className="text-slate-450 text-[10px] mt-0.5 leading-relaxed">{item.description}</p>
                        <span className="text-xs font-black text-emerald-450 mt-1 block">${item.price.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateOrderQty(item.name, -1)}
                          className="w-7 h-7 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg flex items-center justify-center font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-bold text-xs text-slate-200">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateOrderQty(item.name, 1)}
                          className="w-7 h-7 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg flex items-center justify-center font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">Buyurtma uchun maxsus eslatmalar</label>
                <textarea
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  rows={2}
                  placeholder="Piyozsiz bo'lsin, issiq holda kelsin, etc."
                />
              </div>

              <div className="bg-slate-950 border border-slate-900 p-3 rounded-xl flex justify-between items-center text-xs">
                <span className="text-slate-400">Jami buyurtma summasi</span>
                <span className="font-extrabold text-emerald-400 text-sm">
                  ${FOOD_MENU.reduce((total, item) => total + (orderQuantities[item.name] || 0) * item.price, 0).toFixed(2)}
                </span>
              </div>

              <button
                type="submit"
                disabled={orderingFood}
                className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center"
              >
                {orderingFood ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 'Buyurtmani Tasdiqlash'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDashboard;
