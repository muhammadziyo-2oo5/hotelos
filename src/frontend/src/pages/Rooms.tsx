import React, { useState, useEffect } from 'react';
import { roomService, Room, RoomType } from '../services/hotelServices';
import { Bed, Sparkles, AlertTriangle, Hammer, CheckCircle, RefreshCw, Layers, Plus, X, Edit, Filter } from 'lucide-react';
import { authService } from '../services/authService';

const ALL_STATUSES = [
  { value: 0, label: 'Available', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40', icon: CheckCircle },
  { value: 1, label: 'Reserved', color: 'bg-sky-500/10 text-sky-400 border-sky-500/20 hover:border-sky-500/40', icon: Bed },
  { value: 2, label: 'Occupied', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20 hover:border-purple-500/40', icon: Bed },
  { value: 3, label: 'Dirty', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:border-rose-500/40', icon: AlertTriangle },
  { value: 4, label: 'Cleaning', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:border-amber-500/40', icon: Sparkles },
  { value: 5, label: 'Clean', color: 'bg-teal-500/10 text-teal-400 border-teal-500/20 hover:border-teal-500/40', icon: CheckCircle },
  { value: 6, label: 'Maintenance', color: 'bg-red-500/10 text-red-400 border-red-500/20 hover:border-red-500/40', icon: Hammer },
];

// Which statuses each role is allowed to SET
const ROLE_ALLOWED_STATUSES: Record<string, number[]> = {
  'Administrator':    [0, 1, 2, 3, 4, 5, 6],
  'HotelManager':     [0, 1, 2, 3, 4, 5, 6],
  'Receptionist':     [0, 1, 2, 3],        // Available, Reserved, Occupied, Dirty
  'Housekeeping':     [3, 4, 5],            // Dirty, Cleaning, Clean
  'MaintenanceStaff': [0, 3, 5, 6],         // Available, Dirty, Clean, Maintenance
};

const Rooms: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [role, setRole] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | null>(null);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    roomNumber: '',
    floor: 1,
    roomTypeId: '',
    pricePerNight: 100,
    description: '',
    maxOccupancy: 2,
    hasElevatorAccess: true,
    isActive: true,
    status: 0 // Available
  });

  const fetchRoomsAndTypes = async () => {
    setLoading(true);
    try {
      const roomsData = await roomService.getAll();
      const typesData = await roomService.getTypes();
      setRooms(roomsData);
      setRoomTypes(typesData);
      
      const currentUser = authService.getCurrentUser();
      if (currentUser) setRole(currentUser.role);
    } catch (err) {
      setError('Failed to fetch rooms metadata.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomsAndTypes();
  }, []);

  const handleOpenCreateModal = () => {
    setSelectedRoom(null);
    setFormData({
      roomNumber: '',
      floor: 1,
      roomTypeId: roomTypes[0]?.id || '',
      pricePerNight: roomTypes[0]?.basePrice || 100,
      description: '',
      maxOccupancy: roomTypes[0]?.maxOccupancy || 2,
      hasElevatorAccess: true,
      isActive: true,
      status: 0
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (room: Room) => {
    setSelectedRoom(room);
    setFormData({
      roomNumber: room.roomNumber,
      floor: room.floor,
      roomTypeId: room.roomTypeId,
      pricePerNight: room.pricePerNight,
      description: room.description || '',
      maxOccupancy: room.maxOccupancy,
      hasElevatorAccess: room.hasElevatorAccess,
      isActive: room.isActive,
      status: room.status
    });
    setIsModalOpen(true);
  };

  const handleRoomTypeChange = (typeId: string) => {
    const selectedType = roomTypes.find(rt => rt.id === typeId);
    if (selectedType) {
      setFormData(prev => ({
        ...prev,
        roomTypeId: typeId,
        pricePerNight: selectedType.basePrice,
        maxOccupancy: selectedType.maxOccupancy,
        description: selectedType.description
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedRoom) {
        await roomService.update(selectedRoom.id, formData);
      } else {
        await roomService.create(formData);
      }
      setIsModalOpen(false);
      fetchRoomsAndTypes();
    } catch (err) {
      alert('Error saving room. Check constraints (e.g. unique Room Number).');
    }
  };

  const handleStatusChange = async (roomId: string, newStatus: number) => {
    try {
      await roomService.updateStatus(roomId, newStatus);
      fetchRoomsAndTypes();
    } catch (err: any) {
      if (err.response?.status === 403) {
        alert('Sizda bu xona statusini o\'zgartirishga ruxsat yo\'q. Faqat o\'z vakolatingiz doirasidagi statuslarni o\'zgartira olasiz.');
      } else {
        alert('Xona statusini yangilashda xatolik yuz berdi.');
      }
    }
  };

  // Status mapping to labels and CSS classes
  const getStatusDetails = (status: number) => {
    return ALL_STATUSES.find(s => s.value === status) || ALL_STATUSES[0];
  };

  // Get allowed statuses for dropdown based on role (always include current status)
  const getAllowedStatuses = (currentStatus: number): number[] => {
    const allowed = ROLE_ALLOWED_STATUSES[role] || [];
    // Always include the current status so the dropdown displays correctly
    if (!allowed.includes(currentStatus)) {
      return [currentStatus, ...allowed];
    }
    return allowed;
  };

  const isWritable = ['Administrator', 'HotelManager'].includes(role);
  const canUpdateStatus = ['Administrator', 'HotelManager', 'Receptionist', 'Housekeeping', 'MaintenanceStaff'].includes(role);

  const filteredRooms = statusFilter !== null ? rooms.filter(r => r.status === statusFilter) : rooms;

  // Count rooms per status for filter badges
  const statusCounts: Record<number, number> = {};
  rooms.forEach(r => { statusCounts[r.status] = (statusCounts[r.status] || 0) + 1; });

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Rooms & Suite Registry
          </h1>
          <p className="text-slate-400 text-sm mt-1">Monitor room occupancy state, housekeeping clean status and pricing schedules.</p>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={fetchRoomsAndTypes}
            className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 hover:text-white rounded-xl transition-all duration-200"
            title="Refresh Rooms Grid"
          >
            <RefreshCw size={16} />
          </button>
          
          {isWritable && (
            <button
              onClick={handleOpenCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all duration-200 text-sm font-semibold"
            >
              <Plus size={16} />
              <span>Add Room</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <Filter size={14} className="text-slate-500" />
        <button
          onClick={() => setStatusFilter(null)}
          className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all ${
            statusFilter === null
              ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
              : 'bg-slate-900/50 text-slate-400 border-slate-800 hover:border-slate-700'
          }`}
        >
          Hammasi ({rooms.length})
        </button>
        {ALL_STATUSES.map(s => (
          <button
            key={s.value}
            onClick={() => setStatusFilter(s.value)}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all ${
              statusFilter === s.value
                ? s.color
                : 'bg-slate-900/50 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            {s.label} ({statusCounts[s.value] || 0})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-xl">{error}</div>
      ) : filteredRooms.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10 max-w-lg mx-auto">
          <Bed className="mx-auto text-slate-500 mb-3" size={36} />
          <p className="text-slate-200 font-semibold text-sm">Xonalar topilmadi</p>
          <p className="text-slate-500 text-xs mt-1">Tanlangan filtr bo'yicha xonalar mavjud emas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredRooms.map((room) => {
            const { label, color, icon: Icon } = getStatusDetails(room.status);
            const allowedStatuses = getAllowedStatuses(room.status);
            return (
              <div 
                key={room.id}
                className="glass-panel p-5 rounded-2xl border border-slate-850 hover:border-slate-800/80 transition-card group relative"
              >
                {/* Admin/Manager Edit Action */}
                {isWritable && (
                  <button
                    onClick={() => handleOpenEditModal(room)}
                    className="absolute top-4 right-4 p-1.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Edit room configuration"
                  >
                    <Edit size={12} />
                  </button>
                )}

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-350 text-sm font-bold">
                    {room.roomNumber}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm">Suite {room.roomNumber}</h3>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Layers size={10} />
                      <span>Floor {room.floor} &bull; {room.roomTypeName}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs border-t border-b border-slate-900 py-3">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Rate / Night</span>
                    <span className="font-bold text-slate-200 text-sm">${room.pricePerNight.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block font-semibold">Max Occupancy</span>
                    <span className="font-bold text-slate-300">{room.maxOccupancy} Guests</span>
                  </div>
                </div>

                {/* Status indicator and dropdown */}
                <div className="mt-4">
                  {canUpdateStatus ? (
                    <div className="relative">
                      <select
                        value={room.status}
                        onChange={(e) => handleStatusChange(room.id, parseInt(e.target.value))}
                        className={`w-full text-xs font-semibold py-1.5 px-3 rounded-lg border focus:outline-none transition-colors cursor-pointer appearance-none ${color}`}
                      >
                        {ALL_STATUSES.filter(s => allowedStatuses.includes(s.value)).map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                      <span className="absolute right-3 top-2.5 pointer-events-none text-[10px] text-slate-400">▼</span>
                    </div>
                  ) : (
                    <div className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border text-xs font-semibold ${color}`}>
                      <Icon size={12} />
                      <span>{label}</span>
                    </div>
                  )}
                </div>

                {/* Last cleaned info */}
                {(room.lastCleanedAt || room.cleanedAt) && (
                  <div className="mt-2 text-[9px] text-slate-500 text-center">
                    Oxirgi tozalangan: {new Date(room.lastCleanedAt || room.cleanedAt || '').toLocaleString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Room Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-200">
                {selectedRoom ? `Edit Room ${selectedRoom.roomNumber}` : 'Add Room to Registry'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Room Number</label>
                  <input
                    type="text"
                    value={formData.roomNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, roomNumber: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    placeholder="e.g. 104"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Floor</label>
                  <input
                    type="number"
                    value={formData.floor}
                    onChange={(e) => setFormData(prev => ({ ...prev, floor: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Room Category / Type</label>
                  <select
                    value={formData.roomTypeId}
                    onChange={(e) => handleRoomTypeChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  >
                    {roomTypes.map(rt => (
                      <option key={rt.id} value={rt.id}>{rt.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Price Per Night ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.pricePerNight}
                    onChange={(e) => setFormData(prev => ({ ...prev, pricePerNight: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Max Occupancy</label>
                  <input
                    type="number"
                    value={formData.maxOccupancy}
                    onChange={(e) => setFormData(prev => ({ ...prev, maxOccupancy: parseInt(e.target.value) || 2 }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div className="flex items-center h-full pt-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasElevatorAccess}
                      onChange={(e) => setFormData(prev => ({ ...prev, hasElevatorAccess: e.target.checked }))}
                      className="rounded bg-slate-950 border-slate-800 text-sky-500 focus:ring-0"
                    />
                    <span className="text-xs font-semibold text-slate-350">Elevator Accessible</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  rows={2}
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
                  Save Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rooms;
