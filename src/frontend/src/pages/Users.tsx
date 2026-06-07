import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { User as UserIcon, CheckCircle2, XCircle, RefreshCw, UserPlus, Mail, Key, Edit, Trash2 } from 'lucide-react';
import { authService, User } from '../services/authService';

const ROLE_MAPPING = ['Administrator', 'Receptionist', 'Housekeeping', 'KitchenStaff', 'RoomServiceStaff', 'MaintenanceStaff', 'HotelManager', 'Client'];

const UsersList: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentAdmin, setCurrentAdmin] = useState<User | null>(null);

  // Edit / Create User form modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 1 // Receptionist
  });

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<any[]>('/users');
      const mappedUsers = response.data.map(u => ({
        ...u,
        role: typeof u.role === 'number' ? ROLE_MAPPING[u.role] : u.role
      }));
      setUsers(mappedUsers);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to retrieve system users. Only administrators have authorization.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    setCurrentAdmin(authService.getCurrentUser());
  }, []);

  const handleToggleActive = async (userId: string) => {
    try {
      await api.post(`/users/${userId}/toggle-active`);
      fetchUsers();
    } catch (err) {
      alert('Failed to modify user active status.');
    }
  };

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      role: 1
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (userItem: any) => {
    const roleIndex = ROLE_MAPPING.indexOf(userItem.role);
    setEditingUser(userItem);
    setFormData({
      username: userItem.username,
      email: userItem.email,
      password: '', // blank by default for edit
      firstName: userItem.firstName,
      lastName: userItem.lastName,
      role: roleIndex >= 0 ? roleIndex : 1
    });
    setIsModalOpen(true);
  };

  const handleDeleteUser = async (userId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this user permanently? This action cannot be undone.');
    if (!confirmed) return;

    try {
      await api.delete(`/users/${userId}`);
      alert('User deleted successfully.');
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        // Edit mode
        await api.put(`/users/${editingUser.id}`, {
          username: formData.username,
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
          password: formData.password || undefined // omit if blank
        });
        alert('User details updated successfully.');
      } else {
        // Create mode
        await api.post('/auth/register', formData);
        alert('User account created successfully.');
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error occurred while saving user account.');
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Administrator': return 'bg-rose-500/10 text-rose-455 border border-rose-500/20';
      case 'HotelManager': return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'Receptionist': return 'bg-sky-500/10 text-sky-400 border border-sky-500/20';
      case 'Housekeeping': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'MaintenanceStaff': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'Client': return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      default: return 'bg-slate-800 text-slate-400 border border-slate-700';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            System Accounts
          </h1>
          <p className="text-slate-400 text-sm mt-1">Manage credentials, operational roles and system status privileges.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={fetchUsers}
            className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 hover:text-white rounded-xl transition-all duration-200"
            title="Refresh Users Feed"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all duration-200 text-sm font-semibold"
          >
            <UserPlus size={16} />
            <span>Create User</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-xl">{error}</div>
      ) : (
        <div className="glass-panel rounded-2xl border border-slate-850 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-850 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="py-4 px-6">Name</th>
                  <th className="py-4 px-6">Username</th>
                  <th className="py-4 px-6">Email Address</th>
                  <th className="py-4 px-6">System Role</th>
                  <th className="py-4 px-6">Access Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/60 text-xs">
                {users.map((userItem) => (
                  <tr key={userItem.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-200">
                      {userItem.firstName} {userItem.lastName}
                    </td>
                    <td className="py-4 px-6 text-slate-350 font-mono">{userItem.username}</td>
                    <td className="py-4 px-6 text-slate-450">{userItem.email}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getRoleBadgeColor(userItem.role)}`}>
                        {userItem.role}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5">
                        {userItem.isActive ? (
                          <>
                            <CheckCircle2 size={14} className="text-emerald-500" />
                            <span className="text-emerald-450 font-semibold">Active</span>
                          </>
                        ) : (
                          <>
                            <XCircle size={14} className="text-rose-500" />
                            <span className="text-rose-455 font-semibold">Suspended</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {currentAdmin?.id !== userItem.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditModal(userItem)}
                            className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 transition-colors"
                            title="Edit User Profile"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            onClick={() => handleToggleActive(userItem.id)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${
                              userItem.isActive 
                                ? 'bg-rose-500/10 text-rose-450 border-rose-500/20 hover:bg-rose-500/20' 
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            }`}
                          >
                            {userItem.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(userItem.id)}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                            title="Delete User"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Self Account</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register/Edit User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="font-bold text-base text-slate-200">
                {editingUser ? 'Edit User Details' : 'Register Staff Member'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <XCircle size={18} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">First Name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    placeholder="John"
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
                    placeholder="Doe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Username</label>
                <div className="relative">
                  <UserIcon size={14} className="absolute left-2.5 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-8 pr-3 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                    placeholder="johndoe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Email Address</label>
                <div className="relative">
                  <Mail size={14} className="absolute left-2.5 top-3 text-slate-500" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-8 pr-3 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    placeholder="john@hotelos.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">
                  {editingUser ? 'Account Password (Leave blank to keep current)' : 'Account Password'}
                </label>
                <div className="relative">
                  <Key size={14} className="absolute left-2.5 top-3 text-slate-500" />
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-8 pr-3 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    placeholder="••••••••"
                    required={!editingUser}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase">Staff Role Designation</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData(prev => ({ ...prev, role: parseInt(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value={0}>Administrator</option>
                  <option value={1}>Receptionist</option>
                  <option value={2}>Housekeeping</option>
                  <option value={3}>Kitchen Staff</option>
                  <option value={4}>Room Service</option>
                  <option value={5}>Maintenance Staff</option>
                  <option value={6}>Hotel Manager</option>
                  <option value={7}>Client</option>
                </select>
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
                  {editingUser ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersList;
