import React, { useState, useEffect } from 'react';
import { maintenanceService, roomService, MaintenanceRequest, Room } from '../services/hotelServices';
import { Wrench, Plus, X, Check, RefreshCw } from 'lucide-react';
import api from '../services/api';

const MaintenanceRequests: React.FC = () => {
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [staff, setStaff] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null);

  // New Request Form state
  const [newRequestData, setNewRequestData] = useState({
    roomId: '',
    title: '',
    description: '',
    priority: 2 // Medium
  });

  // Resolve Form state
  const [resolutionNotes, setResolutionNotes] = useState('');

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const reqs = await maintenanceService.getAll();
      const rms = await roomService.getAll();
      
      // Fetch maintenance staff list from backend (role=5 is MaintenanceStaff)
      const staffRes = await api.get('/users/role/5');
      
      setRequests(reqs);
      setRooms(rms);
      setStaff(staffRes.data || []);
      
      if (rms.length > 0) {
        setNewRequestData(prev => ({ ...prev, roomId: rms[0].id }));
      }
    } catch (err) {
      setError('Failed to fetch maintenance metadata.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await maintenanceService.create(newRequestData);
      setIsCreateOpen(false);
      fetchInitialData();
    } catch (err) {
      alert('Failed to submit maintenance request.');
    }
  };

  const handleAssignStaff = async (requestId: string, staffId: string) => {
    if (!staffId) return;
    try {
      await maintenanceService.assign(requestId, staffId);
      fetchInitialData();
    } catch (err) {
      alert('Failed to assign staff.');
    }
  };

  const handleOpenResolve = (request: MaintenanceRequest) => {
    setSelectedRequest(request);
    setResolutionNotes('');
    setIsResolveOpen(true);
  };

  const handleResolveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      await maintenanceService.resolve(selectedRequest.id, resolutionNotes);
      setIsResolveOpen(false);
      fetchInitialData();
    } catch (err) {
      alert('Failed to resolve maintenance request.');
    }
  };

  // Helper mappings
  const getPriorityBadge = (priority: number) => {
    switch (priority) {
      case 0: return 'bg-rose-500/10 text-rose-400 border border-rose-500/20'; // Critical
      case 1: return 'bg-orange-500/10 text-orange-400 border border-orange-500/20'; // High
      case 2: return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'; // Medium
      case 3: return 'bg-sky-500/10 text-sky-400 border border-sky-500/20'; // Low
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 0: return 'Critical';
      case 1: return 'High';
      case 2: return 'Medium';
      case 3: return 'Low';
      default: return 'Medium';
    }
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0: return 'bg-rose-500/10 text-rose-450 border border-rose-550/20'; // Open
      case 1: return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'; // Assigned
      case 2: return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'; // InProgress
      case 3: return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'; // Resolved
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  const getStatusLabel = (status: number) => {
    switch (status) {
      case 0: return 'Open';
      case 1: return 'Assigned';
      case 2: return 'In Progress';
      case 3: return 'Resolved';
      default: return 'Open';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Maintenance & Repairs
          </h1>
          <p className="text-slate-400 text-sm mt-1">Submit new room workorders, assign handyman staff and review job logs.</p>
        </div>
        
        <div className="flex gap-2">
          <button 
            onClick={fetchInitialData}
            className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-355 hover:text-white rounded-xl transition-all duration-200"
            title="Refresh List"
          >
            <RefreshCw size={16} />
          </button>
          
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all duration-200 text-sm font-semibold"
          >
            <Plus size={16} />
            <span>File Request</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-455 rounded-xl">{error}</div>
      ) : requests.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10 max-w-lg mx-auto">
          <Wrench className="mx-auto text-emerald-450 mb-3" size={36} />
          <p className="text-slate-200 font-semibold text-sm">No Pending Repair Jobs</p>
          <p className="text-slate-500 text-xs mt-1">All suites are in full operational order.</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border border-slate-850 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-850 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Room & Title</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Assignee</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-200">Room {req.roomNumber}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-bold">{req.title}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-400 max-w-xs truncate" title={req.description}>
                      {req.description}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${getPriorityBadge(req.priority)}`}>
                        {getPriorityLabel(req.priority)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {req.status === 3 ? (
                        <span className="text-slate-500 text-xs font-semibold">Resolved</span>
                      ) : (
                        <select
                          value={req.assignedToId || ''}
                          onChange={(e) => handleAssignStaff(req.id, e.target.value)}
                          className="bg-slate-905 border border-slate-800 rounded-lg p-1 text-[11px] text-slate-300 focus:outline-none"
                        >
                          <option value="">Unassigned</option>
                          {staff.map(member => (
                            <option key={member.id} value={member.id}>
                              {member.firstName} {member.lastName}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${getStatusBadge(req.status)}`}>
                        {getStatusLabel(req.status)}
                      </span>
                      {req.resolvedAt && (
                        <div className="text-[9px] text-slate-500 mt-1">
                          Resolved: {new Date(req.resolvedAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status < 3 ? (
                        <button
                          onClick={() => handleOpenResolve(req)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[10px]"
                          title="Complete Repair Job"
                        >
                          <Check size={10} />
                          <span>Resolve</span>
                        </button>
                      ) : (
                        <div className="text-[10px] text-slate-500 italic">No actions pending</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* File Maintenance Request Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsCreateOpen(false)} />
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-200">
                Submit Maintenance Workorder
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleCreateRequest} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Select Room</label>
                  <select
                    value={newRequestData.roomId}
                    onChange={(e) => setNewRequestData(prev => ({ ...prev, roomId: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none"
                    required
                  >
                    {rooms.map(room => (
                      <option key={room.id} value={room.id}>Suite {room.roomNumber}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Job Priority</label>
                  <select
                    value={newRequestData.priority}
                    onChange={(e) => setNewRequestData(prev => ({ ...prev, priority: parseInt(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                  >
                    <option value={0}>Critical</option>
                    <option value={1}>High</option>
                    <option value={2}>Medium</option>
                    <option value={3}>Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Job Title / Issue Summary</label>
                <input
                  type="text"
                  value={newRequestData.title}
                  onChange={(e) => setNewRequestData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                  placeholder="e.g. AC leaking water, TV remote not working"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Detail Problem Description</label>
                <textarea
                  value={newRequestData.description}
                  onChange={(e) => setNewRequestData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                  rows={3}
                  placeholder="Provide any helpful instructions for maintenance technicians..."
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex justify-end gap-3 bg-slate-950/10">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-350 rounded-lg border border-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-xs font-semibold"
                >
                  File Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Maintenance Request Modal */}
      {isResolveOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsResolveOpen(false)} />
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-250">
                Complete Job: {selectedRequest.title}
              </h3>
              <button onClick={() => setIsResolveOpen(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleResolveRequest} className="p-6 space-y-4">
              <div className="bg-slate-950/30 border border-slate-850 p-3 rounded-lg text-xs text-slate-400">
                <div className="font-semibold text-slate-300">Room: Suite {selectedRequest.roomNumber}</div>
                <div className="mt-1 font-semibold text-slate-400">Description: {selectedRequest.description}</div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Technician Resolution Comments</label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200"
                  rows={4}
                  placeholder="Summarize what steps were performed to fix the issue (e.g. replaced AC filters, fixed battery)..."
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex justify-end gap-3 bg-slate-950/10">
                <button
                  type="button"
                  onClick={() => setIsResolveOpen(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-350 rounded-lg border border-slate-800 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs"
                >
                  Submit Completion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceRequests;
