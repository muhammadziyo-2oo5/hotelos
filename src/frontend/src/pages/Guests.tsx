import React, { useState, useEffect } from 'react';
import { guestService, Guest, GuestHistory } from '../services/hotelServices';
import { Search, UserPlus, FileText, Edit, ShieldCheck, Mail, Phone, MapPin, Calendar, X, Trash2 } from 'lucide-react';

const Guests: React.FC = () => {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modal & History drawer state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [guestHistory, setGuestHistory] = useState<GuestHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<Omit<Guest, 'id'>>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    idNumber: '',
    idType: 'Passport',
    dateOfBirth: '',
    vipStatus: false,
    notes: ''
  });

  const fetchGuests = async (search?: string) => {
    setLoading(true);
    try {
      const data = await guestService.getAll(search);
      setGuests(data);
    } catch (err) {
      console.error('Failed to fetch guests list.', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuests();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchGuests(searchTerm);
  };

  const handleOpenCreateModal = () => {
    setSelectedGuest(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      country: '',
      idNumber: '',
      idType: 'Passport',
      dateOfBirth: '',
      vipStatus: false,
      notes: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (guest: Guest) => {
    setSelectedGuest(guest);
    setFormData({
      firstName: guest.firstName,
      lastName: guest.lastName,
      email: guest.email,
      phone: guest.phone,
      address: guest.address,
      city: guest.city,
      country: guest.country,
      idNumber: guest.idNumber,
      idType: guest.idType,
      dateOfBirth: guest.dateOfBirth.split('T')[0], // format date for input field
      vipStatus: guest.vipStatus,
      notes: guest.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleOpenHistory = async (guest: Guest) => {
    setSelectedGuest(guest);
    setIsHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const history = await guestService.getHistory(guest.id);
      setGuestHistory(history);
    } catch (err) {
      console.error('Failed to load guest history.', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        dateOfBirth: new Date(formData.dateOfBirth).toISOString()
      };

      if (selectedGuest) {
        await guestService.update(selectedGuest.id, payload);
      } else {
        await guestService.create(payload);
      }
      setIsModalOpen(false);
      fetchGuests(searchTerm);
    } catch (err) {
      alert('Error saving guest. Please verify your inputs.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this guest?')) return;
    try {
      await guestService.delete(id);
      fetchGuests(searchTerm);
    } catch (err) {
      alert('Cannot delete guest as they have active reservations.');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Guest Management
          </h1>
          <p className="text-slate-400 text-sm mt-1">Register new guests, view check-in history and edit profiles.</p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all duration-200 text-sm font-semibold"
        >
          <UserPlus size={16} />
          <span>Add Guest</span>
        </button>
      </div>

      {/* Search Filter Bar */}
      <div className="glass-panel p-4 rounded-xl border border-slate-850">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search size={16} />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by first name, last name, email or phone..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-200 hover:text-white rounded-xl border border-slate-800 text-xs font-semibold transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Guest Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : guests.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10">
          <p className="text-slate-500 text-xs">No guests found. Start by adding a guest!</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border border-slate-850 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-850 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">ID Details</th>
                  <th className="px-6 py-4">VIP Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {guests.map((guest) => (
                  <tr key={guest.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-200">{guest.firstName} {guest.lastName}</div>
                      <div className="text-[10px] text-slate-500">DOB: {new Date(guest.dateOfBirth).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <Mail size={12} className="text-slate-500" />
                        <span>{guest.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-400 mt-0.5">
                        <Phone size={12} className="text-slate-500" />
                        <span>{guest.phone}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">
                      <div>{guest.idType}</div>
                      <div className="text-[10px] text-slate-500">{guest.idNumber}</div>
                    </td>
                    <td className="px-6 py-4">
                      {guest.vipStatus ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-medium">
                          <ShieldCheck size={10} /> VIP
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[10px]">Standard</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenHistory(guest)}
                          className="p-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg transition-colors"
                          title="View booking history"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(guest)}
                          className="p-1.5 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors border border-slate-805"
                          title="Edit Profile"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(guest.id)}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 rounded-lg transition-colors"
                          title="Delete guest"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guest Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-200">
                {selectedGuest ? 'Edit Guest Profile' : 'Register New Guest'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">First Name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">ID Document Type</label>
                  <select
                    value={formData.idType}
                    onChange={(e) => setFormData(prev => ({ ...prev, idType: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  >
                    <option value="Passport">Passport</option>
                    <option value="NationalID">National ID</option>
                    <option value="DriversLicense">Driver's License</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Document Number</label>
                  <input
                    type="text"
                    value={formData.idNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, idNumber: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div className="flex items-center h-full pt-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.vipStatus}
                      onChange={(e) => setFormData(prev => ({ ...prev, vipStatus: e.target.checked }))}
                      className="rounded bg-slate-950 border-slate-800 text-sky-500 focus:ring-0 focus:ring-offset-0"
                    />
                    <span className="text-xs font-semibold text-slate-300">Set VIP Guest Status</span>
                  </label>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 mb-2 border-b border-slate-800 pb-1.5 uppercase">Address Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Street Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">City</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Country</label>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Notes / Special Requests Preferences</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  rows={3}
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex justify-end gap-3 bg-slate-950/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-xs font-semibold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Guest Booking History Drawer */}
      {isHistoryOpen && selectedGuest && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsHistoryOpen(false)} />
          <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 relative z-10 flex flex-col h-full shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base text-slate-250">Guest Booking File</h3>
                <p className="text-[10px] text-slate-500">History and total revenue contribution.</p>
              </div>
              <button onClick={() => setIsHistoryOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Profile Card */}
              <div className="p-4 bg-slate-950/50 border border-slate-850 rounded-xl space-y-3">
                <h4 className="text-sm font-semibold text-slate-200">{selectedGuest.firstName} {selectedGuest.lastName}</h4>
                <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Mail size={12} className="text-slate-500" />
                    <span>{selectedGuest.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone size={12} className="text-slate-500" />
                    <span>{selectedGuest.phone}</span>
                  </div>
                  <div className="flex items-start gap-1.5 col-span-2">
                    <MapPin size={12} className="text-slate-500 mt-0.5" />
                    <span>{selectedGuest.address}, {selectedGuest.city}, {selectedGuest.country}</span>
                  </div>
                </div>
              </div>

              {/* History Data */}
              {historyLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
                </div>
              ) : !guestHistory ? (
                <div className="text-center py-12 text-slate-500 text-xs">Failed to load history metrics.</div>
              ) : (
                <div className="space-y-6">
                  {/* Financial Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Total Bookings</div>
                      <div className="text-2xl font-bold mt-1 text-sky-400">{guestHistory.totalReservations}</div>
                    </div>
                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Revenue Contributed</div>
                      <div className="text-2xl font-bold mt-1 text-emerald-400">${guestHistory.totalSpent.toFixed(2)}</div>
                    </div>
                  </div>

                  {/* Booking Item List */}
                  <div>
                    <h5 className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">Booking History List</h5>
                    {guestHistory.reservations.length === 0 ? (
                      <div className="text-center py-8 text-xs text-slate-600">No reservations registered yet.</div>
                    ) : (
                      <div className="space-y-3">
                        {guestHistory.reservations.map((res) => (
                          <div key={res.reservationId} className="p-3 bg-slate-950/20 border border-slate-850 rounded-xl flex justify-between items-center">
                            <div>
                              <div className="text-xs font-semibold text-slate-200">Room: {res.roomNumber}</div>
                              <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5">
                                <Calendar size={10} />
                                <span>{new Date(res.checkInDate).toLocaleDateString()} - {new Date(res.checkOutDate).toLocaleDateString()}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-bold text-slate-350">${res.totalAmount.toFixed(2)}</span>
                              <div className="text-[9px] text-slate-400 mt-1 font-semibold">{res.status}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Guests;
