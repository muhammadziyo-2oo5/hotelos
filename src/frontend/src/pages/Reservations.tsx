import React, { useState, useEffect } from 'react';
import { reservationService, guestService, roomService, Guest, Room, Reservation } from '../services/hotelServices';
import { useNavigate } from 'react-router-dom';
import { Calendar, User, Play, LogOut, XCircle, ChevronRight, X } from 'lucide-react';

const Reservations: React.FC = () => {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [checkingRooms, setCheckingRooms] = useState(false);

  // Booking Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Booking Form State
  const [bookingStep, setBookingStep] = useState(1); // 1 = Select Guest/Dates, 2 = Choose Room
  const [formData, setFormData] = useState({
    guestId: '',
    checkInDate: '',
    checkOutDate: '',
    numberOfGuests: 1,
    specialRequests: '',
    roomTypePreference: 0, // Single
    roomId: '',
  });

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const resData = await reservationService.getAll();
      const guestsData = await guestService.getAll();
      setReservations(resData);
      setGuests(guestsData);
    } catch (err) {
      console.error('Failed to fetch bookings data.', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleOpenBookingModal = () => {
    setFormData({
      guestId: guests[0]?.id || '',
      checkInDate: '',
      checkOutDate: '',
      numberOfGuests: 1,
      specialRequests: '',
      roomTypePreference: 0,
      roomId: '',
    });
    setBookingStep(1);
    setAvailableRooms([]);
    setIsModalOpen(true);
  };

  const handleCheckAvailability = async () => {
    if (!formData.checkInDate || !formData.checkOutDate) {
      alert('Please select both Check-In and Check-Out dates.');
      return;
    }
    if (new Date(formData.checkInDate) >= new Date(formData.checkOutDate)) {
      alert('Check-In date must be before Check-Out date.');
      return;
    }

    setCheckingRooms(true);
    try {
      const rooms = await roomService.getAvailable(
        new Date(formData.checkInDate).toISOString(),
        new Date(formData.checkOutDate).toISOString(),
        formData.roomTypePreference
      );
      setAvailableRooms(rooms);
      setBookingStep(2);
    } catch (err) {
      alert('Error fetching available rooms.');
    } finally {
      setCheckingRooms(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!formData.roomId) {
      alert('Please select a room.');
      return;
    }

    try {
      await reservationService.create({
        guestId: formData.guestId,
        roomId: formData.roomId,
        checkInDate: new Date(formData.checkInDate).toISOString(),
        checkOutDate: new Date(formData.checkOutDate).toISOString(),
        numberOfGuests: formData.numberOfGuests,
        specialRequests: formData.specialRequests,
        roomTypePreference: formData.roomTypePreference,
        preferredFloor: undefined,
        preferElevatorAccess: undefined
      });
      setIsModalOpen(false);
      fetchInitialData();
    } catch (err) {
      alert('Failed to register booking.');
    }
  };

  const handleCheckIn = async (id: string, roomId: string) => {
    try {
      await reservationService.checkIn(id, roomId);
      fetchInitialData();
    } catch (err) {
      alert('Check-in failed. Ensure the room is set to Clean status first.');
    }
  };

  const handleCheckOut = async (id: string) => {
    if (!window.confirm('Perform guest check-out? Room clean state will transition to Dirty.')) return;
    try {
      await reservationService.checkOut(id);
      // Automatically redirect to billing details to process the invoice
      navigate(`/billing?reservationId=${id}`);
    } catch (err) {
      alert('Check-out failed.');
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await reservationService.cancel(id);
      fetchInitialData();
    } catch (err) {
      alert('Failed to cancel reservation.');
    }
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0: return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'; // Pending
      case 1: return 'bg-sky-500/10 text-sky-400 border border-sky-500/20'; // Confirmed
      case 2: return 'bg-purple-500/10 text-purple-400 border border-purple-500/20'; // CheckedIn
      case 3: return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'; // CheckedOut
      case 4: return 'bg-slate-500/10 text-slate-400 border border-slate-500/20'; // Cancelled
      case 5: return 'bg-rose-500/10 text-rose-400 border border-rose-500/20'; // NoShow
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  const getStatusLabel = (status: number) => {
    switch (status) {
      case 0: return 'Pending';
      case 1: return 'Confirmed';
      case 2: return 'Checked In';
      case 3: return 'Checked Out';
      case 4: return 'Cancelled';
      case 5: return 'No Show';
      default: return 'Unknown';
    }
  };



  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Booking & Reservations
          </h1>
          <p className="text-slate-400 text-sm mt-1">Manage guest bookings, check-in operations, room assignments and checkout flows.</p>
        </div>
        <button
          onClick={handleOpenBookingModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all duration-200 text-sm font-semibold"
        >
          <Calendar size={16} />
          <span>New Booking</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : reservations.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10">
          <p className="text-slate-500 text-xs">No reservations logged. Click "New Booking" to book a room!</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border border-slate-850 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-850 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Guest</th>
                  <th className="px-6 py-4">Room & dates</th>
                  <th className="px-6 py-4">Price / Bill</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {reservations.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-200">{res.guestFullName}</div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <User size={10} />
                        <span>{res.numberOfGuests} Guest(s) &bull; Booked by: <strong className="text-sky-400 font-mono">{res.createdBy || 'system'}</strong></span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-350">
                        {res.roomNumber ? `Suite ${res.roomNumber}` : 'Unassigned'} ({['Single', 'Double', 'Deluxe', 'Suite', 'Accessible'][res.preferredRoomType ?? 0]})
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar size={10} />
                        <span>{new Date(res.checkInDate).toLocaleDateString()} - {new Date(res.checkOutDate).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-200">
                      ${res.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${getStatusBadge(res.status)}`}>
                        {getStatusLabel(res.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Check-In Action */}
                        {res.status === 1 && (
                          <button
                            onClick={() => handleCheckIn(res.id, res.roomId || '')}
                            className="flex items-center gap-1 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-lg text-[10px]"
                            title="Perform Check-in"
                          >
                            <Play size={10} />
                            <span>Check-In</span>
                          </button>
                        )}

                        {/* Check-Out Action */}
                        {res.status === 2 && (
                          <button
                            onClick={() => handleCheckOut(res.id)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-lg text-[10px]"
                            title="Perform Check-out"
                          >
                            <LogOut size={10} />
                            <span>Check-Out</span>
                          </button>
                        )}

                        {/* Cancel Action */}
                        {(res.status === 0 || res.status === 1) && (
                          <button
                            onClick={() => handleCancel(res.id)}
                            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 rounded-lg transition-colors border border-rose-500/20"
                            title="Cancel Booking"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                        
                        {/* View Invoice directly */}
                        {res.status === 3 && (
                          <button
                            onClick={() => navigate(`/billing?reservationId=${res.id}`)}
                            className="px-2.5 py-1 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-[10px] font-semibold border border-slate-805"
                          >
                            Invoice
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Booking Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-200">
                Book Suite - Step {bookingStep} of 2
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {bookingStep === 1 ? (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Select Guest</label>
                    <select
                      value={formData.guestId}
                      onChange={(e) => setFormData(prev => ({ ...prev, guestId: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      {guests.map(guest => (
                        <option key={guest.id} value={guest.id}>
                          {guest.firstName} {guest.lastName} ({guest.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Check-In Date</label>
                    <input
                      type="date"
                      value={formData.checkInDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, checkInDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Check-Out Date</label>
                    <input
                      type="date"
                      value={formData.checkOutDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, checkOutDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Room Type Preference</label>
                    <select
                      value={formData.roomTypePreference}
                      onChange={(e) => setFormData(prev => ({ ...prev, roomTypePreference: parseInt(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                    >
                      <option value={0}>Single</option>
                      <option value={1}>Double</option>
                      <option value={2}>Deluxe</option>
                      <option value={3}>Suite</option>
                      <option value={4}>Accessible</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Number of Guests</label>
                    <input
                      type="number"
                      value={formData.numberOfGuests}
                      onChange={(e) => setFormData(prev => ({ ...prev, numberOfGuests: parseInt(e.target.value) || 1 }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                      min={1}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Special Requests</label>
                  <textarea
                    value={formData.specialRequests}
                    onChange={(e) => setFormData(prev => ({ ...prev, specialRequests: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                    rows={2}
                  />
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex justify-end">
                  <button
                    onClick={handleCheckAvailability}
                    disabled={checkingRooms}
                    className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                  >
                    <span>Check Room Availability</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Choose an Available Room</h4>
                
                {availableRooms.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500 bg-slate-950/20 rounded-xl border border-slate-850">
                    No vacant rooms of this category exist for the specified date range.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
                    {availableRooms.map(room => (
                      <label 
                        key={room.id}
                        className={`p-3 bg-slate-950/40 border rounded-xl flex items-center justify-between cursor-pointer transition-colors ${
                          formData.roomId === room.id 
                            ? 'border-sky-500 bg-sky-500/5' 
                            : 'border-slate-850 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="selectedRoom"
                            checked={formData.roomId === room.id}
                            onChange={() => setFormData(prev => ({ ...prev, roomId: room.id }))}
                            className="bg-slate-900 border-slate-800 text-sky-500 focus:ring-0"
                          />
                          <div className="text-xs">
                            <div className="font-semibold text-slate-200">Room {room.roomNumber}</div>
                            <div className="text-[10px] text-slate-500">Floor {room.floor}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-slate-350">${room.pricePerNight.toFixed(2)}</div>
                          <div className="text-[9px] text-slate-500">per night</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-slate-800/80 flex justify-between">
                  <button
                    onClick={() => setBookingStep(1)}
                    className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-350 rounded-lg border border-slate-800 text-xs font-semibold"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleConfirmBooking}
                    disabled={!formData.roomId}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs"
                  >
                    Confirm Booking
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Reservations;
